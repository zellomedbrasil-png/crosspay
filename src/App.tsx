import React, { useState, useMemo, useEffect, useRef } from 'react';

// ─── TYPES ────────────────────────────────────────────────────────────────────

type Pair      = 'BRL/USDT' | 'USDT/BOB';
type TxStatus  = 'Concluído' | 'Pendente' | 'Falhou';
type KycStatus = 'Aprovado' | 'Em Análise' | 'Bloqueado';
type RiskLevel = 'Baixo' | 'Médio' | 'Alto';
type Page      = 'dashboard' | 'operations' | 'treasury' | 'compliance' | 'settings';

interface Transaction {
  id: string;
  timestamp: string;
  pair: Pair;
  type: 'Compra' | 'Venda';
  clientName: string;
  clientDoc: string;
  inputVal: number;
  clientRate: number;
  costRate: number;
  outputVal: number;
  profitUsdt: number;
  profitLocal: number;
  status: TxStatus;
  notes: string;
}

interface Client {
  id: string;
  name: string;
  doc: string;
  country: string;
  flag: string;
  kyc: KycStatus;
  risk: RiskLevel;
  since: string;
  txCount: number;
  totalVolume: number;
}

interface Rebalance {
  id: string;
  timestamp: string;
  fromWallet: 'BRL' | 'USDT' | 'BOB';
  toWallet: 'BRL' | 'USDT' | 'BOB';
  amountFrom: number;
  rate: number;
  amountTo: number;
  notes: string;
}

interface HistoryPoint {
  date: string;
  volumeUsd: number;
  profitUsd: number;
}

// ─── SEED DATA ────────────────────────────────────────────────────────────────

const SEED_TXS: Transaction[] = [
  { id: 'TX-9021', timestamp: '06/06/2026 09:15:32', pair: 'BRL/USDT', type: 'Compra',  clientName: 'Roberto Arcanjo',        clientDoc: '123.456.789-00', inputVal: 150000, clientRate: 5.25, costRate: 5.20, outputVal: 28571.43, profitLocal: 1428.57, profitUsdt:  274.73, status: 'Concluído', notes: 'Liquidação via Pix banco parceiro' },
  { id: 'TX-9022', timestamp: '06/06/2026 10:42:11', pair: 'USDT/BOB', type: 'Venda',   clientName: 'Importadora La Paz SRL',  clientDoc: '20-4829381-3',   inputVal:  50000, clientRate: 6.98, costRate: 6.92, outputVal: 349000,   profitLocal: 3000,    profitUsdt:  433.53, status: 'Concluído', notes: 'Transferência física em La Paz' },
  { id: 'TX-9023', timestamp: '06/06/2026 11:05:00', pair: 'BRL/USDT', type: 'Compra',  clientName: 'Ana Silva Medeiros',      clientDoc: '987.654.321-11', inputVal:  80000, clientRate: 5.26, costRate: 5.21, outputVal: 15209.13, profitLocal:  760.46, profitUsdt:  145.96, status: 'Pendente',  notes: 'Aguardando confirmação TED' },
  { id: 'TX-9024', timestamp: '06/06/2026 13:30:15', pair: 'USDT/BOB', type: 'Venda',   clientName: 'Bolívia Mineração Ltda',  clientDoc: '10-2938481-9',   inputVal: 120000, clientRate: 7.01, costRate: 6.94, outputVal: 841200,   profitLocal: 8400,    profitUsdt: 1210.37, status: 'Concluído', notes: 'Liquidação OTC expressa' },
  { id: 'TX-9025', timestamp: '06/06/2026 14:12:45', pair: 'BRL/USDT', type: 'Compra',  clientName: 'Carlos Eduardo Santos',   clientDoc: '456.123.789-22', inputVal: 200000, clientRate: 5.24, costRate: 5.22, outputVal: 38167.94, profitLocal:  763.36, profitUsdt:  146.24, status: 'Falhou',    notes: 'Limite diário do cliente excedido' },
];

const SEED_CLIENTS: Client[] = [
  { id: 'CLI-001', name: 'Roberto Arcanjo',        doc: '123.456.789-00', country: 'Brasil',  flag: '🇧🇷', kyc: 'Aprovado',   risk: 'Baixo', since: '01/03/2026', txCount: 12, totalVolume: 1850000  },
  { id: 'CLI-002', name: 'Importadora La Paz SRL', doc: '20-4829381-3',   country: 'Bolívia', flag: '🇧🇴', kyc: 'Aprovado',   risk: 'Médio', since: '15/01/2026', txCount: 28, totalVolume: 5400000  },
  { id: 'CLI-003', name: 'Ana Silva Medeiros',      doc: '987.654.321-11', country: 'Brasil',  flag: '🇧🇷', kyc: 'Em Análise', risk: 'Médio', since: '02/06/2026', txCount: 1,  totalVolume: 80000    },
  { id: 'CLI-004', name: 'Bolívia Mineração Ltda',  doc: '10-2938481-9',   country: 'Bolívia', flag: '🇧🇴', kyc: 'Aprovado',   risk: 'Baixo', since: '10/02/2026', txCount: 45, totalVolume: 12300000 },
  { id: 'CLI-005', name: 'Carlos Eduardo Santos',   doc: '456.123.789-22', country: 'Brasil',  flag: '🇧🇷', kyc: 'Bloqueado',  risk: 'Alto',  since: '28/05/2026', txCount: 0,  totalVolume: 0        },
];

const SEED_REBALANCES: Rebalance[] = [
  { id: 'REB-101', timestamp: '05/06/2026 17:00:00', fromWallet: 'USDT', toWallet: 'BRL', amountFrom: 50000, rate: 5.18, amountTo: 259000, notes: 'Recarga de liquidez BRL via Pix OTC Partner' },
];

const SEED_HISTORY: HistoryPoint[] = [
  { date: '03/06', volumeUsd: 142000, profitUsd: 2150 },
  { date: '04/06', volumeUsd: 185000, profitUsd: 2980 },
  { date: '05/06', volumeUsd: 210000, profitUsd: 3400 },
  { date: '06/06', volumeUsd: 380000, profitUsd: 5930 },
  { date: '07/06', volumeUsd: 290000, profitUsd: 4620 },
  { date: '08/06', volumeUsd: 430000, profitUsd: 6890 },
  { date: '09/06', volumeUsd: 520000, profitUsd: 8450 },
];

const BASE_BRL  = 1_500_000;
const BASE_USDT =   350_000;
const BASE_BOB  = 2_500_000;

// ─── HELPERS ──────────────────────────────────────────────────────────────────

const fmtBRL  = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 }).format(v);
const fmtUSD  = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(v);
const fmtBOB  = (v: number) => `Bs ${new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(v)}`;
const fmtNum  = (v: number) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);
const fmtPct  = (v: number) => `${v.toFixed(3)}%`;

const nowTs = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};

const initials = (name?: string) => {
  if (!name || typeof name !== 'string') return '??';
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase();
};

// ─── SVG ICONS ────────────────────────────────────────────────────────────────

const IconDashboard = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
    <rect x="3" y="3" width="7" height="9" rx="1" />
    <rect x="14" y="3" width="7" height="5" rx="1" />
    <rect x="14" y="12" width="7" height="9" rx="1" />
    <rect x="3" y="16" width="7" height="5" rx="1" />
  </svg>
);

const IconOperations = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
    <polyline points="16 3 21 3 21 8" />
    <line x1="4" y1="20" x2="21" y2="3" />
    <polyline points="21 16 21 21 16 21" />
    <line x1="15" y1="15" x2="21" y2="21" />
    <line x1="4" y1="4" x2="9" y2="9" />
  </svg>
);

const IconTreasury = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <line x1="12" y1="4" x2="12" y2="20" />
    <circle cx="12" cy="12" r="2" />
  </svg>
);

const IconCompliance = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </svg>
);

const IconSettings = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);

const IconAlertWarning = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, color: 'var(--brand-amber)' }}>
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

const IconAlertDanger = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, color: 'var(--brand-rose)' }}>
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

const IconTrash = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    <line x1="10" y1="11" x2="10" y2="17" />
    <line x1="14" y1="11" x2="14" y2="17" />
  </svg>
);

const IconClose = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const IconPrint = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
    <polyline points="6 9 6 2 18 2 18 9" />
    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" />
  </svg>
);

const IconChevronRight = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

const IconChevronLeft = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
    <polyline points="15 18 9 12 15 6" />
  </svg>
);

const IconLightning = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
  </svg>
);

const IconImport = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="14 10 12 12 10 10" />
    <line x1="12" y1="12" x2="12" y2="3" />
  </svg>
);

const IconExport = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="10 7 12 5 14 7" />
    <line x1="12" y1="5" x2="12" y2="15" />
  </svg>
);

const IconPlus = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

const IconClipboard = () => (
  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
    <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
  </svg>
);

const IconRefresh = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
    <polyline points="23 4 23 10 17 10" />
    <polyline points="1 20 1 14 7 14" />
    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
  </svg>
);

// ─── NAV CONFIG ───────────────────────────────────────────────────────────────

