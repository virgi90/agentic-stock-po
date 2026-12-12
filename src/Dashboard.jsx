import { useState, useEffect, useCallback } from 'react';
import './Dashboard.css';
import SpendingPanel from './SpendingPanel';
import banner from './assets/banner-kopi.jpg';
import sideBeans from './assets/sidebar-biji.jpg';
import bijiKopi from './assets/biji-kopi.jpg';
import bubukKopi from './assets/bubuk-kopi.jpg';
import matcha from './assets/matcha.jpg';
import sirup from './assets/sirup.jpg';
import cup from './assets/cup.jpg';
import kemasan from './assets/kemasan.jpg';
import alatSeduh from './assets/alat-seduh.jpg';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

const QUICK_PROMPTS = [
  {
    label: 'Cek stok yang menipis',
    text: 'Cek semua bahan baku yang stoknya di bawah minimum dan buatkan draft PO yang relevan',
  },
  {
    label: 'Mana yang paling mendesak?',
    text: 'Analisis stok kritis dan prioritaskan pengadaan bahan baku paling mendesak',
  },
  {
    label: 'Rangkum kondisi hari ini',
    text: 'Ringkas kondisi stok saat ini dan status seluruh Purchase Order',
  },
];

const STATUS_LABEL = {
  PENDING_APPROVAL: 'Menunggu keputusan',
  APPROVED: 'Disetujui',
  REJECTED: 'Ditolak',
};

const CATEGORIES = [
  { label: 'Biji Kopi', img: bijiKopi, match: /biji/i },
  { label: 'Bubuk Kopi', img: bubukKopi, match: /bubuk/i },
  { label: 'Matcha', img: matcha, match: /matcha/i },
  { label: 'Sirup', img: sirup, match: /sirup|syrup/i },
  { label: 'Cup & Lid', img: cup, match: /cup|lid|gelas/i },
  { label: 'Kemasan', img: kemasan, match: /kemasan|kantong|paper bag|pouch/i },
  { label: 'Alat Seduh', img: alatSeduh, match: /alat|grinder|filter|dripper/i },
];

const MENU = [
  { key: 'dashboard', label: 'Dashboard', icon: 'home' },
  { key: 'stok', label: 'Data Stok', icon: 'box' },
  { key: 'pesanan', label: 'Pesanan Supplier', icon: 'truck' },
  { key: 'laporan', label: 'Laporan', icon: 'chart' },
  { key: 'catatan', label: 'Catatan Agent', icon: 'clock' },
];

const ICONS = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  box: 'M12 3l8 4v10l-8 4-8-4V7zM4 7l8 4 8-4M12 11v10',
  truck: 'M2 6h11v10H2zM13 10h5l3 3v3h-8M6 19a1.5 1.5 0 100-.1M17 19a1.5 1.5 0 100-.1',
  chart: 'M4 4v16h16M7 15l4-5 3 3 5-6',
  clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2',
  alert: 'M12 4l9 16H3zM12 10v4M12 17v.1',
  coins: 'M4 6c0-4 16-4 16 0s-16 4-16 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0',
  bell: 'M6 16V10a6 6 0 0112 0v6l2 2H4zM10 21h4',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5',
  out: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
};

