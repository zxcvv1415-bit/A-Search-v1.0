import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { login } from '../services/api';

export default function LoginPage() {
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setErr(null);
    try {
      const r = await login(email, password);
      localStorage.setItem('auth.token', r.accessToken);
      localStorage.setItem('auth.user', JSON.stringify(r.user));
      nav('/search', { replace: true });
    } catch (e: any) {
      setErr(e?.response?.data?.message || 'Login failed');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: '#fafafa' }}>
      <form data-testid="login-form" onSubmit={onSubmit} style={{ width: 360, background: '#fff', padding: 32, borderRadius: 12, boxShadow: '0 4px 24px rgba(0,0,0,.06)' }}>
        <h1 style={{ marginBottom: 4, fontSize: 24 }}>Welcome back</h1>
        <p style={{ marginBottom: 24, color: '#666', fontSize: 14 }}>Sign in to Auto Search</p>
        <input data-testid="login-email-input" type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} />
        <input data-testid="login-password-input" type="password" required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} style={inputStyle} />
        {err && <p style={{ color: '#c00', fontSize: 13, marginBottom: 12 }}>{err}</p>}
        <button data-testid="login-submit-button" type="submit" disabled={loading} style={btnStyle}>{loading ? '...' : 'Sign in'}</button>
        <p style={{ marginTop: 16, fontSize: 13, textAlign: 'center' }}>No account? <Link to="/register">Create one</Link></p>
      </form>
    </div>
  );
}
const inputStyle: React.CSSProperties = { width: '100%', padding: 12, marginBottom: 12, border: '1px solid #e1e1e1', borderRadius: 8, fontSize: 14 };
const btnStyle: React.CSSProperties = { width: '100%', padding: 12, background: '#0b0b0b', color: '#fff', border: 0, borderRadius: 8, cursor: 'pointer', fontWeight: 600 };
