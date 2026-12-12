import { useEffect, useState } from 'react';
import './AgentiSplash.css';

// Lama layar pembuka tampil (ms). Kalau diubah, samakan --sp-dur di AgentiSplash.css.
const DURATION = 2800;
const FADE_OUT = 600;

export default function AgentiSplash({ onDone }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wait = reduce ? 600 : DURATION;
    const t1 = setTimeout(() => setLeaving(true), wait);
    const t2 = setTimeout(() => onDone?.(), wait + FADE_OUT);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onDone]);

  return (
    <div className={`sp-root ${leaving ? 'is-leaving' : ''}`} role="status" aria-label="Memuat Agentic Stock">
      <div className="sp-center">
        <div className="sp-lockup">
          <svg className="sp-logo" width="96" height="96" viewBox="0 0 96 96" aria-hidden="true">
            <rect width="96" height="96" rx="26" fill="#3a221a" />
            <g transform="rotate(22 50 48)">
              <ellipse cx="50" cy="48" rx="15" ry="24" fill="#f1e9de" />
              <path d="M50 25 C 40 38, 60 54, 50 71" fill="none" stroke="#3a221a" strokeWidth="3.6" strokeLinecap="round" />
            </g>
            <g transform="translate(48 48)">
              <g className="sp-orbit">
                <path d="M-21.2 25.3 A33 33 0 0 1 -11.3 -31" fill="none" stroke="#d9a56e" strokeWidth="4" strokeLinecap="round" />
                <polygon points="-4.4,-33.6 -10.6,-24.4 -15.6,-36.4" fill="#d9a56e" />
              </g>
            </g>
          </svg>
          <div className="sp-text">
            <div className="sp-name"><span className="sp-name-a">Agentic</span>{" "}<em>Stock</em></div>
            <div className="sp-tag">restock kebutuhan coffee shop</div>
          </div>
        </div>
        <div className="sp-progress" aria-hidden="true"><span></span></div>
      </div>
    </div>
  );
}