function Icon({ name, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

const imageFor = (name = '') => CATEGORIES.find((c) => c.match.test(name))?.img || kemasan;

const item = (id, name, current_stock, min_stock, unit, unit_price, supplier_name) =>
  ({ id, name, current_stock, min_stock, unit, unit_price, supplier_name });

const SAMPLE = {
  ingredients: [
    item(1, 'Biji kopi arabika', 12, 5, 'kg', 180000, 'Roastery Nusantara'),
    item(2, 'Matcha powder', 8, 10, 'pcs', 95000, 'Teh Hijau Jaya'),
    item(3, 'Susu UHT', 3, 10, 'L', 17000, 'Toko Susu Segar'),
    item(4, 'Sirup vanila', 6, 4, 'botol', 85000, 'Sirup Manis'),
    item(5, 'Cup 12 oz', 140, 200, 'pcs', 700, 'Kemasan Kita'),
    item(6, 'Kopi bubuk premium', 9, 4, 'kg', 150000, 'Roastery Nusantara'),
  ],
  orders: [
    { id: 1, po_number: 'PO-0012', ingredient_name: 'Susu UHT', supplier_name: 'Toko Susu Segar', quantity: 20, total_price: 340000, status: 'PENDING_APPROVAL', reason: 'Stok 3 L, di bawah minimum 10 L.' },
    { id: 2, po_number: 'PO-0011', ingredient_name: 'Biji kopi arabika', supplier_name: 'Roastery Nusantara', quantity: 5, total_price: 900000, status: 'APPROVED', reason: 'Restock rutin.', created_at: new Date().toISOString() },
  ],
  logs: [
    { id: 1, run_id: 'contoh', step: 'Cek stok', tool_name: 'check_stock', detail: '3 bahan di bawah batas minimum' },
    { id: 2, run_id: 'contoh', step: 'Buat draft', tool_name: 'create_po', detail: 'Draft PO-0012 untuk Susu UHT' },
  ],
};

function CoffeeBean({ size = 28, rotate = 0, tone = 'dark', className = '', style }) {
  return (
    <svg
      className={`bean bean-${tone} ${className}`}
      width={size}
      height={size * 1.4}
      viewBox="0 0 40 56"
      style={{ transform: `rotate(${rotate}deg)`, ...style }}
      aria-hidden="true"
    >
      <ellipse cx="20" cy="28" rx="17" ry="25" className="bean-body" />
      <path d="M20 5 C 9 19, 31 37, 20 51" className="bean-crease" />
    </svg>
  );
}

function MilkBottle({ size = 46, className = '' }) {
  return (
    <svg
      className={`milk-bottle ${className}`}
      width={size}
      height={size * 1.85}
      viewBox="0 0 48 88"
      aria-hidden="true"
    >
      <rect x="15" y="2" width="18" height="9" rx="3" className="mb-cap" />
      <path d="M17 11 H31 V19 C31 23 41 26 41 38 V76 C41 82 37 86 31 86 H17 C11 86 7 82 7 76 V38 C7 26 17 23 17 19 Z" className="mb-glass" />
      <path d="M8 40 H40 V76 C40 81.5 36.5 85 31 85 H17 C11.5 85 8 81.5 8 76 Z" className="mb-milk" />
      <rect x="13" y="50" width="22" height="18" rx="3" className="mb-label" />
      <ellipse cx="24" cy="59" rx="3.6" ry="5.2" className="mb-label-bean" />
    </svg>
  );
}

/* ---------- Dashboard ---------- */

export default function Dashboard({ user, token, onLogout }) {
  const [realIngredients, setIngredients] = useState([]);
  const [realPurchaseOrders, setPurchaseOrders] = useState([]);
  const [realAgentLogs, setAgentLogs] = useState([]);
  const [prompt, setPrompt] = useState('');
  const [agentOutput, setAgentOutput] = useState(null);
  const [agentError, setAgentError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busyPoId, setBusyPoId] = useState(null);
  const [lastSynced, setLastSynced] = useState(null);
  const [apiError, setApiError] = useState('');
  const [poError, setPoError] = useState('');
  const [view, setView] = useState('dashboard');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(null);

  // Data contoh hanya dipakai kalau backend tidak bisa dihubungi.
  const isSample = Boolean(apiError) && !lastSynced;
  const ingredients = isSample ? SAMPLE.ingredients : realIngredients;
  const purchaseOrders = isSample ? SAMPLE.orders : realPurchaseOrders;
  const agentLogs = isSample ? SAMPLE.logs : realAgentLogs;

  const formatRupiah = (num) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(num) || 0);

  const fetchAllData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [resIng, resPo, resLogs] = await Promise.all([
        fetch(`${API_BASE}/ingredients`, { headers }),
        fetch(`${API_BASE}/purchase-orders`, { headers }),
        fetch(`${API_BASE}/agent-logs`, { headers }),
      ]);

      if (!resIng.ok || !resPo.ok || !resLogs.ok) {
        throw new Error('Respons server tidak valid. Pastikan backend Go berjalan di port 8080.');
      }

      const [ingData, poData, logsData] = await Promise.all([
        resIng.json(),
        resPo.json(),
        resLogs.json(),
      ]);

      setIngredients(Array.isArray(ingData) ? ingData : []);
      setPurchaseOrders(Array.isArray(poData) ? poData : []);
      setAgentLogs(Array.isArray(logsData) ? logsData : []);
      setApiError('');
      setLastSynced(
        new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      );
    } catch (error) {
      setApiError(error.message || 'Gagal terhubung ke backend.');
    } finally {
      if (isManual) setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    fetchAllData(false);
  }, [fetchAllData]);

  const handleRunAgent = async (e) => {
    e.preventDefault();
    setLoading(true);
    setAgentError(false);
    setAgentOutput(null);

    try {
      const res = await fetch(`${API_BASE}/agent/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ prompt: prompt.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Agent gagal dijalankan.');
      setAgentOutput(data);
      await fetchAllData(false);
    } catch (err) {
      setAgentError(true);
      setAgentOutput({ error: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handlePOAction = async (id, action) => {
    const current = purchaseOrders.find((po) => po.id === id);
    const quantity = action === 'approve'
      ? window.prompt('Ubah jumlah pesanan (kosongkan untuk memakai jumlah draft):')
      : null;
    const reason = action === 'reject'
      ? window.prompt('Alasan penolakan:')
      : '';
    if (action === 'approve' && quantity === null) return;
    if (action === 'approve' && quantity.trim() !== '' && Number(quantity) <= 0) {
      setPoError('Jumlah pesanan harus lebih dari nol.');
      return;
    }
    if (action === 'reject' && (!reason || reason.trim() === '')) {
      setPoError('Alasan penolakan wajib diisi.');
      return;
    }
    setBusyPoId(id);
    setPoError('');
    try {
      const res = await fetch(`${API_BASE}/purchase-orders/${id}/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          quantity: action === 'approve'
            ? (quantity.trim() ? Number(quantity) : Number(current?.quantity))
            : undefined,
          reason: action === 'reject' ? reason.trim() : undefined,
        }),
      });
      if (!res.ok) {
        throw new Error(action === 'approve' ? 'PO gagal disetujui.' : 'PO gagal ditolak.');
      }
      await fetchAllData(false);
    } catch (err) {
      setPoError(err.message);
    } finally {
      setBusyPoId(null);
    }
  };

  const isLowItem = (i) => Number(i.current_stock) <= Number(i.min_stock);
  const ratio = (i) => Number(i.current_stock) / (Number(i.min_stock) || 1);

  const lowStockCount = ingredients.filter(isLowItem).length;
  const safePercent = ingredients.length
    ? Math.round(((ingredients.length - lowStockCount) / ingredients.length) * 100)
    : 0;
  const urgent = [...ingredients].sort((a, b) => ratio(a) - ratio(b)).slice(0, 5);
  const topLow = urgent.find(isLowItem);

  const pendingPoList = purchaseOrders.filter((po) => po.status === 'PENDING_APPROVAL');
  const pendingTotalValue = pendingPoList.reduce((sum, po) => sum + (Number(po.total_price) || 0), 0);
  const approvedTotal = purchaseOrders
    .filter((po) => {
      const raw = po.approved_at || po.updated_at || po.created_at;
      if (po.status !== 'APPROVED') return false;
      return !raw || new Date(raw).toISOString().slice(0, 7) === new Date().toISOString().slice(0, 7);
    })
    .reduce((sum, po) => sum + (Number(po.total_price) || 0), 0);

  const visibleLogs = agentLogs.slice(0, 15);

  const activeCategory = CATEGORIES.find((c) => c.label === category);
  const shownIngredients = ingredients.filter(
    (i) =>
      i.name.toLowerCase().includes(search.trim().toLowerCase()) &&
      (!activeCategory || activeCategory.match.test(i.name))
  );

  const go = (key) => {
    setView(key);
    setCategory(null);
    setSearch('');
    window.scrollTo(0, 0);
  };

  const draftForTopLow = () => {
    setPrompt(`Buatkan draft PO untuk ${topLow.name}, stoknya tersisa ${topLow.current_stock} ${topLow.unit}`);
    document.getElementById('agent-input')?.focus();
  };

  const stats = [
    { icon: 'box', label: 'Total Bahan', value: ingredients.length, note: 'jenis di katalog' },
    { icon: 'alert', label: 'Stok Menipis', value: lowStockCount, note: lowStockCount ? 'segera dipesan' : 'semua aman', tone: lowStockCount ? 'bad' : 'good' },
    { icon: 'coins', label: 'Pengeluaran (Bulan Ini)', value: formatRupiah(approvedTotal), note: `${pendingPoList.length} menunggu: ${formatRupiah(pendingTotalValue)}` },
    { icon: 'chart', label: 'Stok Aman', value: `${safePercent}%`, bar: safePercent },
  ];

  return (
    <div className="db">
      <aside className="db-side">
        <div className="db-logo">
          <CoffeeBean size={24} rotate={22} tone="light" />
          <span>Agentic<br />Stock</span>
        </div>
        <nav aria-label="Menu dashboard">
          {MENU.map((m) => (
            <button key={m.key} type="button" className={view === m.key ? 'is-active' : ''} onClick={() => go(m.key)}>
              <Icon name={m.icon} />
              <span>{m.label}</span>
            </button>
          ))}
          <button type="button" onClick={onLogout}>
            <Icon name="out" />
            <span>Keluar</span>
          </button>
        </nav>
        <div className="db-side-art">
          <img src={sideBeans} alt="" />
          <p>Better Stock,<br />Better Coffee</p>
        </div>
      </aside>

      <div className="db-main">
        <header className="db-top">
          <label className="db-search">
            <Icon name="search" size={18} />
            <input
              type="search"
              placeholder="Cari bahan..."
              aria-label="Cari bahan"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCategory(null);
                if (e.target.value) setView('stok');
              }}
            />
          </label>
          <span className={`status ${apiError ? 'is-offline' : ''}`} role="status">
            {apiError ? 'Backend belum terhubung' : lastSynced ? `Diperbarui ${lastSynced}` : 'Memuat...'}
          </span>
          <button type="button" className="btn btn-quiet" onClick={() => fetchAllData(true)} disabled={refreshing || loading}>
            {refreshing ? 'Memperbarui...' : 'Perbarui'}
          </button>
          <button type="button" className="db-bell" onClick={() => go('pesanan')} aria-label={`${pendingPoList.length} pesanan menunggu`}>
            <Icon name="bell" />
            {pendingPoList.length > 0 && <b>{pendingPoList.length}</b>}
          </button>
          <span className="db-user">
            <i>{user.charAt(0).toUpperCase()}</i>
            {user}
          </span>
        </header>

        {isSample && (
          <div className="notice notice-error" role="alert">
            <strong>Menampilkan data contoh.</strong> Backend di port 8080 belum terhubung, jadi angka di halaman ini bukan data asli.
          </div>
        )}
        {apiError && !isSample && (
          <div className="notice notice-error" role="alert">
            <strong>Koneksi ke backend terkendala.</strong> {apiError}
          </div>
        )}

        {view === 'dashboard' && (
          <>
            <section className="db-banner" style={{ backgroundImage: `url(${banner})` }}>
              <div>
                <h1>Selamat Datang di<br />Agentic Stock!</h1>
                <p>Kelola stok bahan coffee shop Anda lebih mudah dan efisien dengan bantuan AI.</p>
                <button type="button" onClick={() => go('stok')}>Lihat Detail &rarr;</button>
              </div>
            </section>

            <section className="db-stats" aria-label="Ringkasan">
              {stats.map((s) => (
                <article key={s.label} className="db-card db-stat">
                  <span className="db-stat-icon"><Icon name={s.icon} size={26} /></span>
                  <div>
                    <span className="db-muted">{s.label}</span>
                    <strong>{s.value}</strong>
                    {s.note && <small className={s.tone ? `is-${s.tone}` : ''}>{s.note}</small>}
                    {s.bar !== undefined && <span className="db-bar"><span style={{ width: `${s.bar}%` }} /></span>}
                  </div>
                </article>
              ))}
            </section>
          </>
        )}

        {view === 'dashboard' && (
          <div className="db-row">
            <section className="db-card">
              <div className="db-card-head"><h2>Bahan Paling Mendesak</h2></div>
              <ol className="db-list">
                {urgent.map((i, n) => (
                  <li key={i.id}>
                    <span>{n + 1}</span>
                    {/susu|milk/i.test(i.name) ? (
                      <span className="db-noimg"><CoffeeBean size={14} rotate={20} tone="mid" /></span>
                    ) : (
                      <img src={imageFor(i.name)} alt="" />
                    )}
                    <div>
                      <strong>{i.name}</strong>
                      <small>Sisa {i.current_stock} {i.unit} · min {i.min_stock}</small>
                    </div>
                    <span className={`db-bar ${isLowItem(i) ? 'is-bad' : ''}`}>
                      <span style={{ width: `${Math.min(ratio(i) * 50, 100)}%` }} />
                    </span>
                  </li>
                ))}
              </ol>
              {urgent.length === 0 && <p className="db-muted">Belum ada data.</p>}
            </section>

            <SpendingPanel purchaseOrders={purchaseOrders} />
        <section className="db-card agent" aria-labelledby="agent-title">
          <div className="panel-head">
            <h2 id="agent-title">
              <CoffeeBean size={11} rotate={25} tone="mid" className="h2-bean" />
              AI Agent
            </h2>
            <p className="panel-desc">
              Agent akan mengecek stok, menimbang kebutuhan, lalu menyusun draft pesanan untuk
              Anda tinjau.
            </p>
          </div>

          {topLow && (
            <div className="db-bubble">
              <p>
                Stok {topLow.name} mulai menipis (tersisa {topLow.current_stock} {topLow.unit}). Apakah Anda ingin
                membuat draft pesanan ke supplier?
              </p>
              <button type="button" className="btn btn-primary" onClick={draftForTopLow}>Buat Draft Pesanan</button>
            </div>
          )}

          <div className="quick-prompts">
            {QUICK_PROMPTS.map((item) => (
              <button
                key={item.label}
                type="button"
                className={`chip ${prompt === item.text ? 'is-selected' : ''}`}
                onClick={() => setPrompt(item.text)}
                disabled={loading}
                title={item.text}
              >
                {item.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleRunAgent} className="agent-form">
            <input
              id="agent-input"
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Tanyakan sesuatu..."
              aria-label="Instruksi untuk agent"
              disabled={loading}
            />
            <button type="submit" className="btn btn-primary" disabled={loading || isSample}>
              {loading ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  Sedang memeriksa...
                </>
              ) : (
                'Jalankan agent'
              )}
            </button>
          </form>

          {(agentOutput || loading) && (
            <div className={`output ${agentError ? 'is-error' : ''}`} aria-live="polite">
              <div className="output-head">
                {loading ? 'Agent sedang memeriksa stok dan menyusun pesanan' : 'Jawaban terakhir'}
              </div>
              {!loading && agentOutput?.error && (
                <div className="notice notice-error inline" role="alert">{agentOutput.error}</div>
              )}
              {!loading && agentOutput?.steps && (
                <div className="agent-run">
                  <p>{agentOutput.message}</p>
                  {agentOutput.ai_status === 'disabled' && (
                    <small>Ringkasan deterministik aktif; Gemini belum dikonfigurasi.</small>
                  )}
                  {agentOutput.ai_status === 'error' && (
                    <small>Gemini gagal: {agentOutput.ai_error}</small>
                  )}
                  <ol>
                    {agentOutput.steps.map((step, index) => (
                      <li key={`${step.tool}-${index}`}>
                        <strong>{step.step}</strong>
                        <span>{step.tool}</span>
                        <p>{step.result}</p>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}
        </section>

          </div>
        )}

        {view === 'dashboard' && (
          <div className="db-row db-row-bottom">
            <section className="db-card">
              <div className="db-card-head">
                <h2>Kategori Bahan</h2>
                <button type="button" className="db-link" onClick={() => go('stok')}>Lihat Semua &rarr;</button>
              </div>
              <div className="db-cats">
                {CATEGORIES.map((c) => (
                  <button key={c.label} type="button" onClick={() => { setCategory(c.label); setView('stok'); }}>
                    <img src={c.img} alt="" />
                    <span>{c.label}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="db-card">
              <div className="db-card-head">
                <h2>Aktivitas Terbaru</h2>
                <button type="button" className="db-link" onClick={() => go('catatan')}>Lihat Semua &rarr;</button>
              </div>
              <ol className="db-list">
                {visibleLogs.slice(0, 3).map((log, n) => (
                  <li key={log.id}>
                    <span>{n + 1}</span>
                    <div>
                      <strong>{log.step}</strong>
                      <small>{log.detail || '-'}</small>
                    </div>
                  </li>
                ))}
              </ol>
              {visibleLogs.length === 0 && <p className="db-muted">Belum ada aktivitas.</p>}
            </section>
          </div>
        )}

        {view === 'laporan' && <SpendingPanel purchaseOrders={purchaseOrders} />}

        {['stok', 'pesanan', 'catatan'].includes(view) && (
          <section className="db-card">
            <div className="db-card-head">
              <h2>{MENU.find((m) => m.key === view).label}</h2>
              {view === 'stok' && category && (
                <button type="button" className="chip is-selected" onClick={() => setCategory(null)}>{category} &times;</button>
              )}
            </div>
          {view === 'stok' && (
            <div className="table-wrap" role="tabpanel">
              <table>
                <thead>
                  <tr>
                    <th>Bahan</th>
                    <th>Kondisi</th>
                    <th className="num">Stok sekarang</th>
                    <th className="num">Batas minimum</th>
                    <th className="num">Harga satuan</th>
                    <th>Supplier</th>
                  </tr>
                </thead>
                <tbody>
                  {shownIngredients.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="empty-cell">
                        <CoffeeBean size={16} rotate={20} tone="light" className="empty-bean" />
                        <div>Tidak ada bahan yang cocok.</div>
                      </td>
                    </tr>
                  ) : (
                    shownIngredients.map((item) => {
                      const isLow = Number(item.current_stock) <= Number(item.min_stock);
                      return (
                        <tr key={item.id} className={isLow ? 'row-alert' : ''}>
                          <td>
                            <div className="cell-title">{item.name}</div>
                            <div className="cell-sub">Kode {item.id}</div>
                          </td>
                          <td>
                            <span className={`mark ${isLow ? 'mark-bad' : 'mark-good'}`}>
                              {isLow ? 'Menipis' : 'Aman'}
                            </span>
                          </td>
                          <td className={`num strong ${isLow ? 'text-bad' : ''}`}>
                            {item.current_stock} {item.unit}
                          </td>
                          <td className="num muted">
                            {item.min_stock} {item.unit}
                          </td>
                          <td className="num">{formatRupiah(item.unit_price)}</td>
                          <td>{item.supplier_name || `Supplier #${item.supplier_id}`}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {view === 'pesanan' && (
            <div role="tabpanel">
              {poError && (
                <div className="notice notice-error inline" role="alert">
                  {poError}
                </div>
              )}
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>No. PO</th>
                      <th>Bahan</th>
                      <th>Supplier</th>
                      <th className="num">Jumlah</th>
                      <th className="num">Total</th>
                      <th>Status</th>
                      <th>Alasan agent</th>
                      <th>Keputusan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {purchaseOrders.length === 0 ? (
                      <tr>
                        <td colSpan="8" className="empty-cell">
                          <MilkBottle size={22} className="empty-milk" />
                          <div>Belum ada pesanan. Jalankan agent dan draft pertamanya akan muncul di sini.</div>
                        </td>
                      </tr>
                    ) : (
                      purchaseOrders.map((po) => {
                        const statusKey = (po.status || '').toLowerCase();
                        const isBusy = busyPoId === po.id;
                        return (
                          <tr key={po.id}>
                            <td className="strong">{po.po_number}</td>
                            <td>{po.ingredient_name || `#${po.ingredient_id}`}</td>
                            <td>{po.supplier_name || `#${po.supplier_id}`}</td>
                            <td className="num strong">{po.quantity}</td>
                            <td className="num strong">{formatRupiah(po.total_price)}</td>
                            <td>
                              <span className={`mark mark-${statusKey}`}>
                                {STATUS_LABEL[po.status] || po.status}
                              </span>
                            </td>
                            <td className="long-text">{po.reason || '-'}</td>
                            <td>
                              {po.status === 'PENDING_APPROVAL' ? (
                                <div className="action-buttons">
                                  <button
                                    type="button"
                                    className="btn btn-approve"
                                    disabled={isBusy || isSample}
                                    onClick={() => handlePOAction(po.id, 'approve')}
                                  >
                                    Setujui
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-reject"
                                    disabled={isBusy || isSample}
                                    onClick={() => handlePOAction(po.id, 'reject')}
                                  >
                                    Tolak
                                  </button>
                                </div>
                              ) : (
                                <span className="muted">Sudah diputuskan</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {view === 'catatan' && (
            <div role="tabpanel">
              <p className="panel-desc table-intro">
                Apa saja yang dikerjakan agent, 15 catatan terbaru.
              </p>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Sesi</th>
                      <th>Langkah</th>
                      <th>Tool</th>
                      <th>Keterangan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleLogs.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="empty-cell">
                          <CoffeeBean size={16} rotate={-30} tone="light" className="empty-bean" />
                          <div>Agent belum pernah dijalankan, jadi belum ada catatan.</div>
                        </td>
                      </tr>
                    ) : (
                      visibleLogs.map((log) => (
                        <tr key={log.id}>
                          <td>
                            <span className="tag">{log.run_id}</span>
                          </td>
                          <td className="strong">{log.step}</td>
                          <td>
                            {log.tool_name ? (
                              <span className="tag tag-tool">{log.tool_name}</span>
                            ) : (
                              <span className="muted">-</span>
                            )}
                          </td>
                          <td className="long-text">{log.detail || '-'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          </section>
        )}
      </div>
    </div>
  );
}