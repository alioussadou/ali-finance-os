import * as pdfjsLib from 'pdfjs-dist';
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  ArrowUpRight,
  Plus,
  RefreshCw,
  Upload,
  Cloud,
  CloudOff,
  LogOut,
  LogIn,
  Download,
  Lock,
  Sparkles,
  CreditCard,
  TrendingUp,
  Layers,
  AlertTriangle,
  Globe,
  FileSpreadsheet,
  Sliders,
  X,
  Check,
  Trash2
} from 'lucide-react';
import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  onSnapshot
} from 'firebase/firestore';

// --- STANDALONE VITE + FIREBASE INITIALIZATION ---
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyC50uy3is08KojvsC50s2nP31D8sAD418E",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "ali-finance-os.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "ali-finance-os",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "ali-finance-os.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "986102269074",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:986102269074:web:1b725c40e6665d0a06924b",
};

let auth = null;
let db = null;
const hasFirebaseConfig = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

if (hasFirebaseConfig) {
  try {
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (e) {
    console.warn('Firebase init error:', e);
  }
}

// --- DEC 10, 2026 BASELINE DATA (WEALTHSIMPLE + WISE EUR/CAD) ---
const INITIAL_STATE = {
  version: '2.0.0',
  lastSyncDate: '2026-12-10',
  fx: {
    eurToCad: 1.5540,
    autoUpdate: true,
    lastFetched: '2026-12-10',
    source: 'ECB / Frankfurter'
  },
  accounts: {
    chequing: 222.07,
    cardingVault: 3905.29,
    cardingFloor: 3905.29,
    tfsa: 3552.92,
    trading: 14977.86,
    locBalance: 2000.00,
    locLimit: 15000.00,
    locApr: 4.7,
    wiseEur: 0.00,
    wiseCad: 38.74
  },
  cardingCycle: {
    totalMonths: 12,
    guaranteedMonths: 6,
    realisticMonths: 9,
    monthsPaid: 4,
    grossMonthly: 2300,
    spendableMonthly: 1300,
    vaultMonthly: 1000
  },
  monthlyHistory: [
    { month: '2026-09', cadSpend: 1958.63, eurSpend: 0.00, label: 'Sep' },
    { month: '2026-10', cadSpend: 2519.42, eurSpend: 0.00, label: 'Oct' },
    { month: '2026-11', cadSpend: 4338.86, eurSpend: 766.31, label: 'Nov' },
    { month: '2026-12', cadSpend: 211.77, eurSpend: 473.99, label: 'Dec' }
  ],
  lumpSums: [
    {
      id: 'ls-dad',
      title: 'Dad Spring Lump Sum',
      expectedDate: '2027-03',
      amount: 5000.00,
      status: 'Expected',
      allocation: { vault: 0, tfsa: 3552.92, trading: 14977.86, lifestyle: 0 }
    },
    {
      id: 'ls-tax',
      title: 'High-Level Athlete Tax Return',
      expectedDate: '2027-04',
      amount: 2000.00,
      status: 'Expected',
      allocation: { vault: 0, tfsa: 3552.92, trading: 14977.86, lifestyle: 0 }
    },
    {
      expectedDate: '2027-04',
      amount: 4788.41,
      status: 'Expected',
      allocation: { vault: 0, tfsa: 3552.92, trading: 14977.86, lifestyle: 0 }
    }
  ],
  swingPositions: [
    { symbol: 'SNDK', name: 'Sandisk Corp.', qty: 35, avgCost: 139.02, lastPrice: 70.03, currency: 'USD' },
    { symbol: 'NBIS', name: 'Nebius Group NV', qty: 30, avgCost: 126.19, lastPrice: 77.08, currency: 'USD' },
    { symbol: 'GOOGL', name: 'Alphabet Inc.', qty: 5.33, avgCost: 322.49, lastPrice: 290.66, currency: 'USD' },
    { symbol: 'MU', name: 'Micron Technology', qty: 1.15, avgCost: 861.23, lastPrice: 985.00, currency: 'USD' },
    { symbol: 'INTC', name: 'Intel Corp.', qty: 14, avgCost: 85.03, lastPrice: 59.21, currency: 'USD' },
    { symbol: 'OKLO', name: 'Oklo Inc.', qty: 30, avgCost: 28.25, lastPrice: 27.22, currency: 'USD' },
    { symbol: 'VST', name: 'Vistra Corp.', qty: 3.69, avgCost: 111.11, lastPrice: 149.94, currency: 'USD' },
    { symbol: 'NOW', name: 'ServiceNow Inc.', qty: 4, avgCost: 79.45, lastPrice: 87.64, currency: 'USD' },
    { symbol: 'OUST', name: 'Ouster Inc.', qty: 10, avgCost: 31.20, lastPrice: 34.35, currency: 'USD' },
    { symbol: 'NOK', name: 'Nokia Corp.', qty: 1.13, avgCost: 39.68, lastPrice: 8.88, currency: 'USD' }
  ],
  transactions: [
    { id: 'wise-4727151707', date: '2026-12-10', merchant: 'Haka Proyectos SL (Madrid)', category: 'Eating out', amount: 1.70, currency: 'EUR', source: 'Wise EUR', type: 'expense' },
    { id: 'wise-4727071060', date: '2026-12-10', merchant: 'Tattasu', category: 'Groceries', amount: 2.10, currency: 'EUR', source: 'Wise EUR', type: 'expense' },
    { id: 'wise-4725388017', date: '2026-12-10', merchant: 'EMT Madrid', category: 'Transport', amount: 1.50, currency: 'EUR', source: 'Wise EUR', type: 'expense' },
    { id: 'ws-cheq-756', date: '2026-12-10', merchant: 'Mustapha Oussadou (Bi-weekly)', category: 'Income', amount: 400.00, currency: 'CAD', source: 'Wealthsimple Chequing', type: 'income' },
    { id: 'ws-act-773', date: '2026-12-09', merchant: 'TFSA Buy: 40 IBIT @ $26.87', category: 'Investment', amount: 1074.80, currency: 'CAD', source: 'Wealthsimple TFSA', type: 'investment' },
    { id: 'ws-act-528', date: '2026-12-08', merchant: 'Carding Vault Pull → TFSA IBIT Dip Buy', category: 'Vault Violation', amount: 2000.00, currency: 'CAD', source: 'Carding Vault', type: 'alert' },
    { id: 'ws-cc-4', date: '2026-12-07', merchant: 'Amazon.ca Marketplace', category: 'Shopping', amount: 54.73, currency: 'CAD', source: 'WS 2% Cashback Card', type: 'expense' },
    { id: 'ws-cc-6', date: '2026-12-06', merchant: 'Klarna * Airbnb', category: 'Travel', amount: 105.44, currency: 'CAD', source: 'WS 2% Cashback Card', type: 'expense' },
    { id: 'ws-act-526', date: '2026-12-04', merchant: 'Sport Canada Carding (2-Month Payout)', category: 'Income', amount: 4600.00, currency: 'CAD', source: 'Carding Vault', type: 'income' },
    { id: 'wise-2531533950', date: '2026-12-02', merchant: 'Real Canoe Natación Club (Dietas Nov)', category: 'Income', amount: 500.00, currency: 'EUR', source: 'Wise EUR', type: 'income' }
  ],
  alerts: [
    {
      id: 'alert-vault-ibit',
      severity: 'violation',
      title: 'Carding Vault Raided (-$2,000.00 on Dec 8)',
      detail: 'You pulled $2,000 from your 3% Sport Canada buffer to buy IBIT in your TFSA. Even high-conviction dips cannot come from income-smoothing reserves before Month 6+ is locked.'
    },
    {
      id: 'alert-spend-q4',
      severity: 'violation',
      title: 'Q4 Lifestyle Overshoot ($1,959–$4,339 CAD/mo)',
      detail: 'Sep–Nov credit card spend ran 2x–4x above your $1,000 CAD ceiling. December is currently on pace ($211.77 CAD + €473.99 EUR through Dec 10)—hold the line.'
    },
    {
      id: 'win-fx-cashback',
      severity: 'win',
      title: 'Zero-FX & 2% Cashback Discipline Active',
      detail: 'Using your Wise EUR balance directly for Madrid daily spend and routing overflow to your 0% FX 2% cashback card eliminates conversion drag.'
    }
  ]
};

// --- CSV PARSING HELPERS ---
function parseCSVRows(text) {
  const rows = [];
  let cur = '';
  let inQuotes = false;
  let row = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (ch === '"' && inQuotes && next === '"') {
      cur += '"';
      i++;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      row.push(cur.trim());
      cur = '';
    } else if ((ch === '\n' || (ch === '\r' && next === '\n')) && !inQuotes) {
      if (ch === '\r') i++;
      row.push(cur.trim());
      if (row.some(cell => cell !== '')) rows.push(row);
      row = [];
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.length > 0 || row.length > 0) {
    row.push(cur.trim());
    if (row.some(cell => cell !== '')) rows.push(row);
  }
  if (rows.length < 2) return [];
  const headers = rows[0].map(h => h.replace(/^"|"$/g, '').trim());
  return rows.slice(1).map(r => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = (r[idx] || '').replace(/^"|"$/g, '').trim();
    });
    return obj;
  });
}

