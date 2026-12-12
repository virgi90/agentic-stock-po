import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import './SpendingPanel.css';

/*
  Panel "Pengeluaran bulan ini".
  Menghitung dari purchaseOrders yang statusnya APPROVED dan tanggalnya jatuh di bulan berjalan.
  Tanggal dibaca dari field pertama yang ada di data PO (lihat poDate di bawah).
  Kalau backend tidak mengirim tanggal sama sekali, panel tetap jalan: grafik harian disembunyikan
  dan yang dihitung adalah semua pesanan yang disetujui.
*/

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

function formatRupiah(n) {
  return rupiah.format(Number(n) || 0);
}

// 1.500.000 -> "1,5 jt", 250.000 -> "250 rb"
function formatCompact(n, digits = 1) {
  if (!n) return '0';
  if (n >= 1e6) return `${(n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: digits })} jt`;
  return `${(n / 1e3).toLocaleString('id-ID', { maximumFractionDigits: 0 })} rb`;
}

function poDate(po) {
  const raw = po.approved_at || po.updated_at || po.created_at || po.order_date || po.date;
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

function sameMonth(d, ref) {
  return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth();
}

function niceScale(maxValue) {
  if (maxValue <= 0) return { max: 100000, step: 25000 };
  const raw = maxValue / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const n = raw / pow;
  const mult = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  const step = mult * pow;
  return { step, max: Math.ceil(maxValue / step) * step };
}

function useWidth(ref) {
  const [width, setWidth] = useState(560);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    setWidth(Math.round(el.clientWidth) || 560);
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width) || 560));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return width;
}

/* ---------- Grafik batang per hari ---------- */

const H = 224;
const M = { top: 26, right: 6, bottom: 28, left: 46 };

function barPath(x, y, w, h, r) {
  const rr = Math.min(r, h, w / 2);
  const y0 = y + h;
  return `M${x} ${y0} V${y + rr} Q${x} ${y} ${x + rr} ${y} H${x + w - rr} Q${x + w} ${y} ${x + w} ${y + rr} V${y0} Z`;
}

function DailyChart({ days, monthLabel, todayDay }) {
  const wrapRef = useRef(null);
  const width = useWidth(wrapRef);
  const [hover, setHover] = useState(null);

  const innerW = Math.max(width - M.left - M.right, 120);
  const innerH = H - M.top - M.bottom;
  const peak = Math.max(...days.map((d) => d.total), 0);
  const { max, step } = niceScale(peak);
  const slot = innerW / days.length;
  const bw = Math.min(24, slot * 0.62);
  const y = (v) => M.top + innerH - (v / max) * innerH;

  const ticks = [];
  for (let v = 0; v <= max + 1; v += step) ticks.push(v);
  const labelEvery = width < 420 ? 7 : 5;
  const peakIndex = peak > 0 ? days.findIndex((d) => d.total === peak) : -1;

  const active = hover == null ? null : days[hover];
  const rawLeft = hover == null ? 0 : M.left + slot * (hover + 0.5);
  const tipLeft = width > 260 ? Math.min(Math.max(rawLeft, 125), width - 125) : rawLeft;

  return (
    <div className="spend-chart" ref={wrapRef}>
      <svg
        width={width}
        height={H}
        viewBox={`0 0 ${width} ${H}`}
        role="img"
        aria-label={`Pengeluaran harian ${monthLabel}. Puncaknya ${formatRupiah(peak)}. Rincian ada di tabel di bawah.`}
      >
        {ticks.map((v) => (
          <g key={v}>
            <line
              x1={M.left}
              x2={width - M.right}
              y1={y(v)}
              y2={y(v)}
              className={v === 0 ? 'spend-axis' : 'spend-gridline'}
            />
            <text x={M.left - 8} y={y(v) + 4} textAnchor="end" className="spend-tick">
              {formatCompact(v)}
            </text>
          </g>
        ))}

        {days.map((d, i) => {
          const cx = M.left + slot * (i + 0.5);
          const h = d.total > 0 ? Math.max((d.total / max) * innerH, 3) : 0;
          const isHover = hover === i;
          return (
            <g key={d.day}>
              {h > 0 && (
                <path
                  d={barPath(cx - bw / 2, y(0) - h, bw, h, 4)}
                  className={`spend-bar ${isHover ? 'is-hover' : ''}`}
                />
              )}
              {(d.day === todayDay ||
                ((d.day === 1 || d.day % labelEvery === 0) &&
                  Math.abs(d.day - todayDay) > 1 &&
                  d.day <= days.length - 2)) && (
                <text
                  x={cx}
                  y={H - 8}
                  textAnchor="middle"
                  className={`spend-tick ${d.day === todayDay ? 'is-today' : ''}`}
                >
                  {d.day}
                </text>
              )}
              <rect
                x={M.left + slot * i}
                y={M.top}
                width={slot}
                height={innerH}
                fill="transparent"
                tabIndex={d.total > 0 ? 0 : -1}
                aria-label={`${d.day} ${monthLabel}: ${formatRupiah(d.total)}`}
                onPointerEnter={() => setHover(i)}
                onPointerMove={() => setHover(i)}
                onPointerLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
              />
            </g>
          );
        })}

        {/* label hanya untuk puncak */}
        {peakIndex >= 0 && hover !== peakIndex && (
          <text
            x={Math.min(Math.max(M.left + slot * (peakIndex + 0.5), M.left + 30), width - 34)}
            y={y(peak) - 8}
            textAnchor="middle"
            className="spend-peak"
          >
            {formatCompact(peak, 2)}
          </text>
        )}
      </svg>

      {active && (
        <div className="spend-tip" style={{ left: tipLeft, top: active.total > 0 ? y(active.total) : y(0) - 4 }} role="status">
          <span className="spend-tip-date">
            {active.day} {monthLabel}
          </span>
          <strong>{formatRupiah(active.total)}</strong>
          <span className="spend-tip-sub">
            {active.count > 0
              ? `${active.count} pesanan: ${active.names.slice(0, 3).join(', ')}${active.names.length > 3 ? ', ...' : ''}`
              : 'Tidak ada pesanan disetujui'}
          </span>
        </div>
      )}
    </div>
  );
}