const NAV = [
  { id: 'dashboard'   as Page, iconId: 'dashboard',  label: 'Dashboard CFO'       },
  { id: 'operations'  as Page, iconId: 'operations', label: 'Mesa de Operações'   },
  { id: 'treasury'    as Page, iconId: 'treasury',   label: 'Tesouraria'          },
  { id: 'compliance'  as Page, iconId: 'compliance', label: 'Compliance / KYC'    },
];

const PAGE_LABEL: Record<Page, string> = {
  dashboard:   'Dashboard CFO',
  operations:  'Mesa de Operações',
  treasury:    'Tesouraria & Liquidez',
  compliance:  'Compliance / KYC',
  settings:    'Configurações',
};

const ChartSVG = () => {
  const maxVol = Math.max(...SEED_HISTORY.map(h => h.volumeUsd), 1);
  const maxProf = Math.max(...SEED_HISTORY.map(h => h.profitUsd), 1);
  
  const width = 500;
  const height = 150;
  const padding = 25;
  
  const linePoints = SEED_HISTORY.map((h, i) => {
    const x = padding + (i * (width - padding * 2) / (SEED_HISTORY.length - 1));
    const y = height - padding - (h.profitUsd * (height - padding * 2) / maxProf);
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="finance-chart" style={{ width: '100%', height: '100%' }}>
      {/* Grid lines */}
      {[0, 0.25, 0.5, 0.75, 1].map((r, idx) => {
        const y = padding + r * (height - padding * 2);
        return (
          <line key={idx} x1={padding} y1={y} x2={width - padding} y2={y} stroke="var(--border-subtle)" strokeWidth="0.5" strokeDasharray="3 3" />
        );
      })}
      
      {/* Bars for volume */}
      {SEED_HISTORY.map((h, i) => {
        const x = padding + (i * (width - padding * 2) / (SEED_HISTORY.length - 1)) - 8;
        const barHeight = (h.volumeUsd * (height - padding * 2) / maxVol);
        const y = height - padding - barHeight;
        return (
          <rect key={i} x={x} y={y} width="16" height={barHeight} fill="var(--brand-primary-dim)" rx="2" stroke="var(--brand-primary)" strokeWidth="0.5" style={{ opacity: 0.7 }} />
        );
      })}
      
      {/* Profit line */}
      <polyline fill="none" stroke="var(--brand-emerald)" strokeWidth="2" points={linePoints} />
      
      {/* Dots on line */}
      {SEED_HISTORY.map((h, i) => {
        const x = padding + (i * (width - padding * 2) / (SEED_HISTORY.length - 1));
        const y = height - padding - (h.profitUsd * (height - padding * 2) / maxProf);
        return (
          <circle key={i} cx={x} cy={y} r="3" fill="var(--brand-emerald)" stroke="var(--bg-elevated)" strokeWidth="1" />
        );
      })}

      {/* X Axis Labels */}
      {SEED_HISTORY.map((h, i) => {
        const x = padding + (i * (width - padding * 2) / (SEED_HISTORY.length - 1));
        return (
          <text key={i} x={x} y={height - 5} fill="var(--text-medium)" fontSize="7" textAnchor="middle" fontFamily="var(--font-mono)">
            {h.date}
          </text>
        );
      })}
    </svg>
  );
};

// ─── APP ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [page,      setPage]      = useState<Page>('dashboard');
  const [collapsed, setCollapsed] = useState(false);

  const [transactions, setTxs] = useState<Transaction[]>(() => {
    try {
      const s = localStorage.getItem('cp_txs_v4');
      if (s) {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed)) return parsed.filter(Boolean);
      }
    } catch (e) {
      console.error(e);
    }
    return SEED_TXS;
  });

  const [clients, setClients] = useState<Client[]>(() => {
    try {
      const s = localStorage.getItem('cp_cli_v2');
      if (s) {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed)) return parsed.filter(Boolean);
      }
    } catch (e) {
      console.error(e);
    }
    return SEED_CLIENTS;
  });

  const [taxRate, setTaxRate] = useState<number>(() => {
    try {
      const s = localStorage.getItem('cp_tax_v3');
      if (s) {
        const val = parseFloat(s);
        if (!isNaN(val)) return val;
      }
    } catch (e) {
      console.error(e);
    }
    return 15;
  });

  const [rebalances, setRebalances] = useState<Rebalance[]>(() => {
    try {
      const s = localStorage.getItem('cp_reb_v1');
      if (s) {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed)) return parsed.filter(Boolean);
      }
    } catch (e) {
      console.error(e);
    }
    return SEED_REBALANCES;
  });

  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [filter,     setFilter]     = useState<'Tudo' | Pair>('Tudo');
  const [query,      setQuery]      = useState('');

  // Form state — operations
  const [fPair,   setFPair]   = useState<Pair>('BRL/USDT');
  const [fType,   setFType]   = useState<'Compra' | 'Venda'>('Compra');
  const [fName,   setFName]   = useState('');
  const [fDoc,    setFDoc]    = useState('');
  const [fInput,  setFInput]  = useState('');
  const [fCli,    setFCli]    = useState('');
  const [fCost,   setFCost]   = useState('');
  const [fStat,   setFStat]   = useState<TxStatus>('Concluído');
  const [fNotes,  setFNotes]  = useState('');

  // Form state — rebalancing simulator
  const [rebFrom, setRebFrom] = useState<'BRL' | 'USDT' | 'BOB'>('USDT');
  const [rebTo, setRebTo] = useState<'BRL' | 'USDT' | 'BOB'>('BRL');
  const [rebAmount, setRebAmount] = useState('');
  const [rebRate, setRebRate] = useState('');
  const [rebNotes, setRebNotes] = useState('');

  // Form state — new client
  const [ncName,    setNcName]    = useState('');
  const [ncDoc,     setNcDoc]     = useState('');
  const [ncCountry, setNcCountry] = useState('Brasil');
  const [ncFlag,    setNcFlag]    = useState('🇧🇷');

  const fileRef = useRef<HTMLInputElement>(null);

  // Persist
  useEffect(() => { localStorage.setItem('cp_txs_v4', JSON.stringify(transactions)); }, [transactions]);
  useEffect(() => { localStorage.setItem('cp_cli_v2', JSON.stringify(clients)); },     [clients]);
  useEffect(() => { localStorage.setItem('cp_tax_v3', taxRate.toString()); },          [taxRate]);
  useEffect(() => { localStorage.setItem('cp_reb_v1', JSON.stringify(rebalances)); },  [rebalances]);

  // Dynamic compliance registry search
  const selectedClientFromRegistry = useMemo(() => {
    if (!fDoc && !fName) return null;
    return clients.filter(Boolean).find(c => {
      const docMatch = fDoc && c.doc && c.doc.replace(/\D/g, '') === fDoc.replace(/\D/g, '');
      const nameMatch = fName && c.name && c.name.toLowerCase() === fName.toLowerCase();
      return docMatch || nameMatch;
    });
  }, [clients, fDoc, fName]);

  // Preset spread
  const applySpread = (pct: number) => {
    const base = fPair === 'BRL/USDT' ? 5.20 : 6.90;
    setFCost(base.toFixed(3));
    setFCli((base * (1 + pct / 100)).toFixed(3));
  };

  // Accounting engine
  const acc = useMemo(() => {
    let ttv = 0, gross = 0, brlVol = 0, bobVol = 0, brlPnl = 0, bobPnl = 0, count = 0;
    let brl = BASE_BRL, usdt = BASE_USDT, bob = BASE_BOB;

    transactions.forEach(tx => {
      if (tx.status !== 'Concluído') return;
      count++;
      if (tx.pair === 'BRL/USDT') {
        const usd = tx.inputVal / tx.costRate;
        ttv += usd; brlVol += usd; gross += tx.profitUsdt; brlPnl += tx.profitLocal;
        if (tx.type === 'Compra') { brl += tx.inputVal;  usdt -= tx.outputVal; }
        else                      { usdt += tx.inputVal; brl  -= tx.outputVal; }
      } else {
        ttv += tx.inputVal; bobVol += tx.inputVal; gross += tx.profitUsdt; bobPnl += tx.profitLocal;
        if (tx.type === 'Venda') { usdt += tx.inputVal; bob  -= tx.outputVal; }
        else                     { bob  += tx.inputVal; usdt -= tx.outputVal; }
      }
    });

    // Apply rebalances to wallet balances
    rebalances.forEach(r => {
      if (r.fromWallet === 'BRL') brl -= r.amountFrom;
      else if (r.fromWallet === 'USDT') usdt -= r.amountFrom;
      else if (r.fromWallet === 'BOB') bob -= r.amountFrom;

      if (r.toWallet === 'BRL') brl += r.amountTo;
      else if (r.toWallet === 'USDT') usdt += r.amountTo;
      else if (r.toWallet === 'BOB') bob += r.amountTo;
    });

    const tax = gross > 0 ? gross * taxRate / 100 : 0;
    return { ttv, gross, tax, net: gross - tax, brlVol, bobVol, brlPnl, bobPnl, count, brl, usdt, bob };
  }, [transactions, rebalances, taxRate]);

  const volPct = useMemo(() => {
    const total = acc.brlVol + acc.bobVol;
    if (!total) return { brl: 50, bob: 50 };
    return { brl: Math.round(acc.brlVol / total * 100), bob: Math.round(acc.bobVol / total * 100) };
  }, [acc]);

  const alerts = useMemo(() => {
    const a: { level: 'warn' | 'crit'; msg: string }[] = [];
    if (acc.brl  < 300_000) a.push({ level: 'crit', msg: 'Saldo BRL crítico (< R$ 300k). Execute rebalanceamento via OTC parceiro com urgência.' });
    else if (acc.brl < 500_000) a.push({ level: 'warn', msg: 'Saldo BRL abaixo do nível operacional mínimo recomendado (R$ 500k).' });
    if (acc.usdt < 70_000)  a.push({ level: 'crit', msg: 'Hot Wallet USDT abaixo do limite crítico (< 70k USDT). Rebalanceamento cripto imediato.' });
    if (acc.bob  < 500_000) a.push({ level: 'warn', msg: 'Caixa físico BOB em nível de atenção (< Bs 500k). Verifique o caixa operacional em La Paz.' });
    return a;
  }, [acc]);

  const filteredTxs = useMemo(() =>
    transactions.filter(tx => {
      const pairOk   = filter === 'Tudo' || tx.pair === filter;
      const q        = query.toLowerCase();
      const searchOk = !q || tx.clientName.toLowerCase().includes(q) || tx.id.toLowerCase().includes(q) || tx.clientDoc.includes(q);
      return pairOk && searchOk;
    }), [transactions, filter, query]);

  // Operations
  const submitTx = (e: React.FormEvent) => {
    e.preventDefault();
    const v = parseFloat(fInput), cliR = parseFloat(fCli), costR = parseFloat(fCost);
    if ([v, cliR, costR].some(n => isNaN(n) || n <= 0)) { alert('Preencha todos os campos numéricos corretamente.'); return; }

    // Compliance Check
    if (selectedClientFromRegistry) {
      if (selectedClientFromRegistry.kyc === 'Bloqueado') {
        alert('ERRO DE COMPLIANCE: Operação recusada. Esta contraparte está Bloqueada no sistema.');
        return;
      }
      
      // Calculate daily accumulated volume for this client (only completed txs)
      const registryDoc = selectedClientFromRegistry.doc || '';
      const clientTxToday = transactions.filter(t => {
        if (!t.clientDoc || !registryDoc) return false;
        return t.clientDoc.replace(/\D/g, '') === registryDoc.replace(/\D/g, '') && t.status === 'Concluído';
      });
      const currentVolumeBrl = clientTxToday.reduce((sum, t) => {
        const valBrl = t.pair === 'BRL/USDT' ? t.inputVal : t.inputVal * 5.20;
        return sum + valBrl;
      }, 0);
      
      const newTxVolumeBrl = fPair === 'BRL/USDT' ? v : v * 5.20;
      const totalProjectedVolumeBrl = currentVolumeBrl + newTxVolumeBrl;
      
      const riskProfile = selectedClientFromRegistry.risk || 'Médio';
      const limit = riskProfile === 'Baixo' ? 500000 : riskProfile === 'Médio' ? 150000 : 0;
      if (totalProjectedVolumeBrl > limit) {
        alert(`ALERTA DE COMPLIANCE: Esta operação excede o limite diário de R$ ${fmtNum(limit)} para o perfil de risco do cliente.\nVolume acumulado projetado: R$ ${fmtNum(totalProjectedVolumeBrl)}.`);
        return;
      }
    }

    let out = 0, profL = 0, profU = 0;
    if (fPair === 'BRL/USDT') { out = v / cliR; profL = v * (1 - costR / cliR); profU = profL / costR; }
    else                       { out = v * cliR; profL = v * (cliR - costR);     profU = profL / costR; }

    setTxs(p => [{
      id:          `TX-${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp:   nowTs(),
      pair:        fPair,
      type:        fType,
      clientName:  fName.trim()  || 'Consumidor Final',
      clientDoc:   fDoc.trim()   || '000.000.000-00',
      inputVal:    v,
      clientRate:  +cliR.toFixed(3),
      costRate:    +costR.toFixed(3),
      outputVal:   +out.toFixed(2),
      profitLocal: +profL.toFixed(2),
      profitUsdt:  +profU.toFixed(2),
      status:      fStat,
      notes:       fNotes,
    }, ...p]);
    setFInput(''); setFCli(''); setFCost(''); setFName(''); setFDoc(''); setFNotes('');
  };

  // Rebalancing logic
  const handleRebalance = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(rebAmount);
    const rate = parseFloat(rebRate) || 1;
    if (isNaN(amount) || amount <= 0) { alert('Digite um valor de transferência válido.'); return; }
    if (rebFrom === rebTo) { alert('Selecione carteiras de origem e destino diferentes.'); return; }
    
    const sourceBalance = rebFrom === 'BRL' ? acc.brl : rebFrom === 'USDT' ? acc.usdt : acc.bob;
    if (amount > sourceBalance) {
      alert(`Saldo insuficiente na carteira de origem. Saldo disponível: ${rebFrom === 'BRL' ? fmtBRL(acc.brl) : rebFrom === 'USDT' ? fmtNum(acc.usdt) + ' USDT' : fmtBOB(acc.bob)}`);
      return;
    }
    
    const amountDest = amount * rate;
    
    setRebalances(prev => [
      {
        id: `REB-${Math.floor(100 + Math.random() * 900)}`,
        timestamp: nowTs(),
        fromWallet: rebFrom,
        toWallet: rebTo,
        amountFrom: amount,
        rate: rate,
        amountTo: amountDest,
        notes: rebNotes.trim() || 'Ajuste de liquidez de tesouraria'
      },
      ...prev
    ]);
    
    setRebAmount('');
    setRebRate('');
    setRebNotes('');
    alert('Operação de rebalanceamento registrada com sucesso e saldos atualizados.');
  };

  const simulateTx = () => {
    const pair: Pair = Math.random() > 0.5 ? 'BRL/USDT' : 'USDT/BOB';
    const vol   = Math.floor(10000 + Math.random() * 230000);
    const cost  = pair === 'BRL/USDT' ? 5.18 + Math.random() * 0.08 : 6.85 + Math.random() * 0.12;
    const cliR  = cost * (1 + (0.5 + Math.random() * 2) / 100);
    const names = ['Gabriel Costa', 'Beatriz Neves', 'Lucas Pinto', 'Juliana Rocha', 'Fernando Lima', 'Mariana Souza'];
    let out = 0, profL = 0, profU = 0;
    if (pair === 'BRL/USDT') { out = vol / cliR; profL = vol * (1 - cost / cliR); profU = profL / cost; }
    else                      { out = vol * cliR; profL = vol * (cliR - cost);     profU = profL / cost; }
    setTxs(p => [{
      id: `TX-${Math.floor(1000 + Math.random() * 9000)}`, timestamp: nowTs(), pair,
      type: Math.random() > 0.5 ? 'Compra' : 'Venda',
      clientName: names[Math.floor(Math.random() * names.length)],
      clientDoc: `${Math.floor(100+Math.random()*900)}.${Math.floor(100+Math.random()*900)}.${Math.floor(100+Math.random()*900)}-${Math.floor(10+Math.random()*90)}`,
      inputVal: vol, clientRate: +cliR.toFixed(3), costRate: +cost.toFixed(3),
      outputVal: +out.toFixed(2), profitLocal: +profL.toFixed(2), profitUsdt: +profU.toFixed(2),
      status: 'Concluído', notes: 'Simulação contábil',
    }, ...p]);
  };

  const exportCSV = () => {
    const rows = transactions.map(t =>
      `"${t.id}","${t.timestamp}","${t.pair}","${t.type}","${t.clientName}","${t.clientDoc}",` +
      `${t.inputVal},${t.clientRate},${t.costRate},${t.outputVal},${t.profitUsdt},"${t.status}","${t.notes}"`
    );
    const csv = 'ID,Timestamp,Par,Tipo,Cliente,Documento,Vol.Entrada,Tx.Cliente,Tx.Custo,Vol.Saída,Lucro.USD,Status,Notas\n' + rows.join('\n');
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' })),
      download: `crosspay_${new Date().toISOString().split('T')[0]}.csv`,
    });
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  };

  const importCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const lines = (ev.target?.result as string).split('\n');
        const parsed: Transaction[] = [];
        for (let i = 1; i < lines.length; i++) {
          const m = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g);
          if (!m || m.length < 12) continue;
          const c = m.map(x => x.replace(/^"|"$/g, ''));
          parsed.push({
            id: c[0], timestamp: c[1],
            pair: c[2] === 'USDT/BOB' ? 'USDT/BOB' : 'BRL/USDT',
            type: c[3] === 'Venda' ? 'Venda' : 'Compra',
            clientName: c[4], clientDoc: c[5],
            inputVal: +c[6], clientRate: +c[7], costRate: +c[8],
            outputVal: +c[9], profitUsdt: +c[10], profitLocal: 0,
            status: c[11] === 'Falhou' ? 'Falhou' : c[11] === 'Pendente' ? 'Pendente' : 'Concluído',
            notes: c[12] || '',
          });
        }
        if (parsed.length) { setTxs(p => [...parsed, ...p]); alert(`${parsed.length} transações importadas.`); }
        else alert('Nenhuma transação válida encontrada no arquivo.');
      } catch { alert('Erro ao processar o arquivo CSV.'); }
    };
    reader.readAsText(file);
    if (fileRef.current) fileRef.current.value = '';
  };

  const addClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ncName.trim() || !ncDoc.trim()) return;
    setClients(p => [{
      id: `CLI-${String(p.length + 1).padStart(3, '0')}`,
      name: ncName.trim(), doc: ncDoc.trim(), country: ncCountry, flag: ncFlag,
      kyc: 'Em Análise', risk: 'Médio', since: nowTs().split(' ')[0], txCount: 0, totalVolume: 0,
    }, ...p]);
    setNcName(''); setNcDoc('');
  };

  // ─── ICON helper ────────────────────────────────────────────────────────────
  const TxIcon = ({ status }: { status: TxStatus }) => {
    const cls = status === 'Concluído' ? 'ok' : status === 'Pendente' ? 'wait' : 'fail';
    return (
      <div className={`tx-icon ${cls}`} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
        {status === 'Concluído' && (
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
        {status === 'Pendente' && (
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        )}
        {status === 'Falhou' && (
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        )}
      </div>
    );
  };

  // Operations Preview calculations
  const previewVolIn = parseFloat(fInput) || 0;
  const previewCostRate = parseFloat(fCost) || 0;
  const previewCliRate = parseFloat(fCli) || 0;

  let previewVolOut = 0;
  let previewProfitUsd = 0;
  let previewSpreadPct = 0;

  if (previewVolIn > 0 && previewCostRate > 0 && previewCliRate > 0) {
    if (fPair === 'BRL/USDT') {
      previewVolOut = previewVolIn / previewCliRate;
      const profitBrl = previewVolIn * (1 - previewCostRate / previewCliRate);
      previewProfitUsd = profitBrl / previewCostRate;
      previewSpreadPct = ((previewCliRate - previewCostRate) / previewCostRate) * 100;
    } else { // USDT/BOB
      previewVolOut = previewVolIn * previewCliRate;
      const profitBob = previewVolIn * (previewCliRate - previewCostRate);
      previewProfitUsd = profitBob / previewCostRate;
      previewSpreadPct = ((previewCliRate - previewCostRate) / previewCostRate) * 100;
    }
  }

  // ─── RENDER ──────────────────────────────────────────────────────────────────
  return (
    <div className="app-shell">

      {/* ── SIDEBAR ─────────────────────────────────────────────────────────── */}
      <aside className={`sidebar${collapsed ? ' collapsed' : ''}`}>

        <div className="sidebar-brand">
          <img src="/logo.jpg" alt="Crosspay" className="brand-logo" />
          <div className="brand-text">
            <span className="brand-name">Crosspay</span>
            <span className="brand-entity">Global SRL</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <span className="nav-group-label">Módulos</span>
          {NAV.map(item => (
            <div
              key={item.id}
              className={`nav-item${page === item.id ? ' active' : ''}`}
              onClick={() => setPage(item.id)}
            >
              <span className="nav-icon">
                {item.iconId === 'dashboard' && <IconDashboard />}
                {item.iconId === 'operations' && <IconOperations />}
                {item.iconId === 'treasury' && <IconTreasury />}
                {item.iconId === 'compliance' && <IconCompliance />}
              </span>
              <span className="nav-label">{item.label}</span>
              {item.id === 'treasury' && alerts.length > 0 && (
                <span className="nav-badge">{alerts.length}</span>
              )}
            </div>
          ))}

          <span className="nav-group-label" style={{ marginTop: '8px' }}>Sistema</span>
          <div
            className={`nav-item${page === 'settings' ? ' active' : ''}`}
            onClick={() => setPage('settings')}
          >
            <span className="nav-icon"><IconSettings /></span>
            <span className="nav-label">Configurações</span>
          </div>
        </nav>

        <div className="sidebar-footer">
          <button className="collapse-btn" onClick={() => setCollapsed(p => !p)}>
            <span className="collapse-icon" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              {collapsed ? <IconChevronRight /> : <IconChevronLeft />}
            </span>
            <span className="collapse-label">Recolher menu</span>
          </button>
        </div>
      </aside>

      {/* ── MAIN ────────────────────────────────────────────────────────────── */}
      <div className="main-content">

        {/* ── TOPBAR ────────────────────────────────────────────────────────── */}
        <header className="topbar">
          <div className="topbar-breadcrumb">
            <span className="breadcrumb-company">Crosspay Global</span>
            <span className="breadcrumb-sep">/</span>
            <span className="breadcrumb-page">{PAGE_LABEL[page]}</span>
          </div>
          <div className="topbar-actions">
            <div className="tax-control">
              <span>Imposto diário</span>
              <input
                type="number"
                min="0" max="100" step="0.5"
                value={taxRate}
                onChange={e => setTaxRate(Math.max(0, parseFloat(e.target.value) || 0))}
              />
              <span>%</span>
            </div>
            <div className="topbar-status">
              <div className="status-indicator" />
              <span>Sistema online</span>
            </div>
          </div>
        </header>

        {/* ── PAGE ────────────────────────────────────────────────────────────── */}
        <div className="page-content">

          {/* ══════════════════════════════════════════════ DASHBOARD ══════ */}
          {page === 'dashboard' && (
            <div className="gap-stack-lg">

              {/* KPIs */}
              <div className="kpi-grid">
                <div className="kpi-card c1">
                  <div className="kpi-eyebrow">Volume Transacionado (TTV)</div>
                  <div className="kpi-value sky">{fmtUSD(acc.ttv)}</div>
                  <div className="kpi-caption">{acc.count} operações concluídas · sessão atual</div>
                </div>
                <div className="kpi-card c2">
                  <div className="kpi-eyebrow">Lucro Bruto de Spread</div>
                  <div className="kpi-value emerald">{fmtUSD(acc.gross)}</div>
                  <div className="kpi-caption">BRL: {fmtBRL(acc.brlPnl)} · BOB: {fmtBOB(acc.bobPnl)}</div>
                </div>
                <div className="kpi-card c3">
                  <div className="kpi-eyebrow">Provisão Fiscal ({taxRate}%)</div>
                  <div className="kpi-value amber">{fmtUSD(acc.tax)}</div>
                  <div className="kpi-caption">Apuração sobre lucro consolidado do dia</div>
                </div>
                <div className="kpi-card c4">
                  <div className="kpi-eyebrow">Lucro Líquido Estimado</div>
                  <div className="kpi-value violet">{fmtUSD(acc.net)}</div>
                  <div className="kpi-caption">Após provisão fiscal — base de distribuição</div>
                </div>
              </div>

              {/* Main grid */}
              <div className="dashboard-grid">

                {/* Left column */}
                <div className="gap-stack">

                  {/* Historical Analytics Chart */}
                  <div className="card">
                    <div className="card-header">
                      <span className="card-title">Performance de Lucro & Volume Operacional (7D)</span>
                      <span className="text-emerald fw-700 font-mono" style={{ fontSize: '0.82rem' }}>
                        Lucro Médio: {fmtUSD(SEED_HISTORY.reduce((sum, h) => sum + h.profitUsd, 0) / SEED_HISTORY.length)}
                      </span>
                    </div>
                    <div className="card-body">
                      <div className="chart-container" style={{ position: 'relative', height: '170px' }}>
                        <ChartSVG />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginTop: '10px', fontSize: '0.72rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <span style={{ display: 'inline-block', width: '12px', height: '12px', background: 'var(--brand-primary)', borderRadius: '2px', opacity: 0.7 }} />
                          <span style={{ color: 'var(--text-medium)' }}>Volume (USDT)</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <span style={{ display: 'inline-block', width: '15px', height: '2.5px', background: 'var(--brand-emerald)' }} />
                          <span style={{ color: 'var(--text-medium)' }}>Lucro (USDT)</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Volume chart */}
                  <div className="card">
                    <div className="card-header">
                      <span className="card-title">Distribuição de Volume por Par</span>
                      <span className="text-sky fw-700 font-mono" style={{ fontSize: '0.82rem' }}>
                        Total: {fmtUSD(acc.ttv)}
                      </span>
                    </div>
                    <div className="card-body">
                      <div className="vol-bar-outer">
                        <div className="vol-bar-seg sky"    style={{ width: `${volPct.brl}%` }} />
                        <div className="vol-bar-seg violet" style={{ width: `${volPct.bob}%` }} />
                      </div>
                      <div className="vol-legend">
                        <div className="legend-item">
                          <div className="legend-dot sky" />
                          <span>BRL/USDT — {fmtUSD(acc.brlVol)} ({volPct.brl}%)</span>
                        </div>
                        <div className="legend-item">
                          <div className="legend-dot violet" />
                          <span>USDT/BOB — {fmtUSD(acc.bobVol)} ({volPct.bob}%)</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Recent transactions */}
                  <div className="card">
                    <div className="card-header">
                      <span className="card-title">Transações Recentes</span>
                      <button className="btn btn-ghost" onClick={() => setPage('operations')} style={{ gap: '4px' }}>
                        Ver todas <span style={{ display: 'inline-flex', alignItems: 'center' }}><IconChevronRight /></span>
                      </button>
                    </div>
                    <div className="card-body-flush">
                      {transactions.slice(0, 5).map(tx => (
                        <div key={tx.id} className="tx-feed-item" onClick={() => setSelectedTx(tx)}>
                          <div className="tx-feed-left">
                            <TxIcon status={tx.status} />
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span className="tx-feed-id">{tx.id}</span>
                                <span className="pair-tag">{tx.pair}</span>
                              </div>
                              <div className="tx-feed-name">{tx.clientName}</div>
                              <div className="tx-feed-time">{tx.timestamp}</div>
                            </div>
                          </div>
                          <span className="tx-profit">
                            {tx.status === 'Falhou' ? '—' : fmtUSD(tx.profitUsdt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right column */}
                <div className="gap-stack">

                  {/* Wallets */}
                  <div className="card">
                    <div className="card-header">
                      <span className="card-title">Carteiras Corporativas</span>
                    </div>
                    <div className="card-body">
                      <div className="wallet-list">
                        <div className={`wallet-row${acc.brl < 300000 ? ' crit' : acc.brl < 500000 ? ' warn' : ''}`}>
                          <div className="wallet-meta">
                            <div className="wallet-label">Conta BRL · Pix</div>
                            <div className="wallet-value">{fmtBRL(acc.brl)}</div>
                          </div>
                          <span className="currency-tag brl">BRL</span>
                        </div>
                        <div className={`wallet-row${acc.usdt < 70000 ? ' crit' : ''}`}>
                          <div className="wallet-meta">
                            <div className="wallet-label">Hot Wallet · Tether</div>
                            <div className="wallet-value">{fmtNum(acc.usdt)} USDT</div>
                          </div>
                          <span className="currency-tag usdt">USDT</span>
                        </div>
                        <div className={`wallet-row${acc.bob < 500000 ? ' warn' : ''}`}>
                          <div className="wallet-meta">
                            <div className="wallet-label">Caixa La Paz · Físico</div>
                            <div className="wallet-value">{fmtBOB(acc.bob)}</div>
                          </div>
                          <span className="currency-tag bob">BOB</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Alerts */}
                  {alerts.length > 0 && (
                    <div>
                      {alerts.map((a, i) => (
                        <div key={i} className={`alert ${a.level}`}>
                          <span className="alert-ico">{a.level === 'crit' ? <IconAlertDanger /> : <IconAlertWarning />}</span>
                          <div><strong>{a.level === 'crit' ? 'CRÍTICO' : 'ATENÇÃO'}:</strong> {a.msg}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════ OPERATIONS ═════ */}
          {page === 'operations' && (
            <div className="ops-grid">

              {/* Form panel */}
              <div className="card" style={{ height: 'fit-content' }}>
                <div className="card-header">
                  <span className="card-title">Nova Operação de Câmbio</span>
                  <span className="text-xmuted" style={{ fontSize: '0.72rem' }}>Mesa 01</span>
                </div>
                <div className="card-body">
                  <form onSubmit={submitTx} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>

                    <div className="field form-col-full">
                      <label className="field-label">Nome do Cliente / Empresa</label>
                      <input className="field-input" type="text" placeholder="Ex: Roberto Arcanjo"
                        value={fName} onChange={e => setFName(e.target.value)} required />
                    </div>

                    <div className="field form-col-full">
                      <label className="field-label">CPF / CNPJ / Identificação</label>
                      <input className="field-input" type="text" placeholder="Ex: 123.456.789-00"
                        value={fDoc} onChange={e => setFDoc(e.target.value)} required />
                    </div>

                     {selectedClientFromRegistry && (() => {
                      const name = selectedClientFromRegistry.name || 'Sem Nome';
                      const kyc = selectedClientFromRegistry.kyc || 'Em Análise';
                      const risk = selectedClientFromRegistry.risk || 'Médio';
                      const limit = risk === 'Baixo' ? 500000 : risk === 'Médio' ? 150000 : 0;
                      return (
                        <div className="client-status-badge-container" style={{
                          padding: '10px 14px',
                          borderRadius: 'var(--radius-md)',
                          background: kyc === 'Aprovado' ? 'rgba(16, 185, 129, 0.04)' : kyc === 'Em Análise' ? 'rgba(245, 158, 11, 0.04)' : 'rgba(244, 63, 94, 0.05)',
                          border: `1px solid ${kyc === 'Aprovado' ? 'rgba(16, 185, 129, 0.15)' : kyc === 'Em Análise' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(244, 63, 94, 0.2)'}`,
                          fontSize: '0.75rem',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px'
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span>Contraparte: <strong style={{ color: 'var(--text-high)' }}>{name}</strong></span>
                            <span className={`kyc-tag ${kyc === 'Aprovado' ? 'k-aprovado' : kyc === 'Em Análise' ? 'k-analise' : 'k-bloqueado'}`} style={{ fontSize: '0.65rem' }}>
                              KYC: {kyc}
                            </span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span>Risco: <strong style={{ color: risk === 'Baixo' ? 'var(--brand-emerald)' : risk === 'Médio' ? 'var(--brand-amber)' : 'var(--brand-rose)' }}>{risk}</strong></span>
                            <span>
                              Limite: <strong style={{ color: 'var(--text-high)' }}>R$ {fmtNum(limit)}/dia</strong>
                            </span>
                          </div>
                        </div>
                      );
                    })()}

                    <div className="form-grid">
                      <div className="field">
                        <label className="field-label">Par de Câmbio</label>
                        <select className="field-select" value={fPair}
                          onChange={e => { setFPair(e.target.value as Pair); setFInput(''); setFCli(''); setFCost(''); }}>
                          <option value="BRL/USDT">BRL / USDT</option>
                          <option value="USDT/BOB">USDT / BOB</option>
                        </select>
                      </div>
                      <div className="field">
                        <label className="field-label">Tipo</label>
                        <select className="field-select" value={fType} onChange={e => setFType(e.target.value as any)}>
                          <option value="Compra">Compra (Recebe entrada)</option>
                          <option value="Venda">Venda (Entrega saída)</option>
                        </select>
                      </div>
                    </div>

                    <div className="field form-col-full">
                      <label className="field-label">
                        Volume de Entrada ({fPair.split('/')[0]})
                      </label>
                      <input className="field-input" type="number" step="any"
                        placeholder={fPair === 'BRL/USDT' ? '100000' : '20000'}
                        value={fInput} onChange={e => setFInput(e.target.value)} required />
                    </div>

                    <div className="form-grid">
                      <div className="field">
                        <label className="field-label">Taxa de Custo</label>
                        <input className="field-input" type="number" step="any"
                          placeholder={fPair === 'BRL/USDT' ? '5.200' : '6.900'}
                          value={fCost} onChange={e => setFCost(e.target.value)} required />
                      </div>
                      <div className="field">
                        <label className="field-label">Taxa ao Cliente</label>
                        <input className="field-input" type="number" step="any"
                          placeholder={fPair === 'BRL/USDT' ? '5.250' : '6.950'}
                          value={fCli} onChange={e => setFCli(e.target.value)} required />
                      </div>
                    </div>

                    <div className="field form-col-full">
                      <label className="field-label">Spread Rápido</label>
                      <div className="preset-row">
                        {[0.5, 1.0, 1.5, 2.0].map(p => (
                          <button key={p} type="button" className="spread-chip" onClick={() => applySpread(p)}>
                            +{p.toFixed(1)}%
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="form-grid">
                      <div className="field">
                        <label className="field-label">Status</label>
                        <select className="field-select" value={fStat} onChange={e => setFStat(e.target.value as TxStatus)}>
                          <option value="Concluído">Concluído</option>
                          <option value="Pendente">Pendente</option>
                          <option value="Falhou">Falhou</option>
                        </select>
                      </div>
                      <div className="field">
                        <label className="field-label">Notas Internas</label>
                        <input className="field-input" type="text" placeholder="Observações..."
                          value={fNotes} onChange={e => setFNotes(e.target.value)} />
                      </div>
                    </div>

                    {previewVolIn > 0 && previewCostRate > 0 && previewCliRate > 0 && (
                      <div className="operation-preview-box" style={{
                        background: 'rgba(14, 165, 233, 0.04)',
                        border: '1px solid rgba(14, 165, 233, 0.15)',
                        borderRadius: 'var(--radius-md)',
                        padding: '12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        fontSize: '0.78rem'
                      }}>
                        <div style={{ fontWeight: 700, color: 'var(--brand-primary)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px', fontSize: '0.7rem' }}>
                          Preview da Operação
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--text-medium)' }}>Entrega estimada:</span>
                          <span className="mono fw-700 text-sky">
                            {fmtNum(previewVolOut)} {fPair.split('/')[1]}
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--text-medium)' }}>Spread Efetivo:</span>
                          <span className="mono fw-700 text-amber">
                            {previewSpreadPct > 0 ? `+${previewSpreadPct.toFixed(2)}%` : `${previewSpreadPct.toFixed(2)}%`}
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--text-medium)' }}>Lucro Operacional:</span>
                          <span className="mono fw-700 text-emerald">
                            {fmtUSD(previewProfitUsd)}
                          </span>
                        </div>
                      </div>
                    )}

                    <button type="submit" className="btn btn-primary"
                      disabled={selectedClientFromRegistry?.kyc === 'Bloqueado'}
                      style={{ 
                        width: '100%', 
                        justifyContent: 'center', 
                        padding: '10px', 
                        marginTop: '4px',
                        opacity: selectedClientFromRegistry?.kyc === 'Bloqueado' ? 0.5 : 1,
                        cursor: selectedClientFromRegistry?.kyc === 'Bloqueado' ? 'not-allowed' : 'pointer',
                        gap: '6px'
                      }}>
                      {selectedClientFromRegistry?.kyc === 'Bloqueado' ? (
                        <>
                          <IconClose /> <span>CLIENTE BLOQUEADO</span>
                        </>
                      ) : (
                        <>
                          <IconPlus /> <span>Registrar Operação</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>
              </div>

              {/* Table panel */}
              <div className="card">
                <div className="card-header">
                  <span className="card-title">Planilha de Conciliação</span>
                  <div className="card-actions">
                    <input className="search-input" placeholder="Buscar cliente ou ID..."
                      value={query} onChange={e => setQuery(e.target.value)} />
                    <div className="filter-tabs">
                      {(['Tudo', 'BRL/USDT', 'USDT/BOB'] as const).map(f => (
                        <button key={f} className={`filter-tab${filter === f ? ' active' : ''}`}
                          onClick={() => setFilter(f)}>{f}</button>
                      ))}
                    </div>
                    <button className="btn btn-ghost" onClick={simulateTx} title="Gerar operação aleatória" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><IconLightning /></button>
                    <button className="btn btn-ghost" onClick={() => fileRef.current?.click()} title="Importar CSV" style={{ gap: '6px' }}><IconImport /> Importar CSV</button>
                    <input type="file" ref={fileRef} style={{ display: 'none' }} accept=".csv" onChange={importCSV} />
                    <button className="btn btn-ghost" onClick={exportCSV} title="Exportar CSV" style={{ gap: '6px' }}><IconExport /> Exportar CSV</button>
                  </div>
                </div>
                <div className="table-scroll">
                  {filteredTxs.length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-state-icon" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '8px' }}>
                        <IconClipboard />
                      </div>
                      <div className="empty-state-text">Nenhuma transação encontrada</div>
                    </div>
                  ) : (
                    <table>
                      <thead>
                        <tr>
                          <th>Data / Hora</th>
                          <th>ID</th>
                          <th>Contraparte</th>
                          <th>Par</th>
                          <th className="align-right">Vol. Entrada</th>
                          <th className="align-right">Tx. Custo</th>
                          <th className="align-right">Tx. Cliente</th>
                          <th className="align-right">Vol. Saída</th>
                          <th className="align-right">Lucro USD</th>
                          <th className="align-center">Status</th>
                          <th className="align-center">—</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredTxs.map(tx => (
                          <tr key={tx.id} onClick={() => setSelectedTx(tx)}>
                            <td style={{ color: 'var(--text-low)', fontSize: '0.75rem', whiteSpace: 'nowrap' }}>{tx.timestamp}</td>
                            <td>
                              <span className="mono fw-700" style={{ fontSize: '0.78rem' }}>{tx.id}</span>
                            </td>
                            <td>
                              <div style={{ fontWeight: 600, fontSize: '0.83rem' }}>{tx.clientName}</div>
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-low)' }}>{tx.clientDoc}</div>
                            </td>
                            <td><span className="pair-tag">{tx.pair}</span></td>
                            <td className="align-right mono" style={{ fontSize: '0.8rem' }}>
                              {fmtNum(tx.inputVal)} <span style={{ color: 'var(--text-low)' }}>{tx.pair.split('/')[0]}</span>
                            </td>
                            <td className="align-right mono" style={{ fontSize: '0.8rem', color: 'var(--text-medium)' }}>{fmtNum(tx.costRate)}</td>
                            <td className="align-right mono" style={{ fontSize: '0.8rem', color: 'var(--text-medium)' }}>{fmtNum(tx.clientRate)}</td>
                            <td className="align-right mono text-sky" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                              {fmtNum(tx.outputVal)} <span style={{ color: 'var(--text-low)' }}>{tx.pair.split('/')[1]}</span>
                            </td>
                            <td className="align-right mono text-emerald fw-700" style={{ fontSize: '0.82rem' }}>
                              {tx.status === 'Falhou' ? <span style={{ color: 'var(--text-xlow)' }}>—</span> : fmtUSD(tx.profitUsdt)}
                            </td>
                            <td className="align-center" onClick={e => e.stopPropagation()}>
                              <select
                                className={`status-select s-${tx.status.toLowerCase()}`}
                                value={tx.status}
                                onChange={e => setTxs(p => p.map(t => t.id === tx.id ? { ...t, status: e.target.value as TxStatus } : t))}
                              >
                                <option value="Concluído">Concluído</option>
                                <option value="Pendente">Pendente</option>
                                <option value="Falhou">Falhou</option>
                              </select>
                            </td>
                            <td className="align-center" onClick={e => e.stopPropagation()}>
                              <button className="icon-btn"
                                onClick={() => { if (confirm('Excluir transação?')) setTxs(p => p.filter(t => t.id !== tx.id)); }}
                                title="Excluir"
                                aria-label="Excluir transação">
                                <IconTrash />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════ TREASURY ═══════ */}
          {page === 'treasury' && (
            <div className="gap-stack-lg">
              {alerts.length > 0 && (
                <div>{alerts.map((a, i) => (
                  <div key={i} className={`alert ${a.level}`}>
                    <span className="alert-ico">{a.level === 'crit' ? <IconAlertDanger /> : <IconAlertWarning />}</span>
                    <div><strong>{a.level === 'crit' ? 'ALERTA CRÍTICO' : 'ATENÇÃO'}:</strong> {a.msg}</div>
                  </div>
                ))}</div>
              )}

              {/* Wallet KPIs */}
              <div className="kpi-grid">
                <div className={`kpi-card c1${acc.brl < 300000 ? ' crit' : acc.brl < 500000 ? ' warn' : ''}`}>
                  <div className="kpi-eyebrow">Conta Corrente BRL · Pix / Bancos</div>
                  <div className="kpi-value sky" style={{ fontSize: '1.6rem' }}>{fmtBRL(acc.brl)}</div>
                  <div className="kpi-caption">Saldo líquido por partida dobrada</div>
                </div>
                <div className="kpi-card c2">
                  <div className="kpi-eyebrow">Hot Wallet USDT · Tether On-Chain</div>
                  <div className="kpi-value emerald" style={{ fontSize: '1.6rem' }}>{fmtNum(acc.usdt)} USDT</div>
                  <div className="kpi-caption">Stablecoin em custódia própria</div>
                </div>
                <div className="kpi-card c4">
                  <div className="kpi-eyebrow">Caixa Físico BOB · La Paz</div>
                  <div className="kpi-value violet" style={{ fontSize: '1.6rem' }}>{fmtBOB(acc.bob)}</div>
                  <div className="kpi-caption">Boliviano em operação presencial</div>
                </div>
              </div>

              {/* Detail breakdown */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-5)' }}>
                {[
                  {
                    title: 'Detalhamento — BRL / USDT',
                    rows: [
                      { k: 'Volume BRL transacionado',   v: fmtBRL(acc.brlVol * 5.20) },
                      { k: 'Equivalente USD',            v: fmtUSD(acc.brlVol) },
                      { k: 'Resultado do par (BRL)',     v: fmtBRL(acc.brlPnl) },
                      { k: 'Resultado do par (USD)',     v: fmtUSD(acc.ttv > 0 ? acc.gross * acc.brlVol / acc.ttv : 0) },
                    ]
                  },
                  {
                    title: 'Detalhamento — USDT / BOB',
                    rows: [
                      { k: 'Volume USDT transacionado',  v: `${fmtNum(acc.bobVol)} USDT` },
                      { k: 'Equivalente BOB',            v: fmtBOB(acc.bobVol * 6.90) },
                      { k: 'Resultado do par (BOB)',     v: fmtBOB(acc.bobPnl) },
                      { k: 'Resultado do par (USD)',     v: fmtUSD(acc.ttv > 0 ? acc.gross * acc.bobVol / acc.ttv : 0) },
                    ]
                  }
                ].map(panel => (
                  <div className="card" key={panel.title}>
                    <div className="card-header"><span className="card-title">{panel.title}</span></div>
                    <div className="card-body">
                      {panel.rows.map(r => (
                        <div key={r.k} className="data-row">
                          <span className="data-key">{r.k}</span>
                          <span className="data-val">{r.v}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Fiscal summary */}
              <div className="card">
                <div className="card-header">
                  <span className="card-title">Demonstrativo Fiscal — Apuração do Dia</span>
                </div>
                <div className="card-body">
                  <div className={`fiscal-row`}>
                    <span className="fiscal-key">Receita Bruta de Spreads</span>
                    <span className="fiscal-val text-emerald">{fmtUSD(acc.gross)}</span>
                  </div>
                  <div className="fiscal-row">
                    <span className="fiscal-key">( – ) Provisão Fiscal {taxRate}%</span>
                    <span className="fiscal-val text-rose">– {fmtUSD(acc.tax)}</span>
                  </div>
                  <div className="fiscal-row total">
                    <span className="fiscal-key">Lucro Líquido Estimado</span>
                    <span className="fiscal-val text-sky">{fmtUSD(acc.net)}</span>
                  </div>
                  <div className="fiscal-row">
                    <span className="fiscal-key">Margem Média de Spread</span>
                    <span className="fiscal-val text-amber">{acc.ttv > 0 ? fmtPct(acc.gross / acc.ttv * 100) : '—'}</span>
                  </div>
                  <div className="fiscal-row">
                    <span className="fiscal-key">Operações Concluídas</span>
                    <span className="fiscal-val">{acc.count} operações</span>
                  </div>
                </div>
              </div>

              {/* Simulador de Rebalanceamento e Logs de Auditoria */}
              <div style={{ display: 'grid', gridTemplateColumns: '350px 1fr', gap: 'var(--space-5)' }}>
                {/* Form card */}
                <div className="card" style={{ height: 'fit-content' }}>
                  <div className="card-header">
                    <span className="card-title">Simulador de Rebalanceamento</span>
                  </div>
                  <div className="card-body">
                    <form onSubmit={handleRebalance} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div className="field">
                        <label className="field-label">Carteira de Origem</label>
                        <select className="field-select" value={rebFrom} onChange={e => setRebFrom(e.target.value as any)}>
                          <option value="BRL">BRL · Pix / Bancos</option>
                          <option value="USDT">USDT · Hot Wallet</option>
                          <option value="BOB">BOB · Caixa La Paz</option>
                        </select>
                      </div>

                      <div className="field">
                        <label className="field-label">Carteira de Destino</label>
                        <select className="field-select" value={rebTo} onChange={e => setRebTo(e.target.value as any)}>
                          <option value="BRL">BRL · Pix / Bancos</option>
                          <option value="USDT">USDT · Hot Wallet</option>
                          <option value="BOB">BOB · Caixa La Paz</option>
                        </select>
                      </div>

                      <div className="field">
                        <label className="field-label">Valor de Envio ({rebFrom})</label>
                        <input className="field-input" type="number" step="any" placeholder="Ex: 50000"
                          value={rebAmount} onChange={e => setRebAmount(e.target.value)} required />
                      </div>

                      <div className="field">
                        <label className="field-label">Taxa de Execução (de {rebFrom} para {rebTo})</label>
                        <input className="field-input" type="number" step="any" placeholder="Ex: 5.20"
                          value={rebRate} onChange={e => setRebRate(e.target.value)} required />
                        <span className="field-hint">
                          Quantidade recebida na carteira de destino por 1 unidade da carteira de origem.
                        </span>
                      </div>

                      <div className="field">
                        <label className="field-label">Notas / Justificativa</label>
                        <input className="field-input" type="text" placeholder="Ex: Reposição de caixa físico"
                          value={rebNotes} onChange={e => setRebNotes(e.target.value)} />
                      </div>

                      <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '4px' }}>
                        ⚡ Executar Rebalanceamento
                      </button>
                    </form>
                  </div>
                </div>

                {/* Audit logs card */}
                <div className="card">
                  <div className="card-header">
                    <span className="card-title">Histórico de Auditoria — Rebalanceamentos</span>
                  </div>
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Timestamp</th>
                          <th>ID</th>
                          <th>Origem</th>
                          <th>Destino</th>
                          <th className="align-right">Valor Enviado</th>
                          <th className="align-right">Taxa</th>
                          <th className="align-right">Valor Recebido</th>
                          <th>Notas</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rebalances.map(r => (
                          <tr key={r.id}>
                            <td style={{ color: 'var(--text-low)', fontSize: '0.75rem', whiteSpace: 'nowrap' }}>{r.timestamp}</td>
                            <td><span className="mono fw-700" style={{ fontSize: '0.78rem' }}>{r.id}</span></td>
                            <td><span className={`currency-tag ${r.fromWallet.toLowerCase()}`}>{r.fromWallet}</span></td>
                            <td><span className={`currency-tag ${r.toWallet.toLowerCase()}`}>{r.toWallet}</span></td>
                            <td className="align-right mono" style={{ fontSize: '0.8rem' }}>
                              {r.fromWallet === 'BRL' ? fmtBRL(r.amountFrom) : r.fromWallet === 'USDT' ? `${fmtNum(r.amountFrom)} USDT` : fmtBOB(r.amountFrom)}
                            </td>
                            <td className="align-right mono" style={{ fontSize: '0.8rem', color: 'var(--text-medium)' }}>{fmtNum(r.rate)}</td>
                            <td className="align-right mono text-emerald fw-700" style={{ fontSize: '0.8rem' }}>
                              {r.toWallet === 'BRL' ? fmtBRL(r.amountTo) : r.toWallet === 'USDT' ? `${fmtNum(r.amountTo)} USDT` : fmtBOB(r.amountTo)}
                            </td>
                            <td style={{ fontSize: '0.75rem', color: 'var(--text-medium)' }}>{r.notes}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* ══════════════════════════════════════════════ COMPLIANCE ══════ */}
          {page === 'compliance' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 'var(--space-5)' }}>

              <div className="card">
                <div className="card-header">
                  <span className="card-title">Cadastro de Contrapartes</span>
                  <div className="card-actions">
                    {(['Aprovado', 'Em Análise', 'Bloqueado'] as KycStatus[]).map(k => {
                      const cls = k === 'Aprovado' ? 'k-aprovado' : k === 'Em Análise' ? 'k-analise' : 'k-bloqueado';
                      return (
                        <span key={k} className={`kyc-tag ${cls}`}>
                          {k}: {clients.filter(c => c && (c.kyc || 'Em Análise') === k).length}
                        </span>
                      );
                    })}
                  </div>
                </div>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Contraparte</th>
                        <th>Documento</th>
                        <th>País</th>
                        <th className="align-center">Risco</th>
                        <th className="align-center">Status KYC</th>
                        <th className="align-right">Transações</th>
                        <th className="align-right">Volume Total</th>
                        <th>Desde</th>
                      </tr>
                    </thead>
                    <tbody>
                      {clients.filter(Boolean).map(c => {
                        const id = c.id || 'CLI-000';
                        const name = c.name || 'Sem Nome';
                        const doc = c.doc || '—';
                        const country = c.country || 'Desconhecido';
                        const flag = c.flag || '🌐';
                        const risk = c.risk || 'Médio';
                        const kyc = c.kyc || 'Em Análise';
                        const txCount = c.txCount || 0;
                        const totalVolume = c.totalVolume || 0;
                        const since = c.since || '—';
                        return (
                          <tr key={id}>
                            <td>
                              <div className="profile-row">
                                <div className="client-avatar">{initials(name)}</div>
                                <div>
                                  <div style={{ fontWeight: 600, fontSize: '0.83rem' }}>{name}</div>
                                  <div style={{ fontSize: '0.7rem', color: 'var(--text-low)' }}>{id}</div>
                                </div>
                              </div>
                            </td>
                            <td className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-medium)' }}>{doc}</td>
                            <td>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.82rem' }}>
                                {flag} {country}
                              </span>
                            </td>
                            <td className="align-center">
                              <select 
                                className={`risk-select r-${risk.toLowerCase()}`}
                                value={risk}
                                onChange={e => {
                                  const newRisk = e.target.value as RiskLevel;
                                  setClients(prev => prev.map(item => item.id === id ? { ...item, risk: newRisk } : item));
                                }}
                                style={{
                                  background: 'rgba(255,255,255,0.03)',
                                  border: '1px solid var(--border-default)',
                                  color: risk === 'Baixo' ? 'var(--brand-emerald)' : risk === 'Médio' ? 'var(--brand-amber)' : 'var(--brand-rose)',
                                  borderRadius: 'var(--radius-sm)',
                                  padding: '4px 8px',
                                  fontSize: '0.75rem',
                                  fontWeight: 'bold',
                                  outline: 'none',
                                  cursor: 'pointer'
                                }}
                              >
                                <option value="Baixo" style={{ color: 'var(--brand-emerald)', background: 'var(--bg-elevated)' }}>Baixo</option>
                                <option value="Médio" style={{ color: 'var(--brand-amber)', background: 'var(--bg-elevated)' }}>Médio</option>
                                <option value="Alto" style={{ color: 'var(--brand-rose)', background: 'var(--bg-elevated)' }}>Alto</option>
                              </select>
                            </td>
                            <td className="align-center">
                              <select 
                                className={`status-select s-${kyc.toLowerCase()}`}
                                value={kyc}
                                onChange={e => {
                                  const newKyc = e.target.value as KycStatus;
                                  setClients(prev => prev.map(item => item.id === id ? { ...item, kyc: newKyc } : item));
                                }}
                                style={{
                                  background: 'rgba(255,255,255,0.03)',
                                  border: '1px solid var(--border-default)',
                                  color: kyc === 'Aprovado' ? 'var(--brand-emerald)' : kyc === 'Em Análise' ? 'var(--brand-amber)' : 'var(--brand-rose)',
                                  borderRadius: 'var(--radius-sm)',
                                  padding: '4px 8px',
                                  fontSize: '0.75rem',
                                  fontWeight: 'bold',
                                  outline: 'none',
                                  cursor: 'pointer'
                                }}
                              >
                                <option value="Aprovado" style={{ color: 'var(--brand-emerald)', background: 'var(--bg-elevated)' }}>Aprovado</option>
                                <option value="Em Análise" style={{ color: 'var(--brand-amber)', background: 'var(--bg-elevated)' }}>Em Análise</option>
                                <option value="Bloqueado" style={{ color: 'var(--brand-rose)', background: 'var(--bg-elevated)' }}>Bloqueado</option>
                              </select>
                            </td>
                            <td className="align-right mono fw-700" style={{ fontSize: '0.82rem' }}>{txCount}</td>
                            <td className="align-right mono text-emerald fw-700" style={{ fontSize: '0.82rem' }}>
                              {totalVolume > 0 ? fmtBRL(totalVolume) : '—'}
                            </td>
                            <td style={{ fontSize: '0.78rem', color: 'var(--text-low)' }}>{since}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* New client form */}
              <div className="card" style={{ height: 'fit-content' }}>
                <div className="card-header"><span className="card-title">Novo Cadastro</span></div>
                <div className="card-body">
                  <form onSubmit={addClient} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div className="field">
                      <label className="field-label">Nome / Razão Social</label>
                      <input className="field-input" type="text" placeholder="Ex: João da Silva"
                        value={ncName} onChange={e => setNcName(e.target.value)} required />
                    </div>
                    <div className="field">
                      <label className="field-label">Documento</label>
                      <input className="field-input" type="text" placeholder="CPF / CNPJ / ID"
                        value={ncDoc} onChange={e => setNcDoc(e.target.value)} required />
                    </div>
                    <div className="field">
                      <label className="field-label">País</label>
                      <select className="field-select" value={ncCountry} onChange={e => {
                        setNcCountry(e.target.value);
                        setNcFlag(e.target.value === 'Brasil' ? '🇧🇷' : e.target.value === 'Bolívia' ? '🇧🇴' : '🌐');
                      }}>
                        <option>Brasil</option>
                        <option>Bolívia</option>
                        <option>Argentina</option>
                        <option>Outro</option>
                      </select>
                    </div>
                    <div className="field">
                      <label className="field-label">Status KYC inicial</label>
                      <select className="field-select" disabled>
                        <option>Em Análise</option>
                      </select>
                      <span className="field-hint">Todo novo cliente começa em análise.</span>
                    </div>
                    <button type="submit" className="btn btn-primary"
                      style={{ width: '100%', justifyContent: 'center', marginTop: '4px', gap: '6px' }}>
                      <IconPlus /> Cadastrar Contraparte
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════ SETTINGS ═══════ */}
          {page === 'settings' && (
            <div className="gap-stack-lg" style={{ maxWidth: '580px' }}>
              <div className="card">
                <div className="card-header"><span className="card-title">Parâmetros Fiscais</span></div>
                <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div className="field">
                    <label className="field-label">Alíquota de Imposto Diário (%)</label>
                    <input className="field-input" type="number" min="0" max="100" step="0.5"
                      value={taxRate} onChange={e => setTaxRate(parseFloat(e.target.value) || 0)} />
                    <span className="field-hint">
                      Aplicado sobre o lucro bruto consolidado ao final do dia. Alterações refletem imediatamente em todos os módulos.
                    </span>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-header"><span className="card-title">Informações da Entidade</span></div>
                <div className="card-body">
                  {[
                    { k: 'Razão Social',    v: 'EMPRESA TECNOLÓGICA FINANCIERA CROSSPAY GLOBAL SRL' },
                    { k: 'Objeto Social',   v: 'Intermediação tecnológica, câmbio digital, blockchain e stablecoins' },
                    { k: 'Pares Operacionais', v: 'BRL / USDT · USDT / BOB' },
                    { k: 'Jurisdição',      v: 'Bolívia — Estado Plurinacional' },
                    { k: 'Versão do Sistema', v: '3.0.0-enterprise' },
                  ].map(r => (
                    <div key={r.k} className="data-row">
                      <span className="data-key">{r.k}</span>
                      <span className="data-val" style={{ fontFamily: 'var(--font-sans)', fontSize: '0.8rem', textAlign: 'right' }}>{r.v}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card">
                <div className="card-header"><span className="card-title">Gerenciamento de Dados</span></div>
                <div className="card-body" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button className="btn btn-ghost" onClick={exportCSV} style={{ gap: '6px' }}><IconExport /> Exportar transações (CSV)</button>
                  <button className="btn btn-danger" onClick={() => {
                    if (confirm('Resetar transações para os dados de demonstração?')) setTxs(SEED_TXS);
                  }} style={{ gap: '6px' }}><IconRefresh /> Restaurar dados demo</button>
                </div>
              </div>
            </div>
          )}

        </div>{/* end .page-content */}
      </div>{/* end .main-content */}

      {/* ══════════════════════════════════════════════════ RECEIPT MODAL ══ */}
      {selectedTx && (
        <div className="modal-overlay" onClick={() => setSelectedTx(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <button className="modal-x" onClick={() => setSelectedTx(null)} aria-label="Fechar"><IconClose /></button>

            <div className="receipt-header">
              <img src="/logo.jpg" alt="Crosspay" className="receipt-logo" />
              <div className="receipt-company-name">Crosspay Global SRL</div>
              <div className="receipt-doc-title">Comprovante de Operação</div>
              <div className="receipt-id">{selectedTx.id}</div>
            </div>

            <hr className="receipt-sep" />

            {[
              { k: 'Data e Hora',     v: selectedTx.timestamp },
              { k: 'Par de Câmbio',   v: selectedTx.pair },
              { k: 'Tipo',            v: selectedTx.type },
            ].map(r => (
              <div key={r.k} className="data-row">
                <span className="data-key">{r.k}</span>
                <span className="data-val">{r.v}</span>
              </div>
            ))}

            <hr className="receipt-sep" />

            {[
              { k: 'Contraparte',   v: selectedTx.clientName },
              { k: 'Documento',     v: selectedTx.clientDoc  },
            ].map(r => (
              <div key={r.k} className="data-row">
                <span className="data-key">{r.k}</span>
                <span className="data-val">{r.v}</span>
              </div>
            ))}

            <hr className="receipt-sep" />

            <div className="data-row">
              <span className="data-key">Entregue pelo cliente</span>
              <span className="data-val text-sky">{fmtNum(selectedTx.inputVal)} {selectedTx.pair.split('/')[0]}</span>
            </div>
            <div className="data-row">
              <span className="data-key">Taxa acordada</span>
              <span className="data-val font-mono">{selectedTx.clientRate}</span>
            </div>
            <div className="data-row">
              <span className="data-key">Taxa de custo (mesa)</span>
              <span className="data-val font-mono text-xmuted">{selectedTx.costRate}</span>
            </div>
            <div className="data-row">
              <span className="data-key">Liquidado ao cliente</span>
              <span className="data-val text-emerald fw-700">{fmtNum(selectedTx.outputVal)} {selectedTx.pair.split('/')[1]}</span>
            </div>
            {selectedTx.status !== 'Falhou' && (
              <div className="data-row">
                <span className="data-key">Margem da mesa</span>
                <span className="data-val text-sky fw-700">{fmtUSD(selectedTx.profitUsdt)}</span>
              </div>
            )}
            {selectedTx.notes && (
              <div className="data-row">
                <span className="data-key">Observações</span>
                <span className="data-val text-xmuted" style={{ fontSize: '0.78rem', fontFamily: 'var(--font-sans)' }}>{selectedTx.notes}</span>
              </div>
            )}

            <div className={`receipt-status-stamp s-${selectedTx.status.toLowerCase()}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
              <span style={{ display: 'inline-flex' }}><TxIcon status={selectedTx.status} /></span>
              <span>
                {selectedTx.status === 'Concluído' ? 'Operação Liquidada' : selectedTx.status === 'Pendente' ? 'Aguardando Liquidação' : 'Operação Cancelada'}
              </span>
            </div>

            <div style={{ marginTop: '16px' }}>
              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '10px', gap: '6px' }}
                onClick={() => window.print()}>
                <IconPrint /> Imprimir Comprovante
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
