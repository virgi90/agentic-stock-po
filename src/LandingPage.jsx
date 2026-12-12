import { useEffect, useRef } from 'react';
import AgentiStockHero from './AgentiStockHero';
import './LandingPage.css';

/*
  Halaman depan Agentic Stock. Tampil setelah layar pembuka, sebelum login.
  onEnter dipanggil saat pengguna menekan tombol "Masuk".
*/
export default function LandingPage({ onEnter }) {
  const root = useRef(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return undefined;

    // muncul perlahan saat di-scroll
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    el.querySelectorAll('.ld-reveal').forEach((node) => io.observe(node));

    // menu aktif mengikuti bagian yang sedang dilihat
    const links = el.querySelectorAll('.ld-links a');
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((a) =>
            a.classList.toggle('is-active', a.getAttribute('href') === `#${entry.target.id}`)
          );
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    links.forEach((a) => {
      const target = el.querySelector(a.getAttribute('href'));
      if (target) spy.observe(target);
    });

    return () => {
      io.disconnect();
      spy.disconnect();
    };
  }, []);

  return (
      <div className="ld" ref={root}>
      <header className="ld-nav" id="top">
      <a className="ld-brand" href="#beranda"><svg className="ld-logo" width="32" height="32" viewBox="0 0 96 96" aria-hidden="true">
      <rect width="96" height="96" rx="26" fill="#3a221a" />
      <g transform="rotate(22 50 48)"><ellipse cx="50" cy="48" rx="15" ry="24" fill="#f1e9de" /><path d="M50 25 C 40 38, 60 54, 50 71" fill="none" stroke="#3a221a" strokeWidth="3.6" strokeLinecap="round" /></g>
      <g transform="translate(48 48)"><path d="M-21.2 25.3 A33 33 0 0 1 -11.3 -31" fill="none" stroke="#d9a56e" strokeWidth="4" strokeLinecap="round" /><polygon points="-4.4,-33.6 -10.6,-24.4 -15.6,-36.4" fill="#d9a56e" /></g>
      </svg><span>Agentic <em>Stock</em></span></a>
      <nav className="ld-links" aria-label="Menu utama">
      <a href="#beranda" className="is-active">Beranda</a>
      <a href="#bahan">Bahan</a>
      <a href="#cara">Cara kerja</a>
      <a href="#keunggulan">Keunggulan</a>
      </nav>
      <button type="button" className="ld-btn ld-btn-gold" onClick={onEnter}>Masuk</button>
      </header>

      <main>
      <section className="ld-hero" id="beranda">
      <div className="ld-orb" aria-hidden="true"></div>
      <div className="ld-hero-inner">
      <div className="ld-hero-copy">
      <p className="ld-eyebrow ld-reveal">Restock pintar untuk coffee shop</p>
      <h1 className="ld-reveal" style={{ '--d': '.08s' }}>Selamat datang di <em>Agentic Stock</em></h1>
      <p className="ld-lead ld-reveal" style={{ '--d': '.16s' }}>Biji kopi, susu, sirup, sampai cup. Agent memantau stok bahan di gudang kecil Anda dan menyiapkan pesanan ke supplier sebelum semuanya habis. Anda tinggal memutuskan.</p>
      <div className="ld-actions ld-reveal" style={{ '--d': '.24s' }}>
      <button type="button" className="ld-btn ld-btn-primary" onClick={onEnter}>Masuk ke dashboard</button>
      <a className="ld-btn ld-btn-ghost" href="#cara">Lihat cara kerja</a>
      </div>
      </div>
      <div className="ld-hero-art ld-reveal" style={{ '--d': '.2s' }}>
      <AgentiStockHero />
      <div className="ld-chip ld-chip-a"><span className="ld-dot warn"></span>Susu UHT hampir habis</div>
      <div className="ld-chip ld-chip-b"><span className="ld-dot good"></span>Draft pesanan siap ditinjau</div>
      </div>
      </div>
      </section>

      <section className="ld-section" id="bahan">
      <div className="ld-wrap">
      <div className="ld-head ld-reveal">
      <p className="ld-eyebrow">Bahan yang dipantau</p>
      <h2>Kebutuhan coffee shop, terpantau satu per satu</h2>
      <p>Setiap bahan punya batas minimum. Begitu stok menyentuh batas itu, agent langsung tahu.</p>
      </div>
      <div className="ld-grid">
      <article className="ld-card ld-reveal" style={{ '--d': '0s' }}>
      <div className="ld-card-art"><svg viewBox="0 0 90 100" width="112" height="124" aria-hidden="true"><rect x="10" y="6" width="70" height="10" rx="2" fill="#2b1711" /><path d="M14 16 H76 L82 94 H8 Z" fill="#3a221a" /><line x1="18" y1="25" x2="72" y2="25" stroke="#b27a52" strokeWidth="1.4" /><rect x="24" y="34" width="42" height="46" rx="8" fill="#f8f1e9" /><ellipse cx="45" cy="52" rx="6" ry="8.5" fill="#b27a52" transform="rotate(14 45 52)" /><rect x="32" y="67" width="26" height="3" rx="1.5" fill="#b27a52" opacity="0.7" /></svg></div>
      <div className="ld-card-body">
      <div className="ld-card-top"><h3>Biji kopi arabika</h3><span className="mark mark-good">Aman</span></div>
      <p className="ld-card-meta">Stok <strong>12 kg</strong> · minimum 5 kg</p>
      <div className="ld-meter"><span style={{ '--w': '80%' }}></span></div>
      </div>
      </article>
      <article className="ld-card ld-reveal" style={{ '--d': '0.08s' }}>
      <div className="ld-card-art"><svg viewBox="0 0 48 88" width="78" height="143" aria-hidden="true"><rect x="15" y="2" width="18" height="9" rx="3" fill="#8b5a37" /><path d="M17 11 H31 V19 C31 23 41 26 41 38 V76 C41 82 37 86 31 86 H17 C11 86 7 82 7 76 V38 C7 26 17 23 17 19 Z" fill="#f7f1e6" stroke="#d0bda1" strokeWidth="2" /><path d="M8 40 H40 V76 C40 81.5 36.5 85 31 85 H17 C11.5 85 8 81.5 8 76 Z" fill="#fffdf8" /><rect x="13" y="50" width="22" height="18" rx="3" fill="#8b5a37" /><ellipse cx="24" cy="59" rx="3.6" ry="5.2" fill="#f3e3cc" /></svg></div>
      <div className="ld-card-body">
      <div className="ld-card-top"><h3>Susu UHT</h3><span className="mark mark-bad">Menipis</span></div>
      <p className="ld-card-meta">Stok <strong>3 L</strong> · minimum 10 L</p>
      <div className="ld-meter is-low"><span style={{ '--w': '10%' }}></span></div>
      </div>
      </article>
      <article className="ld-card ld-reveal" style={{ '--d': '0.16s' }}>
      <div className="ld-card-art"><svg viewBox="0 0 60 100" width="86" height="143" aria-hidden="true"><rect x="20" y="2" width="20" height="10" rx="3" fill="#3a221a" /><path d="M22 12 H38 V28 C38 34 50 38 50 52 V88 C50 94 46 98 40 98 H20 C14 98 10 94 10 88 V52 C10 38 22 34 22 28 Z" fill="#c58a5e" stroke="#8b5a37" strokeWidth="2" /><path d="M16 54 C16 46 22 42 24 40" fill="none" stroke="#ecc9a3" strokeWidth="3" strokeLinecap="round" opacity="0.7" /><rect x="16" y="58" width="28" height="26" rx="4" fill="#f8f1e9" /><ellipse cx="30" cy="68" rx="3.4" ry="5" fill="#8b5a37" transform="rotate(14 30 68)" /><rect x="22" y="76" width="16" height="2.6" rx="1.3" fill="#b27a52" /></svg></div>
      <div className="ld-card-body">
      <div className="ld-card-top"><h3>Sirup karamel</h3><span className="mark mark-good">Aman</span></div>
      <p className="ld-card-meta">Stok <strong>6 botol</strong> · minimum 4 botol</p>
      <div className="ld-meter"><span style={{ '--w': '50%' }}></span></div>
      </div>
      </article>
      <article className="ld-card ld-reveal" style={{ '--d': '0.24s' }}>
      <div className="ld-card-art"><svg viewBox="0 0 80 100" width="100" height="125" aria-hidden="true"><path d="M14 23 C14 13 26 9 40 9 C54 9 66 13 66 23 Z" fill="#3a221a" /><rect x="10" y="22" width="60" height="8" rx="4" fill="#2e1912" /><path d="M14 30 H66 L60 92 Q40 98 20 92 Z" fill="#f8f1e9" stroke="#e6d9c8" strokeWidth="1.6" /><path d="M16 50 Q40 56 64 50 L61 80 Q40 86 19 80 Z" fill="#6b4a38" /><ellipse cx="40" cy="66" rx="4.4" ry="6.6" fill="#f3ebe0" transform="rotate(18 40 66)" /></svg></div>
      <div className="ld-card-body">
      <div className="ld-card-top"><h3>Cup 12 oz</h3><span className="mark mark-bad">Menipis</span></div>
      <p className="ld-card-meta">Stok <strong>140 pcs</strong> · minimum 200 pcs</p>
      <div className="ld-meter is-low"><span style={{ '--w': '23%' }}></span></div>
      </div>
      </article>
      </div>
      <p className="ld-note ld-reveal">Contoh tampilan data. Angka asli muncul di dashboard setelah Anda masuk.</p>
      </div>
      </section>

      <section className="ld-section ld-section-tint" id="cara">
      <div className="ld-wrap">
      <div className="ld-head ld-reveal">
      <p className="ld-eyebrow">Cara kerja</p>
      <h2>Tiga langkah, tanpa catatan manual</h2>
      </div>
      <div className="ld-steps">
      <div className="ld-step ld-reveal" style={{ '--d': '0s' }}><span className="ld-step-no">01</span><div className="ld-step-ic"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16 L21 21" /></svg></div><h3>Agent memeriksa stok</h3><p>Agent membaca seluruh stok bahan dan menandai mana yang sudah di bawah batas minimum.</p></div>
      <div className="ld-step ld-reveal" style={{ '--d': '0.1s' }}><span className="ld-step-no">02</span><div className="ld-step-ic"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3 H14 L19 8 V21 H6 Z" /><path d="M14 3 V8 H19" /><path d="M9 13 H16 M9 17 H14" /></svg></div><h3>Draft pesanan disusun</h3><p>Untuk bahan yang menipis, agent menyusun draft pesanan ke supplier beserta alasannya.</p></div>
      <div className="ld-step ld-reveal" style={{ '--d': '0.2s' }}><span className="ld-step-no">03</span><div className="ld-step-ic"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M7.5 12.5 L10.5 15.5 L16.5 9" /></svg></div><h3>Anda yang memutuskan</h3><p>Tidak ada pesanan yang jalan tanpa Anda. Tinggal setujui atau tolak dari satu layar.</p></div>
      </div>
      </div>
      </section>

      <section className="ld-section" id="keunggulan">
      <div className="ld-wrap ld-split">
      <div className="ld-reveal">
      <p className="ld-eyebrow">Keunggulan</p>
      <h2>Kenapa Agentic Stock?</h2>
      <ul className="ld-feats">
      <li><span className="ld-check"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5 L10 17.5 L19 7.5" /></svg></span><div><strong>Ketahuan sebelum habis</strong><span>Stok yang mulai menipis langsung ditandai, bukan baru terasa saat bahan kosong di tengah jam sibuk.</span></div></li>
      <li><span className="ld-check"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5 L10 17.5 L19 7.5" /></svg></span><div><strong>Draft pesanan lengkap dengan alasan</strong><span>Setiap draft mencatat kenapa bahan itu perlu dipesan, jadi mudah ditinjau.</span></div></li>
      <li><span className="ld-check"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5 L10 17.5 L19 7.5" /></svg></span><div><strong>Keputusan tetap di tangan Anda</strong><span>Agent hanya menyiapkan. Pesanan baru disetujui setelah Anda menekan tombolnya.</span></div></li>
      <li><span className="ld-check"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5 L10 17.5 L19 7.5" /></svg></span><div><strong>Jejak kerja agent tercatat</strong><span>Setiap langkah agent tersimpan rapi, bisa dibuka kapan saja.</span></div></li>
      </ul>
      </div>
      <div className="ld-po ld-reveal" style={{ '--d': '.12s' }}>
      <span className="ld-po-tag">Contoh tampilan</span>
      <div className="ld-po-head"><strong>PO-0012</strong><span className="mark mark-pending_approval">Menunggu keputusan</span></div>
      <dl className="ld-po-rows">
      <div><dt>Bahan</dt><dd>Susu UHT</dd></div>
      <div><dt>Supplier</dt><dd>Toko Susu Segar</dd></div>
      <div><dt>Jumlah</dt><dd>20 L</dd></div>
      <div><dt>Total</dt><dd>Rp 340.000</dd></div>
      </dl>
      <div className="ld-po-reason"><span>Alasan agent</span>Stok tersisa 3 L, di bawah batas minimum 10 L. Pemakaian harian sekitar 4 L.</div>
      <div className="ld-po-actions"><button type="button" className="btn btn-approve" tabindex="-1">Setujui</button><button type="button" className="btn btn-reject" tabindex="-1">Tolak</button></div>
      </div>
      </div>
      </section>

      <section className="ld-section ld-section-tight">
      <div className="ld-wrap">
      <div className="ld-cta ld-reveal">
      <h2>Siap restock tanpa pusing?</h2>
      <p>Masuk dan biarkan agent memeriksa stok hari ini.</p>
      <button type="button" className="ld-btn ld-btn-gold" onClick={onEnter}>Masuk ke dashboard</button>
      </div>
      </div>
      </section>
      </main>

      <footer className="ld-footer">
      <div className="ld-wrap ld-foot-grid">
      <div>
      <div className="ld-foot-brand"><svg className="ld-logo" width="28" height="28" viewBox="0 0 96 96" aria-hidden="true">
      <rect width="96" height="96" rx="26" fill="#3a221a" />
      <g transform="rotate(22 50 48)"><ellipse cx="50" cy="48" rx="15" ry="24" fill="#f1e9de" /><path d="M50 25 C 40 38, 60 54, 50 71" fill="none" stroke="#3a221a" strokeWidth="3.6" strokeLinecap="round" /></g>
      <g transform="translate(48 48)"><path d="M-21.2 25.3 A33 33 0 0 1 -11.3 -31" fill="none" stroke="#d9a56e" strokeWidth="4" strokeLinecap="round" /><polygon points="-4.4,-33.6 -10.6,-24.4 -15.6,-36.4" fill="#d9a56e" /></g>
      </svg><span>Agentic <em>Stock</em></span></div>
      <p>Restock kebutuhan coffee shop, dipantau agent dan diputuskan oleh Anda.</p>
      </div>
      <div>
      <h4>Navigasi</h4>
      <a href="#beranda">Beranda</a><a href="#bahan">Bahan</a><a href="#cara">Cara kerja</a><a href="#keunggulan">Keunggulan</a>
      </div>
      <div>
      <h4>Mulai</h4>
      <button type="button" className="ld-foot-link" onClick={onEnter}>Masuk ke dashboard</button>
      </div>
      </div>
      <p className="ld-foot-end">Dibuat sambil ditemani kopi dan segelas susu.</p>
      </footer>
      </div>
  );
}