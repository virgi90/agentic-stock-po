import './AgentiStockHero.css';

/*
  Ilustrasi hero Agentic Stock: cangkir kopi, kantong kopi, kotak pesanan.
  Semua animasi ada di AgentiStockHero.css (murni CSS, tanpa library).
*/
export default function AgentiStockHero() {
  return (
    <svg className="ags-hero" viewBox="0 60 776 680" role="img" aria-label="Cangkir kopi Agentic Stock dengan kantong kopi dan kotak pesanan">
      {/* latar lingkaran */}
      <circle cx="388" cy="432" r="262" fill="#ede3d6" />

      {/* uap */}
      <g className="ags-steam" fill="none" stroke="#d3c3b0" strokeWidth="6" strokeLinecap="round">
        <path className="ags-steam-1" d="M362 112 C376 128 350 142 360 158 C364 166 362 172 360 178" />
        <path className="ags-steam-2" d="M394 136 C408 150 384 168 392 184 C396 192 394 198 392 202" />
      </g>

      {/* bayangan cangkir */}
      <ellipse className="ags-shadow" cx="388" cy="657" rx="121" ry="11" fill="#d9cdbf" />

      {/* kantong kopi */}
      <g className="ags-bag">
        <path d="M82 450 H212 L221 602 H73 Z" fill="#3a221a" />
        <rect x="77" y="431" width="140" height="19" rx="3" fill="#2b1711" />
        <line x1="85" y1="466" x2="210" y2="466" stroke="#b27a52" strokeWidth="1.6" />
        <rect x="97" y="478" width="101" height="100" rx="16" fill="#f8f1e9" />
        <ellipse cx="147" cy="505" rx="11" ry="15" fill="#b27a52" transform="rotate(14 147 505)" />
        <text x="147" y="546" textAnchor="middle" fontSize="22" fill="#3a221a" className="ags-serif">Agentic</text>
        <text x="147" y="568" textAnchor="middle" fontSize="22" fontStyle="italic" fill="#b27a52" className="ags-serif">Stock</text>
      </g>

      {/* kotak */}
      <g className="ags-box">
        <path d="M548 527 L573 500 H722 L699 527 Z" fill="#cfa578" />
        <rect x="548" y="527" width="151" height="129" fill="#b88960" />
        <rect x="606" y="527" width="35" height="129" fill="#6b4a38" />
        <rect x="569" y="560" width="51" height="58" rx="7" fill="#f8f1e9" />
        <ellipse cx="594" cy="583" rx="6" ry="10" fill="#3a221a" transform="rotate(12 594 583)" />
        <line x1="578" y1="604" x2="611" y2="604" stroke="#b27a52" strokeWidth="2.6" strokeLinecap="round" />
      </g>

      {/* biji kopi melayang */}
      <g className="ags-bean ags-bean-1">
        <g transform="translate(237 318) rotate(-22)">
          <ellipse rx="19" ry="11" fill="#8b5a3c" />
          <path d="M-16 0 Q0 -5 16 0" fill="none" stroke="#f1e4d3" strokeWidth="2" strokeLinecap="round" />
        </g>
      </g>
      <g className="ags-bean ags-bean-2">
        <g transform="translate(560 357) rotate(24)">
          <ellipse rx="19" ry="11" fill="#8b5a3c" />
          <path d="M-16 0 Q0 -5 16 0" fill="none" stroke="#f1e4d3" strokeWidth="2" strokeLinecap="round" />
        </g>
      </g>

      {/* cangkir */}
      <g className="ags-cup">
        {/* badan */}
        <path d="M263 279 H514 L486 606 Q388 634 291 606 Z" fill="#f8f1e9" stroke="#e6d9c8" strokeWidth="2" strokeLinejoin="round" />
        {/* sleeve */}
        <path d="M271 358 Q388 376 507 358 L492 552 Q388 576 285 552 Z" fill="#6b4a38" />
        <path d="M272 375 Q388 387 505 375" fill="none" stroke="#c58a5e" strokeWidth="1.6" />
        {/* tutup */}
        <path d="M264 246 C264 216 300 207 388 207 C476 207 513 216 513 246 Z" fill="#3a221a" />
        <path d="M281 237 Q310 220 351 218" fill="none" stroke="#6b4a38" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="419" y="221" width="43" height="9" rx="4.5" fill="#1f110b" />
        <rect x="248" y="245" width="280" height="34" rx="17" fill="#2e1912" />

        {/* logo */}
        <g transform="translate(388 450)">
          <rect x="-50" y="-50" width="101" height="100" rx="23" fill="none" stroke="#f8f1e9" strokeWidth="4" />
          <g className="ags-logo-bean">
            <ellipse cx="-4" cy="1" rx="17" ry="27" fill="#f3ebe0" transform="rotate(22 -4 1)" />
            <path d="M-2 -22 C-14 -8 8 8 -6 24" fill="none" stroke="#6b4a38" strokeWidth="3.4" strokeLinecap="round" />
          </g>
          <g className="ags-arrow">
            <path d="M18.9 -27 A33 33 0 0 1 13.9 29.9" fill="none" stroke="#d9a56e" strokeWidth="4.4" strokeLinecap="round" />
            <polygon points="7.5,33 19.2,34 14,23" fill="#d9a56e" />
          </g>
        </g>
        <text x="388" y="527" textAnchor="middle" fontSize="26" fill="#f8f1e9" className="ags-serif">Agentic Stock</text>
      </g>
    </svg>
  );
}