export default function App() {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem('ali_finance_os_v2');
      return saved ? JSON.parse(saved) : INITIAL_STATE;
    } catch {
      return INITIAL_STATE;
    }
  });

  const [activeTab, setActiveTab] = useState('overview');
  const [user, setUser] = useState(null);
  const [syncStatus, setSyncStatus] = useState(hasFirebaseConfig ? 'connecting' : 'local');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authMode, setAuthMode] = useState('login');
  const [authError, setAuthError] = useState('');
  const [importSummary, setImportSummary] = useState(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [locPayment, setLocPayment] = useState(650);

  // Quick manual entry state
  const [entryAmount, setEntryAmount] = useState('');
  const [entryCurrency, setEntryCurrency] = useState('EUR');
  const [entryMerchant, setEntryMerchant] = useState('');
  const [entryCategory, setEntryCategory] = useState('Eating out');
  const [entryType, setEntryType] = useState('expense');

  // Windfall splitter modal
  const [splittingLumpSum, setSplittingLumpSum] = useState(null);
  const [splitForm, setSplitForm] = useState({ vault: 0, tfsa: 3552.92, trading: 14977.86, lifestyle: 0 });

  const isRemoteUpdate = useRef(false);

  // 1. Automatic Daily EUR -> CAD Exchange Rate (Frankfurter / ECB)
  useEffect(() => {
    if (!state.fx?.autoUpdate) return;
    const today = new Date().toISOString().slice(0, 10);
    if (state.fx.lastFetched === today && state.fx.liveFetched) return;

    fetch('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=CAD')
      .then(res => res.json())
      .then(data => {
        if (data?.rates?.CAD) {
          setState(prev => ({
            ...prev,
            fx: {
              ...prev.fx,
              eurToCad: Number(data.rates.CAD.toFixed(4)),
              lastFetched: data.date || today,
              liveFetched: true,
              source: 'ECB / Frankfurter Live'
            }
          }));
        }
      })
      .catch(() => {
        // Keep current/fallback rate silently if offline
      });
  }, [state.fx?.autoUpdate]);

  // 2. Firebase Auth Listener + Mobile Redirect Handler
  useEffect(() => {
    if (!auth) return;
    getRedirectResult(auth).catch((err) => {
      if (err?.code && err.code !== "auth/popup-closed-by-user") {
        setAuthError(err.message);
      }
    });
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setSyncStatus(u ? 'synced' : 'signed-out');
    });
    return () => unsub();
  }, []);

  // 3. Firestore Real-Time Listener
  useEffect(() => {
    if (!db || !user) return;
    const docRef = doc(db, 'users', user.uid, 'finance_os', 'v2_main');
    const unsub = onSnapshot(
      docRef,
      (snap) => {
        if (snap.exists()) {
          isRemoteUpdate.current = true;
          setState(snap.data());
          localStorage.setItem('ali_finance_os_v2', JSON.stringify(snap.data()));
          setSyncStatus('synced');
        } else {
          // Seed cloud with initial state on first login
          setDoc(docRef, state).catch(console.error);
        }
      },
      (err) => {
        console.warn('Firestore snapshot error:', err);
        setSyncStatus('error');
      }
    );
    return () => unsub();
  }, [user]);

  // 4. Persist Local + Push to Cloud on State Change
  useEffect(() => {
    localStorage.setItem('ali_finance_os_v2', JSON.stringify(state));
    if (isRemoteUpdate.current) {
      isRemoteUpdate.current = false;
      return;
    }
    if (db && user) {
      setSyncStatus('saving');
      const docRef = doc(db, 'users', user.uid, 'finance_os', 'v2_main');
      setDoc(docRef, state)
        .then(() => setSyncStatus('synced'))
        .catch(() => setSyncStatus('error'));
    }
  }, [state, user]);

  // --- COMPUTED METRICS ---
  const fxRate = state.fx?.eurToCad || 1.554;
  const wiseEurInCad = (state.accounts.wiseEur || 0) * fxRate;

  const totalAssetsCad = useMemo(() => {
    const a = state.accounts;
    return (
      (a.chequing || 0) +
      (a.cardingVault || 0) +
      (a.tfsa || 0) +
      (a.trading || 0) +
      (a.wiseCad || 0) +
      wiseEurInCad
    );
  }, [state.accounts, wiseEurInCad]);

  const netWorthCad = totalAssetsCad - (state.accounts.locBalance || 0);
  const vaultRunwayMonths = (state.accounts.cardingVault || 0) / (state.cardingCycle.spendableMonthly || 1300);
  const guaranteedMonthlyCad = 1300 + 500 + (400 * 26) / 12; // $2,666.67 CAD/mo

  const decMonth = state.monthlyHistory.find(m => m.month === '2026-12') || { cadSpend: 211.77, eurSpend: 473.99 };
  const decTotalCadEquivalent = decMonth.cadSpend + decMonth.eurSpend * fxRate;

  // LOC Payoff Simulation
  const locSimulation = useMemo(() => {
    let bal = state.accounts.locBalance || 0;
    const rate = (state.accounts.locApr || 4.7) / 100 / 12;
    const pmt = Math.max(50, Number(locPayment) || 650);
    let months = 0;
    let totalInterest = 0;
    while (bal > 0.01 && months < 60) {
      const interest = bal * rate;
      totalInterest += interest;
      bal = Math.max(0, bal + interest - pmt);
      months++;
    }
    return { months, totalInterest };
  }, [state.accounts.locBalance, state.accounts.locApr, locPayment]);

  // --- AUTH ACTIONS ---
  const handleGoogleLogin = async () => {
if (!auth) {
  setAuthError("Firebase Auth not initialized.");
  return;
}
setAuthError('');
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });
try {
  const cred = await signInWithPopup(auth, provider);
  if (cred?.user) {
    setUser(cred.user);
    setSyncStatus('synced');
    setShowAuthModal(false);
  }
} catch (err) {
  if (err?.code === "auth/popup-blocked") {
    await signInWithRedirect(auth, provider);
  } else {
    setAuthError(`${err?.code || 'Error'}: ${err?.message || 'Sign-in failed'}`);
  }
}
};

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    if (!auth) return;
    setAuthError('');
    try {
      if (authMode === 'login') {
        await signInWithEmailAndPassword(auth, authEmail, authPassword);
      } else {
        await createUserWithEmailAndPassword(auth, authEmail, authPassword);
      }
      setShowAuthModal(false);
    } catch (err) {
      setAuthError(err.message);
    }
  };

  // --- SUNDAY MULTI-FILE CSV BATCH IMPORTER ---
  const extractPdfText = async (file) => {
    const buffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      fullText += content.items.map(item => item.str).join(' ') + '\n';
    }
    return fullText;
  };


  const cleanAccounts = (acc) => {
    if (!acc || typeof acc !== 'object') return {};
    const { fhsa, ...rest } = acc;
    return rest;
  };

  const handleBatchCsvUpload = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const existingIds = new Set(state.transactions.map(t => t.id));
    const newlyParsed = [];
    const detectedFiles = [];
    let vaultPullDetected = false;
    const accountOverrides = {};
    let nextHoldingsSnapshot = null;

    for (const file of files) {
      // 0. Wealthsimple Balance Confirmation Statement PDF
      if (file.name.toLowerCase().endsWith('.pdf')) {
        try {
          const pdfText = await extractPdfText(file);
          const parseAccountCad = (acctId) => {
            const idx = pdfText.indexOf(acctId);
            if (idx === -1) return null;
            const slice = pdfText.slice(idx, idx + 280);
            const m = slice.match(/(-?\$[0-9,]+\.[0-9]{2})\s*CAD/);
            if (!m) return null;
            return parseFloat(m[1].replace(/[$,]/g, ''));
          };

          const chq = parseAccountCad('WK2P2D533CAD');
          const vault = parseAccountCad('WZ15QZD07CAD');
          const margin = parseAccountCad('HQD11ZQ03CAD');
          const trading = parseAccountCad('HQCKDR708CAD');
          const tfsa = parseAccountCad('HQDCM6JK4CAD');

          let matchedCount = 0;
          if (chq !== null) { accountOverrides.chequing = chq; matchedCount++; }
          if (vault !== null) { accountOverrides.cardingVault = vault; matchedCount++; }
          if (margin !== null) { accountOverrides.locBalance = Math.abs(margin); matchedCount++; }
          if (trading !== null) { accountOverrides.trading = trading; matchedCount++; }
          if (tfsa !== null) { accountOverrides.tfsa = tfsa; matchedCount++; }

          const dateMatch = pdfText.match(/as of\s+([A-Za-z]+\s+\d{1,2},\s+\d{4})/i);
          detectedFiles.push(`WS Balance PDF (${matchedCount} accounts${dateMatch ? ' · ' + dateMatch[1] : ''})`);
        } catch (pdfErr) {
          console.error('PDF parse error:', pdfErr);
          detectedFiles.push(`PDF Error (${file.name})`);
        }
        continue;
      }

      const text = await file.text();
      const rows = parseCSVRows(text);
      if (!rows.length) continue;
      const sample = rows[0];

      // 1. Wise Euro/CAD CSV (transaction-history.csv)
      if ('Direction' in sample && 'Source amount (after fees)' in sample && 'Target currency' in sample) {
        detectedFiles.push(`Wise EUR/CAD (${rows.length} rows)`);
        rows.forEach((r, idx) => {
          if (r['Status'] !== 'COMPLETED') return;
          const id = r['ID'] ? `wise-${r['ID']}` : `wise-${r['Created on']}-${idx}`;
          if (existingIds.has(id)) return;
          const dir = r['Direction'];
          if (dir === 'NEUTRAL') return;
          const isIncome = dir === 'IN';
          const amt = parseFloat(isIncome ? r['Target amount (after fees)'] : r['Source amount (after fees)']) || 0;
          const cur = isIncome ? r['Target currency'] : r['Source currency'];
          if (amt <= 0) return;

          existingIds.add(id);
          newlyParsed.push({
            id,
            date: (r['Created on'] || '').slice(0, 10),
            merchant: isIncome ? (r['Source name'] || 'Wise Deposit') : (r['Target name'] || 'Wise Purchase'),
            category: r['Category'] || (isIncome ? 'Income' : 'General'),
            amount: amt,
            currency: cur || 'EUR',
            source: cur === 'EUR' ? 'Wise EUR' : 'Wise CAD',
            type: isIncome ? 'income' : 'expense'
          });
        });
      }
      // 2. Wealthsimple Credit Card CSV
      else if ('merchant' in sample && 'category' in sample && 'transaction_type' in sample) {
        detectedFiles.push(`WS Credit Card (${rows.length} rows)`);
        rows.forEach((r, idx) => {
          if (r['status'] !== 'Completed') return;
          if (!['Purchase', 'Refund'].includes(r['transaction_type'])) return;
          const rawAmt = parseFloat(r['amount']) || 0;
          const id = `wscc-${r['transaction_date']}-${r['merchant']}-${rawAmt}-${idx}`;
          if (existingIds.has(id)) return;
          existingIds.add(id);
          newlyParsed.push({
            id,
            date: r['transaction_date'],
            merchant: r['merchant'] || 'Card Purchase',
            category: r['category'] || 'Shopping',
            amount: Math.abs(rawAmt),
            currency: r['currency'] || 'CAD',
            source: 'WS 2% Cashback Card',
            type: rawAmt > 0 ? 'income' : 'expense'
          });
        });
      }
      // 3. Wealthsimple Chequing CSV
      else if ('payee' in sample && 'transaction_sub_type' in sample) {
        detectedFiles.push(`WS Chequing (${rows.length} rows)`);
        rows.forEach((r, idx) => {
          if (r['status'] !== 'Completed') return;
          const rawAmt = parseFloat(r['amount']) || 0;
          if (rawAmt === 0) return;
          const id = `wschq-${r['transaction_date']}-${r['transaction_time']}-${rawAmt}-${idx}`;
          if (existingIds.has(id)) return;
          existingIds.add(id);
          const isIncome = rawAmt > 0;
          newlyParsed.push({
            id,
            date: r['transaction_date'],
            merchant: r['payee'] || r['transaction_type'] || 'Chequing Transfer',
            category: isIncome ? 'Income' : (r['transaction_type'] || 'Transfer'),
            amount: Math.abs(rawAmt),
            currency: r['currency'] || 'CAD',
            source: 'Wealthsimple Chequing',
            type: isIncome ? 'income' : 'expense'
          });
        });
      }
      // 4. Wealthsimple Investments / Activities CSV
      else if ('activity_type' in sample && 'account_name' in sample) {
        detectedFiles.push(`WS Activities (${rows.length} rows)`);
        rows.forEach((r, idx) => {
          const netCash = parseFloat(r['net_cash_amount']) || 0;
          const accName = r['account_name'] || '';
          const id = `wsact-${r['effective_date']}-${r['effective_time']}-${accName}-${netCash}-${idx}`;
          if (existingIds.has(id)) return;
          existingIds.add(id);

          // Flag unauthorized pulls from Carding Vault
          if ((accName.includes('3 000') || accName.includes('NOV-FEB')) && netCash < -1300) {
            vaultPullDetected = true;
          }

          if (r['activity_type'] === 'Trade' || r['activity_type'] === 'MoneyMovement') {
            newlyParsed.push({
              id,
              date: r['effective_date'],
              merchant: r['description'] || `${r['activity_type']} (${accName})`,
              category: r['activity_type'] === 'Trade' ? 'Investment' : 'Transfer',
              amount: Math.abs(netCash),
              currency: r['currency'] || 'CAD',
              source: accName || 'Wealthsimple',
              type: r['activity_type'] === 'Trade' ? 'investment' : (netCash >= 0 ? 'income' : 'expense')
            });
          }
        });
      }
      // 5. Wealthsimple Holdings Report CSV (holdings-report-YYYY-MM-DD.csv)
      else if ('Symbol' in sample && 'Market Value' in sample && 'Account Number' in sample) {
        const validRows = rows.filter(
          r => r['Account Name'] && !String(r['Account Name']).startsWith('As of ')
        );
        const footerRow = rows.find(r => String(r['Account Name'] || '').startsWith('As of '));
        const asOfLabel = footerRow ? String(footerRow['Account Name']).replace(/^As of\s+/i, '').trim() : new Date().toISOString().slice(0, 10);

        // Derive implied USD -> CAD rate from USD equity rows in the file
        let usdToCad = 1.425;
        const fxSample = validRows.find(
          r => r['Market Value Currency'] === 'USD' && parseFloat(r['Book Value (Market)']) > 0 && parseFloat(r['Book Value (CAD)']) > 0
        );
        if (fxSample) {
          usdToCad = parseFloat(fxSample['Book Value (CAD)']) / parseFloat(fxSample['Book Value (Market)']);
        }

        const totalsByAcct = {};
        validRows.forEach(r => {
          const acctNum = String(r['Account Number'] || '').trim();
          const mv = parseFloat(r['Market Value']) || 0;
          const cur = r['Market Value Currency'] || 'CAD';
          const cadVal = cur === 'USD' ? mv * usdToCad : mv;
          totalsByAcct[acctNum] = (totalsByAcct[acctNum] || 0) + cadVal;
        });

        let updatedAccts = 0;
        Object.entries(totalsByAcct).forEach(([acctNum, cadTotal]) => {
          const rounded = Number(cadTotal.toFixed(2));
          if (acctNum.includes('WZ15QZD07CAD')) { accountOverrides.cardingVault = rounded; updatedAccts++; }
          else if (acctNum.includes('HQD11ZQ03CAD')) { accountOverrides.locBalance = Math.abs(rounded); updatedAccts++; }
          else if (acctNum.includes('HQCKDR708CAD')) { accountOverrides.trading = rounded; updatedAccts++; }
          else if (acctNum.includes('HQDCM6JK4CAD')) { accountOverrides.tfsa = rounded; updatedAccts++; }
        });

        nextHoldingsSnapshot = {
          asOf: asOfLabel,
          positionsCount: validRows.length,
          usdToCad: Number(usdToCad.toFixed(4)),
          accountTotalsCad: Object.fromEntries(
            Object.entries(totalsByAcct).map(([k, v]) => [k, Number(v.toFixed(2))])
          )
        };
        detectedFiles.push(`WS Holdings (${validRows.length} positions · ${updatedAccts} accounts)`);
      }
    }

    const today = new Date().toISOString().slice(0, 10);
    const currentMonth = today.slice(0, 7);

    // Option A: Apply net deltas for newly imported transactions in the current month
    let eurDelta = 0;
    let cadChequingDelta = 0;
    let decEurSpendDelta = 0;
    let decCadSpendDelta = 0;

    newlyParsed.forEach((tx) => {
      if (!tx.date || tx.date.slice(0, 7) < currentMonth) return;
      const amt = Number(tx.amount) || 0;
      if (tx.currency === 'EUR') {
        eurDelta += tx.type === 'income' ? amt : -amt;
        if (tx.type === 'expense') decEurSpendDelta += amt;
      } else if (tx.currency === 'CAD') {
        if (tx.source === 'Wealthsimple Chequing' || tx.source === 'Wise CAD') {
          cadChequingDelta += tx.type === 'income' ? amt : -amt;
        }
        if (tx.type === 'expense') decCadSpendDelta += amt;
      }
    });

    setState(prev => {
      const updatedAlerts = [...prev.alerts];
      if (vaultPullDetected) {
        updatedAlerts.unshift({
          id: `vault-flag-${Date.now()}`,
          severity: 'violation',
          title: 'New Carding Vault Outflow Detected in CSV',
          detail: 'Your uploaded Wealthsimple CSV shows a transfer out of your Carding Vault exceeding $1,300. Verify this was a scheduled paycheck and not an impulse transfer.'
        });
      }

      const nextAccounts = {
        ...cleanAccounts(prev.accounts),
        wiseEur: Math.max(0, Number(((prev.accounts.wiseEur || 0) + eurDelta).toFixed(2))),
        chequing: Math.max(0, Number(((prev.accounts.chequing || 0) + cadChequingDelta).toFixed(2))),
        ...accountOverrides
      };

      const nextHistory = prev.monthlyHistory.map(m => {
        if (m.month !== currentMonth) return m;
        return {
          ...m,
          eurSpend: Number(((m.eurSpend || 0) + decEurSpendDelta).toFixed(2)),
          cadSpend: Number(((m.cadSpend || 0) + decCadSpendDelta).toFixed(2))
        };
      });

      return {
        ...prev,
        lastSyncDate: today,
        ...(nextHoldingsSnapshot ? { holdingsSnapshot: nextHoldingsSnapshot } : {}),
        accounts: nextAccounts,
        monthlyHistory: nextHistory,
        transactions: [...newlyParsed, ...prev.transactions].slice(0, 250),
        alerts: updatedAlerts.slice(0, 8)
      };
    });

    setImportSummary({
      filesCount: detectedFiles.length,
      detectedFiles,
      addedCount: newlyParsed.length,
      vaultPullDetected
    });
  };

  // --- QUICK MANUAL ENTRY ---
  const handleManualEntry = (e) => {
    e.preventDefault();
    const amt = parseFloat(entryAmount);
    if (!amt || amt <= 0) return;

    const newTx = {
      id: `manual-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      merchant: entryMerchant || (entryType === 'income' ? 'Manual Deposit' : 'Madrid / Daily Spend'),
      category: entryType === 'income' ? 'Income' : entryCategory,
      amount: amt,
      currency: entryCurrency,
      source: entryCurrency === 'EUR' ? 'Wise EUR' : 'WS 2% Cashback Card',
      type: entryType
    };

    setState(prev => {
      const nextAccounts = { ...prev.accounts };
      if (entryCurrency === 'EUR') {
        nextAccounts.wiseEur = Math.max(0, (nextAccounts.wiseEur || 0) + (entryType === 'income' ? amt : -amt));
      } else if (entryType === 'income') {
        nextAccounts.chequing = (nextAccounts.chequing || 0) + amt;
      }

      const nextHistory = prev.monthlyHistory.map(m => {
        if (m.month !== '2026-12' || entryType !== 'expense') return m;
        return entryCurrency === 'EUR'
          ? { ...m, eurSpend: Number((m.eurSpend + amt).toFixed(2)) }
          : { ...m, cadSpend: Number((m.cadSpend + amt).toFixed(2)) };
      });

      return {
        ...prev,
        accounts: nextAccounts,
        monthlyHistory: nextHistory,
        transactions: [newTx, ...prev.transactions]
      };
    });

    setEntryAmount('');
    setEntryMerchant('');
  };

  const handleDeleteTransaction = (txId) => {
    setState(prev => {
      const target = prev.transactions.find(t => t.id === txId);
      if (!target) return prev;
      const amt = Number(target.amount) || 0;
      const nextAccounts = { ...prev.accounts };

      if (target.currency === 'EUR') {
        nextAccounts.wiseEur = Math.max(
          0,
          Number(((nextAccounts.wiseEur || 0) + (target.type === 'income' ? -amt : amt)).toFixed(2))
        );
      } else if (target.type === 'income') {
        nextAccounts.chequing = Math.max(
          0,
          Number(((nextAccounts.chequing || 0) - amt).toFixed(2))
        );
      }

      const nextHistory = prev.monthlyHistory.map(m => {
        if (m.month !== '2026-12' || target.type !== 'expense') return m;
        return target.currency === 'EUR'
          ? { ...m, eurSpend: Math.max(0, Number((m.eurSpend - amt).toFixed(2))) }
          : { ...m, cadSpend: Math.max(0, Number((m.cadSpend - amt).toFixed(2))) };
      });

      return {
        ...prev,
        accounts: nextAccounts,
        monthlyHistory: nextHistory,
        transactions: prev.transactions.filter(t => t.id !== txId)
      };
    });
  };

  // --- CARDING $4,600 AUTO-SPLIT ---
  const handleCardingSplit = () => {
    setState(prev => ({
      ...prev,
      accounts: { ...cleanAccounts(prev.accounts),
        chequing: Number((prev.accounts.chequing + 2600).toFixed(2)),
        cardingVault: Number((prev.accounts.cardingVault + 2000).toFixed(2))
      },
      cardingCycle: {
        ...prev.cardingCycle,
        monthsPaid: Math.min(12, prev.cardingCycle.monthsPaid + 2)
      },
      transactions: [
        {
          id: `carding-split-${Date.now()}`,
          date: new Date().toISOString().slice(0, 10),
          merchant: 'Sport Canada $4,600 Auto-Split ($2,600 Spend / $2,000 Vault)',
          category: 'Income',
          amount: 4600,
          currency: 'CAD',
          source: 'Carding Vault',
          type: 'income'
        },
        ...prev.transactions
      ]
    }));
  };

  // --- WINDFALL BUCKET LOCK ---
  const openWindfallModal = (ls) => {
    setSplittingLumpSum(ls);
    setSplitForm(ls.allocation || { vault: 0, tfsa: 3552.92, trading: 14977.86, lifestyle: 0 });
  };

  const saveWindfallSplit = () => {
    if (!splittingLumpSum) return;
    setState(prev => ({
      ...prev,
      lumpSums: prev.lumpSums.map(item =>
        item.id === splittingLumpSum.id
          ? { ...item, status: 'Allocated', allocation: { ...splitForm } }
          : item
      )
    }));
    setSplittingLumpSum(null);
  };

  const exportJsonBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ali-finance-os-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fmtCad = (n) =>
    new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' }).format(n || 0);
  const fmtEur = (n) =>
    new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n || 0);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans antialiased selection:bg-slate-900 selection:text-white">
      {/* TOP BAR */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-semibold text-sm tracking-tight">
              AO
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-semibold tracking-tight text-slate-900">
                  Ali Oussadou · Finance OS
                </h1>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600">
                  v2.0 · Wise EUR + Auto FX
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Montreal · Madrid · Last Sunday sync {state.lastSyncDate}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Sunday CSV Sync Button */}
            <button
              onClick={() => {
                setImportSummary(null);
                setShowSyncModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Sunday CSV Sync</span>
            </button>

            {/* Cloud Sync Status / Login */}
            {user ? (
              <button
                onClick={() => setShowAuthModal(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 text-emerald-700 text-xs font-medium hover:bg-emerald-100/70 transition cursor-pointer"
                title={user.email || 'Synced'}
              >
                <Cloud className="w-3.5 h-3.5" />
                <span className="hidden md:inline">
                  {syncStatus === 'saving' ? 'Saving...' : 'Synced'}
                </span>
              </button>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 transition cursor-pointer"
              >
                <CloudOff className="w-3.5 h-3.5 text-slate-400" />
                <span className="hidden md:inline">Link Devices</span>
              </button>
            )}
          </div>
        </div>

        {/* SUB-HEADER: LIVE DAILY FX TICKER & NAVIGATION TABS */}
        <div className="max-w-5xl mx-auto px-4 sm:px-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 py-2">
          <nav className="flex items-center gap-1">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'cashflow', label: 'Cash Flow & CSV' },
              { id: 'portfolio', label: 'Plan & Portfolio' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Daily Auto EUR -> CAD Control */}
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 text-slate-500">
              <Globe className="w-3.5 h-3.5 text-slate-400" />
              <span>€1 =</span>
            </span>
            <input
              type="number"
              step="0.0001"
              value={fxRate}
              onChange={(e) =>
                setState(prev => ({
                  ...prev,
                  fx: {
                    ...prev.fx,
                    eurToCad: parseFloat(e.target.value) || 1.554,
                    autoUpdate: false,
                    source: 'Manual Override'
                  }
                }))
              }
              className="w-20 px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-900 font-medium tabular-nums text-right focus:outline-none focus:border-slate-400"
            />
            <span className="text-slate-500">CAD</span>
            <button
              onClick={() =>
                setState(prev => ({
                  ...prev,
                  fx: { ...prev.fx, autoUpdate: !prev.fx?.autoUpdate, lastFetched: '' }
                }))
              }
              className={`px-2 py-0.5 rounded text-[11px] font-medium border transition cursor-pointer ${
                state.fx?.autoUpdate
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-white text-slate-500'
              }`}
              title={`Source: ${state.fx?.source || 'ECB'}`}
            >
              {state.fx?.autoUpdate ? 'Auto FX' : 'Manual'}
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <>
            {/* Top 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl border border-slate-200/80 p-4">
                <p className="text-xs font-medium text-slate-500">Net Liquid Worth</p>
                <p className="text-2xl font-semibold tracking-tight text-slate-900 mt-1 tabular-nums">
                  {fmtCad(netWorthCad)}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Assets {fmtCad(totalAssetsCad)} · LOC -{fmtCad(state.accounts.locBalance)}
                </p>
              </div>

              <div className="bg-white rounded-xl border border-slate-200/80 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-slate-500">Carding Vault (3%)</p>
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                </div>
                <p className="text-2xl font-semibold tracking-tight text-slate-900 mt-1 tabular-nums">
                  {fmtCad(state.accounts.cardingVault)}
                </p>
                <p className="text-[11px] text-emerald-600 font-medium mt-1 tabular-nums">
                  {vaultRunwayMonths.toFixed(1)} mos runway @ $1,300/mo
                </p>
              </div>

              <div className="bg-white rounded-xl border border-slate-200/80 p-4">
                <p className="text-xs font-medium text-slate-500">Dec Lifestyle Spend</p>
                <p className="text-2xl font-semibold tracking-tight text-slate-900 mt-1 tabular-nums">
                  {fmtCad(decTotalCadEquivalent)}
                </p>
                <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                  {fmtCad(decMonth.cadSpend)} + {fmtEur(decMonth.eurSpend)}
                </p>
              </div>

              <div className="bg-white rounded-xl border border-slate-200/80 p-4">
                <p className="text-xs font-medium text-slate-500">Guaranteed Baseline</p>
                <p className="text-2xl font-semibold tracking-tight text-slate-900 mt-1 tabular-nums">
                  {fmtCad(guaranteedMonthlyCad)}
                  <span className="text-xs font-normal text-slate-400">/mo</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  +$1,000/mo banked · +€500/mo Feb–May
                </p>
              </div>
            </div>

            {/* Strict Accountability Feed */}
            <section className="bg-white rounded-xl border border-slate-200/80 p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Accountability & Behavioral Guardrails
                  </h2>
                  <p className="text-xs text-slate-500">
                    Strict rules on cash discipline & lifestyle caps · Zero backseat trading advice
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {state.alerts.map((alert) => {
                  const isWin = alert.severity === 'win';
                  return (
                    <div
                      key={alert.id}
                      className={`p-3.5 rounded-lg border flex items-start gap-3 ${
                        isWin
                          ? 'bg-emerald-50/40 border-emerald-200/80'
                          : 'bg-rose-50/50 border-rose-200/80'
                      }`}
                    >
                      {isWin ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p
                          className={`text-xs font-semibold ${
                            isWin ? 'text-emerald-900' : 'text-rose-900'
                          }`}
                        >
                          {alert.title}
                        </p>
                        <p
                          className={`text-xs mt-0.5 leading-relaxed ${
                            isWin ? 'text-emerald-800/90' : 'text-rose-800/90'
                          }`}
                        >
                          {alert.detail}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Monthly Spending vs Guardrail Chart + Account Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Monthly Spending vs. $1,000 Target
                    </h3>
                    <p className="text-xs text-slate-500">
                      Combined CAD credit card + Wise EUR converted @ {fxRate.toFixed(4)}
                    </p>
                  </div>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    Cap: $1,000 CAD / €1,000 EUR
                  </span>
                </div>

                <div className="space-y-3.5 mt-4">
                  {state.monthlyHistory.map((m) => {
                    const combinedCad = m.cadSpend + m.eurSpend * fxRate;
                    const pct = Math.min(100, (combinedCad / 5600) * 100);
                    const overCap = combinedCad > 1000;
                    return (
                      <div key={m.month}>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-medium text-slate-700">{m.month}</span>
                          <span className="tabular-nums text-slate-600">
                            {fmtCad(m.cadSpend)}
                            {m.eurSpend > 0 ? ` + ${fmtEur(m.eurSpend)}` : ''} ={' '}
                            <strong className={overCap ? 'text-rose-600' : 'text-emerald-600'}>
                              {fmtCad(combinedCad)}
                            </strong>
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              overCap ? 'bg-rose-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Account Balances Card */}
              <div className="bg-white rounded-xl border border-slate-200/80 p-5 flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">
                    Account Balances
                  </h3>
                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Non-Reg Swing Account</span>
                      <span className="font-medium tabular-nums">{fmtCad(state.accounts.trading)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Carding Vault (3% WS)</span>
                      <span className="font-medium tabular-nums">{fmtCad(state.accounts.cardingVault)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">TFSA Core</span>
                      <span className="font-medium tabular-nums">{fmtCad(state.accounts.tfsa)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">WS Chequing</span>
                      <span className="font-medium tabular-nums">{fmtCad(state.accounts.chequing)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Wise EUR Wallet</span>
                      <span className="font-medium tabular-nums">{fmtEur(state.accounts.wiseEur)}</span>
                    </div>
                    <div className="flex justify-between py-1 text-rose-600">
                      <span>Line of Credit (4.7%)</span>
                      <span className="font-semibold tabular-nums">
                        -{fmtCad(state.accounts.locBalance)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* TAB 2: CASH FLOW & CSV */}
        {activeTab === 'cashflow' && (
          <div className="space-y-6">
            {/* Sunday Multi-CSV Dropzone + Quick Entry */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Sunday Batch CSV Uploader */}
              <div className="bg-white rounded-xl border border-slate-200/80 p-5">
                <div className="flex items-center gap-2 mb-2">
                  <FileSpreadsheet className="w-4 h-4 text-slate-700" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Sunday CSV Batch Dropzone
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mb-4">
                  Select all 4 weekly exports at once: Wealthsimple (Activities, Chequing, Credit Card) + Wise (<code>transaction-history.csv</code>). Duplicates are skipped automatically.
                </p>

                <label className={`flex flex-col items-center justify-center border-2 border-dashed ${isDraggingFile ? 'border-slate-900 bg-slate-100' : 'border-slate-200'} hover:border-slate-400 rounded-xl p-6 text-center cursor-pointer transition bg-slate-50/50`} onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDraggingFile(true); }}
              onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setIsDraggingFile(false); }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDraggingFile(false);
                if (e.dataTransfer?.files?.length) {
                  handleBatchCsvUpload(e.dataTransfer.files);
                }
              }} >
                  <Upload className="w-6 h-6 text-slate-400 mb-2" />
                  <span className="text-xs font-medium text-slate-800">
                    Click to select Sunday CSV files
                  </span>
                  <span className="text-[11px] text-slate-400 mt-1">
                    Supports multi-file selection (.csv, .pdf)
                  </span>
                  <input
                    type="file"
                    accept=".csv,.pdf"
                    multiple
                    onChange={(e) => handleBatchCsvUpload(e.target.files)}
                    className="hidden"
                  />
                </label>

                {importSummary && (
                  <div className="mt-3 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                    <p className="font-semibold">
                      Parsed {importSummary.filesCount} file(s) · Added {importSummary.addedCount} new transactions
                    </p>
                    <p className="text-[11px] text-emerald-700 mt-0.5">
                      {importSummary.detectedFiles.join(' · ')}
                    </p>
                  </div>
                )}
              </div>

              {/* Quick Madrid EUR / CAD Log */}
              <div className="bg-white rounded-xl border border-slate-200/80 p-5">
                <h2 className="text-sm font-semibold text-slate-900 mb-1">
                  Quick Log (Madrid EUR / CAD)
                </h2>
                <p className="text-xs text-slate-500 mb-4">
                  Log cash or mid-week Madrid transactions between Sunday CSV syncs.
                </p>

                <form onSubmit={handleManualEntry} className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      value={entryType}
                      onChange={(e) => setEntryType(e.target.value)}
                      className="px-2.5 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                    >
                      <option value="expense">Expense (-)</option>
                      <option value="income">Income (+)</option>
                    </select>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Amount"
                      value={entryAmount}
                      onChange={(e) => setEntryAmount(e.target.value)}
                      className="px-2.5 py-2 rounded-lg border border-slate-200 text-xs tabular-nums"
                      required
                    />
                    <select
                      value={entryCurrency}
                      onChange={(e) => setEntryCurrency(e.target.value)}
                      className="px-2.5 py-2 rounded-lg border border-slate-200 text-xs bg-white font-medium"
                    >
                      <option value="EUR">EUR (€)</option>
                      <option value="CAD">CAD ($)</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Merchant / Description"
                      value={entryMerchant}
                      onChange={(e) => setEntryMerchant(e.target.value)}
                      className="px-2.5 py-2 rounded-lg border border-slate-200 text-xs"
                    />
                    <select
                      value={entryCategory}
                      onChange={(e) => setEntryCategory(e.target.value)}
                      className="px-2.5 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                    >
                      <option value="Eating out">Eating out</option>
                      <option value="Groceries">Groceries</option>
                      <option value="Transport">Transport</option>
                      <option value="Shopping">Shopping / Clothes</option>
                      <option value="Bars & Nightlife">Bars & Nightlife</option>
                      <option value="Travel">Travel</option>
                      <option value="Spoiling Myself">Spoiling Myself</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition cursor-pointer"
                  >
                    Add Transaction
                  </button>
                </form>
              </div>
            </div>

            {/* Unified Ledger */}
            <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Unified Ledger (CAD + EUR)
                </h3>
                <span className="text-xs text-slate-400">
                  Showing {Math.min(40, state.transactions.length)} of {state.transactions.length}
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {state.transactions.slice(0, 40).map((tx) => (
                  <div
                    key={tx.id}
                    className="px-5 py-3 flex items-center justify-between gap-4 text-xs hover:bg-slate-50/70"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">{tx.merchant}</p>
                      <p className="text-[11px] text-slate-500">
                        {tx.date} · {tx.source} · {tx.category}
                      </p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <p
                        className={`font-semibold ${
                          tx.type === 'income'
                            ? 'text-emerald-600'
                            : tx.type === 'alert'
                            ? 'text-rose-600'
                            : 'text-slate-900'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {tx.currency === 'EUR' ? fmtEur(tx.amount) : fmtCad(tx.amount)}
                      </p>
                      {tx.currency === 'EUR' && (
                        <p className="text-[10px] text-slate-400">
                          ≈ {fmtCad(tx.amount * fxRate)}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteTransaction(tx.id)}
                      title="Delete transaction"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PLAN & PORTFOLIO */}
        {activeTab === 'portfolio' && (
          <div className="space-y-6">
            {/* Row 1: Sport Canada Carding Cycle + Wise EUR Wallet Adjuster */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white rounded-xl border border-slate-200/80 p-5">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Sport Canada AAP Carding Cycle
                  </h2>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {state.cardingCycle.monthsPaid}/12 mos paid
                  </span>
                </div>
                <p className="text-xs text-slate-500 mb-4">
                  6 months guaranteed · 9 months realistic outlook. Every $4,600 bi-monthly payout splits into $2,600 spendable + $2,000 locked in your 3% vault.
                </p>

                <div className="grid grid-cols-12 gap-1.5 mb-4">
                  {Array.from({ length: 12 }).map((_, idx) => {
                    const m = idx + 1;
                    const paid = m <= state.cardingCycle.monthsPaid;
                    const guaranteed = m <= state.cardingCycle.guaranteedMonths;
                    const realistic = m <= state.cardingCycle.realisticMonths;
                    return (
                      <div
                        key={m}
                        className={`h-7 rounded flex items-center justify-center text-[10px] font-semibold ${
                          paid
                            ? 'bg-emerald-600 text-white'
                            : guaranteed
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : realistic
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        M{m}
                      </div>
                    );
                  })}
                </div>

                <button
                  onClick={handleCardingSplit}
                  className="w-full py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition cursor-pointer"
                >
                  Log $4,600 Deposit → Auto-Split ($2,600 / $2,000 Vault)
                </button>
              </div>

              {/* Wise EUR Wallet & LOC Payoff */}
              <div className="bg-white rounded-xl border border-slate-200/80 p-5 space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Wise EUR Wallet Balance
                    </h2>
                    <span className="text-xs text-slate-500 tabular-nums">
                      ≈ {fmtCad(wiseEurInCad)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mb-2">
                    Update your current Wise EUR balance (Real Canoe pays €500/mo Feb–May).
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.01"
                      value={state.accounts.wiseEur}
                      onChange={(e) =>
                        setState(prev => ({
                          ...prev,
                          accounts: { ...cleanAccounts(prev.accounts),
                            wiseEur: parseFloat(e.target.value) || 0
                          }
                        }))
                      }
                      className="w-36 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold tabular-nums"
                    />
                    <span className="text-xs text-slate-500">EUR</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Line of Credit Payoff ({state.accounts.locApr}% APR)
                    </h3>
                    <span className="text-xs font-semibold text-rose-600 tabular-nums">
                      {fmtCad(state.accounts.locBalance)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-600 mt-2">
                    <span>Monthly payment (Jan+): ${locPayment}</span>
                    <span className="font-medium text-emerald-700">
                      Debt-free in {locSimulation.months} mos (~{fmtCad(locSimulation.totalInterest)} int.)
                    </span>
                  </div>
                  <input
                    type="range"
                    min="200"
                    max="1500"
                    step="50"
                    value={locPayment}
                    onChange={(e) => setLocPayment(Number(e.target.value))}
                    className="w-full mt-2 accent-slate-900"
                  />
                </div>
              </div>
            </div>

            {/* Row 2: Spring 2027 Lump Sum Pipeline */}
            <div className="bg-white rounded-xl border border-slate-200/80 p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Spring 2027 Lump Sum Pipeline ($11,788.41 Total)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Pre-assign every dollar to prevent lifestyle creep when windfalls land.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {state.lumpSums.map((ls) => {
                  const allocSum =
                    (ls.allocation?.vault || 0) +
                    (ls.allocation?.tfsa || 0) +
                    (ls.allocation?.trading || 0) +
                    (ls.allocation?.lifestyle || 0);
                  return (
                    <div
                      key={ls.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                          <span>{ls.expectedDate}</span>
                          <span
                            className={`px-2 py-0.5 rounded font-medium ${
                              ls.status === 'Allocated'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {ls.status}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-900">{ls.title}</p>
                        <p className="text-lg font-semibold text-slate-900 mt-1 tabular-nums">
                          {fmtCad(ls.amount)}
                        </p>
                        {allocSum > 0 && (
                          <p className="text-[11px] text-slate-500 mt-1">
                            Vault ${ls.allocation.vault} · TFSA ${ls.allocation.tfsa} · Trade $
                            {ls.allocation.trading} · Fun ${ls.allocation.lifestyle}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => openWindfallModal(ls)}
                        className="mt-3 w-full py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 transition cursor-pointer"
                      >
                        Lock Allocation Split
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Row 3: Non-Registered Swing Trading Ledger (Metrics Only — Zero Unsolicited Advice) */}
            <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Non-Registered Swing Positions (Tracking Only)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Spot equity positions from Wealthsimple export · Self-sustaining ($0 new transfers from vault)
                  </p>
                </div>
                <span className="text-xs font-semibold tabular-nums text-slate-900">
                  {fmtCad(state.accounts.trading)}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
                    <tr>
                      <th className="px-5 py-2.5 font-medium">Ticker</th>
                      <th className="px-5 py-2.5 font-medium">Company</th>
                      <th className="px-5 py-2.5 font-medium text-right">Shares</th>
                      <th className="px-5 py-2.5 font-medium text-right">Last Price</th>
                      <th className="px-5 py-2.5 font-medium text-right">Est. Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {state.swingPositions.map((pos) => (
                      <tr key={pos.symbol} className="hover:bg-slate-50/60">
                        <td className="px-5 py-2.5 font-semibold text-slate-900">{pos.symbol}</td>
                        <td className="px-5 py-2.5 text-slate-600">{pos.name}</td>
                        <td className="px-5 py-2.5 text-right text-slate-700">{pos.qty}</td>
                        <td className="px-5 py-2.5 text-right text-slate-700">
                          ${pos.lastPrice.toFixed(2)}
                        </td>
                        <td className="px-5 py-2.5 text-right font-medium text-slate-900">
                          ${(pos.qty * pos.lastPrice).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* SUNDAY CSV SYNC MODAL */}
      {showSyncModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Sunday Batch CSV Sync
              </h3>
              <button
                onClick={() => setShowSyncModal(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Drop your Wealthsimple CSVs and Wise <code>transaction-history.csv</code> together. New entries sync automatically to your cloud account.
            </p>

            <label className={`flex flex-col items-center justify-center border-2 border-dashed ${isDraggingFile ? 'border-slate-900 bg-slate-100' : 'border-slate-200'} hover:border-slate-400 rounded-xl p-6 text-center cursor-pointer transition bg-slate-50`} onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDraggingFile(true); }}
              onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setIsDraggingFile(false); }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDraggingFile(false);
                if (e.dataTransfer?.files?.length) {
                  handleBatchCsvUpload(e.dataTransfer.files);
                }
              }} >
              <Upload className="w-6 h-6 text-slate-500 mb-2" />
              <span className="text-xs font-medium text-slate-900">
                Choose CSV / PDF Files
              </span>
              <input
                type="file"
                accept=".csv,.pdf"
                multiple
                onChange={(e) => handleBatchCsvUpload(e.target.files)}
                className="hidden"
              />
            </label>

            {importSummary && (
              <div className="mt-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                <p className="font-semibold">
                  Imported {importSummary.addedCount} new items from {importSummary.filesCount} file(s)
                </p>
                <p className="text-[11px] text-emerald-700 mt-1">
                  {importSummary.detectedFiles.join(', ')}
                </p>
              </div>
            )}

            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setShowSyncModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WINDFALL SPLITTER MODAL */}
      {splittingLumpSum && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Assign {splittingLumpSum.title}
              </h3>
              <button
                onClick={() => setSplittingLumpSum(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Total Windfall: <strong>{fmtCad(splittingLumpSum.amount)}</strong>
            </p>

            <div className="space-y-3 text-xs">
              {[
                { key: 'vault', label: 'Carding Vault Top-Up (3%)' },
                { key: 'tfsa', label: 'TFSA Core Contribution' },
                { key: 'trading', label: 'Non-Reg Swing Capital' },
                { key: 'lifestyle', label: 'Guilt-Free Lifestyle / Travel' }
              ].map((b) => (
                <div key={b.key} className="flex items-center justify-between gap-3">
                  <label className="text-slate-700">{b.label}</label>
                  <input
                    type="number"
                    step="50"
                    value={splitForm[b.key]}
                    onChange={(e) =>
                      setSplitForm({ ...splitForm, [b.key]: parseFloat(e.target.value) || 0 })
                    }
                    className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-200 text-right tabular-nums"
                  />
                </div>
              ))}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setSplittingLumpSum(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={saveWindfallSplit}
                className="px-4 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium cursor-pointer"
              >
                Save Split
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MULTI-DEVICE CLOUD SYNC MODAL */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Multi-Device Cloud Sync
              </h3>
              <button
                onClick={() => setShowAuthModal(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {user ? (
              <div className="space-y-4 text-xs">
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900">
                  <p className="font-semibold">Connected & Syncing</p>
                  <p className="text-[11px] mt-0.5">{user.email}</p>
                </div>
                <p className="text-slate-500">
                  Sign in with this same account on your iPhone and iPad to mirror all Sunday CSV imports automatically.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={exportJsonBackup}
                    className="flex-1 py-2 rounded-lg border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    Export JSON Backup
                  </button>
                  <button
                    onClick={() => signOut(auth)}
                    className="px-3 py-2 rounded-lg bg-rose-50 text-rose-700 font-medium hover:bg-rose-100 cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <p className="text-slate-500">
                  Sign in once on your Mac and iPhone to sync your balances, CSV uploads, and guardrails in real time.
                </p>

                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  className="w-full py-2.5 rounded-lg bg-slate-900 text-white font-medium hover:bg-slate-800 transition cursor-pointer"
                >
                  Continue with Google
                </button>
                {authError && (
                  <p className="p-2 rounded bg-rose-50 border border-rose-200 text-[11px] text-rose-700 break-words">
                    {authError}
                  </p>
                )}

                <div className="relative py-1 text-center text-[11px] text-slate-400">
                  or with email
                </div>

                <form onSubmit={handleEmailAuth} className="space-y-2.5">
                  <input
                    type="email"
                    placeholder="Email"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                    required
                  />
                  <input
                    type="password"
                    placeholder="Password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                    required
                  />
                  {authError && (
                    <p className="text-[11px] text-rose-600">{authError}</p>
                  )}
                  <button
                    type="submit"
                    className="w-full py-2 rounded-lg border border-slate-200 font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    {authMode === 'login' ? 'Sign In' : 'Create Account'}
                  </button>
                </form>

                <button
                  onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
                  className="w-full text-[11px] text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  {authMode === 'login'
                    ? 'Need an account? Create one'
                    : 'Already have an account? Sign in'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