/* ---------- Peringkat batang horizontal ---------- */

function RankedBars({ rows }) {
  if (rows.length === 0) return <p className="spend-empty-small">Belum ada data.</p>;
  const top = Math.max(...rows.map((r) => r.total), 1);
  return (
    <ul className="spend-rank">
      {rows.map((r) => (
        <li key={r.name} className={r.other ? 'is-other' : ''}>
          <div className="spend-rank-top">
            <span className="spend-rank-name" title={r.name}>
              {r.name}
            </span>
            <strong>{formatRupiah(r.total)}</strong>
          </div>
          <div className="spend-rank-track">
            <span style={{ width: `${Math.max((r.total / top) * 100, 2)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function rank(map, limit = 5) {
  const rows = [...map.entries()]
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total);
  if (rows.length <= limit) return rows;
  const head = rows.slice(0, limit - 1);
  const rest = rows.slice(limit - 1).reduce((s, r) => s + r.total, 0);
  return [...head, { name: 'Lainnya', total: rest, other: true }];
}

/* ---------- Panel ---------- */

export default function SpendingPanel({ purchaseOrders = [], now = new Date() }) {
  const [by, setBy] = useState('ingredient');

  const data = useMemo(() => {
    const approved = purchaseOrders
      .filter((po) => po.status === 'APPROVED')
      .map((po) => ({
        date: poDate(po),
        total: Number(po.total_price) || 0,
        ingredient: po.ingredient_name || `Bahan #${po.ingredient_id}`,
        supplier: po.supplier_name || `Supplier #${po.supplier_id}`,
        poNumber: po.po_number || `#${po.id}`,
        quantity: po.quantity,
      }));

    const hasDates = approved.length === 0 || approved.some((p) => p.date);
    const prevRef = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const thisMonth = hasDates ? approved.filter((p) => p.date && sameMonth(p.date, now)) : approved;
    const lastMonth = hasDates ? approved.filter((p) => p.date && sameMonth(p.date, prevRef)) : [];

    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const days = Array.from({ length: daysInMonth }, (_, i) => ({ day: i + 1, total: 0, count: 0, names: [] }));
    const byIngredient = new Map();
    const bySupplier = new Map();
    thisMonth.forEach((p) => {
      if (p.date) {
        const d = days[p.date.getDate() - 1];
        d.total += p.total;
        d.count += 1;
        if (!d.names.includes(p.ingredient)) d.names.push(p.ingredient);
      }
      byIngredient.set(p.ingredient, (byIngredient.get(p.ingredient) || 0) + p.total);
      bySupplier.set(p.supplier, (bySupplier.get(p.supplier) || 0) + p.total);
    });

    const total = thisMonth.reduce((s, p) => s + p.total, 0);
    const prevTotal = lastMonth.reduce((s, p) => s + p.total, 0);
    return {
      hasDates,
      days,
      count: thisMonth.length,
      total,
      prevTotal,
      prevName: prevRef.toLocaleDateString('id-ID', { month: 'long' }),
      rowsIngredient: rank(byIngredient),
      rowsSupplier: rank(bySupplier),
      list: [...thisMonth].sort((a, b) => (a.date || 0) - (b.date || 0)),
    };
  }, [purchaseOrders, now]);

  const monthName = now.toLocaleDateString('id-ID', { month: 'long' });
  const monthLabel = monthName.slice(0, 3);
  const monthTitle = now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  const empty = data.count === 0;

  let delta = null;
  if (!empty && data.hasDates) {
    if (data.prevTotal > 0) {
      const pct = Math.round(((data.total - data.prevTotal) / data.prevTotal) * 100);
      delta = { pct, up: pct > 0, flat: pct === 0 };
    } else {
      delta = { none: true };
    }
  }

  return (
    <section className="panel spend" aria-labelledby="spend-title">
      <div className="panel-head spend-head">
        <div>
          <h2 id="spend-title">Pengeluaran bulan ini</h2>
          <p className="panel-desc">
            {data.hasDates
              ? `Pesanan yang sudah Anda setujui pada ${monthTitle}.`
              : 'Semua pesanan yang sudah Anda setujui. Tanggal pesanan belum dikirim backend, jadi belum bisa dipisah per bulan.'}
          </p>
        </div>
      </div>

      <div className="spend-grid">
        <div className="spend-main">
          <div className="spend-hero">
            <span className="spend-amount">{formatRupiah(data.total)}</span>
            {delta && !delta.none && (
              <span className={`spend-delta ${delta.flat ? '' : delta.up ? 'is-up' : 'is-down'}`}>
                {delta.flat ? 'Sama' : delta.up ? '▲' : '▼'} {delta.flat ? '' : `${Math.abs(delta.pct)}%`} dibanding {data.prevName}
              </span>
            )}
            {delta && delta.none && <span className="spend-delta">Belum ada pengeluaran di {data.prevName}</span>}
          </div>
          <p className="spend-sub">
            {empty
              ? 'Belum ada pesanan yang disetujui bulan ini.'
              : `${data.count} pesanan disetujui, rata-rata ${formatRupiah(data.total / data.count)} per pesanan`}
          </p>

          {data.hasDates ? (
            <DailyChart days={data.days} monthLabel={monthLabel} todayDay={now.getDate()} />
          ) : null}
        </div>

        <div className="spend-side">
          <div className="spend-side-head">
            <h3>Habis untuk apa</h3>
            <div className="spend-switch" role="group" aria-label="Kelompokkan berdasarkan">
              <button
                type="button"
                className={`chip ${by === 'ingredient' ? 'is-selected' : ''}`}
                onClick={() => setBy('ingredient')}
                aria-pressed={by === 'ingredient'}
              >
                Bahan
              </button>
              <button
                type="button"
                className={`chip ${by === 'supplier' ? 'is-selected' : ''}`}
                onClick={() => setBy('supplier')}
                aria-pressed={by === 'supplier'}
              >
                Supplier
              </button>
            </div>
          </div>
          <RankedBars rows={by === 'ingredient' ? data.rowsIngredient : data.rowsSupplier} />
        </div>
      </div>

      {!empty && (
        <details className="spend-details">
          <summary>Lihat sebagai tabel</summary>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>No. PO</th>
                  <th>Bahan</th>
                  <th>Supplier</th>
                  <th className="num">Total</th>
                </tr>
              </thead>
              <tbody>
                {data.list.map((p, i) => (
                  <tr key={`${p.poNumber}-${i}`}>
                    <td>{p.date ? p.date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '-'}</td>
                    <td className="strong">{p.poNumber}</td>
                    <td>{p.ingredient}</td>
                    <td>{p.supplier}</td>
                    <td className="num strong">{formatRupiah(p.total)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan="4" className="strong">
                    Total
                  </td>
                  <td className="num strong">{formatRupiah(data.total)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </details>
      )}
    </section>
  );
}