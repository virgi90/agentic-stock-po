import { useState } from 'react';
import './App.css';
import loginArt from './assets/login-art.jpg';
import AgentiSplash from './AgentiSplash';
import LandingPage from './LandingPage';
import Dashboard from './Dashboard';

const SESSION_KEY = 'agentic-stock-user';
const TOKEN_KEY = 'agentic-stock-token';
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

/* ---------- Ilustrasi kecil ---------- */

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

/* ---------- Halaman login ---------- */

function LoginScreen({ onLogin, onBack }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const response = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Login gagal.');
      onLogin(data.username, data.token);
    } catch (err) {
      setError(err.message || 'Tidak bisa terhubung ke backend.');
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-art">
        <img
          className="login-art-img"
          src={loginArt}
          alt="Agentic Stock. Biar barista fokus menyeduh, stok biar kami yang jaga. Bahan baku aman terpantau penuh, pesanan supplier beres seketika."
        />
        <svg className="milk-edge" viewBox="0 0 40 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M40 0 V100 H12 C24 88 4 76 12 62 C22 46 2 34 12 20 C18 10 8 4 12 0 Z" />
        </svg>
      </section>

      <section className="login-side">
        <form className="login-form" onSubmit={handleSubmit}>
          {onBack && (
            <button type="button" className="login-back" onClick={onBack}>
              &larr; Kembali ke beranda
            </button>
          )}

          <div className="login-mobile-brand">
            <CoffeeBean size={18} rotate={20} tone="mid" />
            <span>Agentic Stock</span>
          </div>

          <h1>Selamat datang kembali</h1>
          <p className="login-lead">Masuk untuk melihat stok dan pesanan yang menunggu keputusan.</p>

          {error && (
            <div className="notice notice-error inline" role="alert">
              {error}
            </div>
          )}

          <label className="field">
            <span>Username</span>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoFocus
              required
            />
          </label>

          <label className="field">
            <span>Kata sandi</span>
            <div className="field-password">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="field-toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-pressed={showPassword}
              >
                {showPassword ? 'Sembunyikan' : 'Tampilkan'}
              </button>
            </div>
          </label>

          <button type="submit" className="btn btn-primary btn-wide" disabled={submitting}>
            {submitting ? (
              <>
                <span className="spinner" aria-hidden="true" />
                Memeriksa...
              </>
            ) : (
              'Masuk'
            )}
          </button>

          <p className="login-hint">Gunakan akun demo yang tercantum pada README proyek.</p>
        </form>
      </section>
    </main>
  );
}

/* ---------- Pintu masuk ---------- */

function App() {
  const [user, setUser] = useState(() => sessionStorage.getItem(SESSION_KEY));
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY));
  const [booting, setBooting] = useState(true); // layar pembuka
  const [showLogin, setShowLogin] = useState(false); // false = tampilkan halaman depan

  const handleLogin = (name, authToken) => {
    sessionStorage.setItem(SESSION_KEY, name);
    sessionStorage.setItem(TOKEN_KEY, authToken);
    setUser(name);
    setToken(authToken);
  };

  const handleLogout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setToken(null);
  };

  return (
    <>
      {user ? (
        <Dashboard user={user} token={token} onLogout={handleLogout} />
      ) : showLogin ? (
        <LoginScreen
          onLogin={handleLogin}
          onBack={() => {
            setShowLogin(false);
            window.scrollTo(0, 0);
          }}
        />
      ) : (
        <LandingPage
          onEnter={() => {
            setShowLogin(true);
            window.scrollTo(0, 0);
          }}
        />
      )}
      {booting && <AgentiSplash onDone={() => setBooting(false)} />}
    </>
  );
}

export default App;