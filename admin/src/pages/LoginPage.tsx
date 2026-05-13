import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminLogin } from '../services/api';

export default function LoginPage() {
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null); setLoading(true);
    try {
      const r = await adminLogin(email, password);
      if (r.user.role !== 'admin') throw new Error('Admin role required');
      localStorage.setItem('admin.token', r.accessToken);
      localStorage.setItem('admin.user', JSON.stringify(r.user));
      nav('/dashboard', { replace: true });
    } catch (e: any) {
      setErr(e?.response?.data?.message || e.message || 'Login failed');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0b0b0b' }}>
      <form data-testid="admin-login-form" onSubmit={onSubmit} style={{ width: 380, padding: 32, background: '#fff', borderRadius: 12 }}>
        <h1 style={{ fontSize: 22, marginBottom: 4 }}>Admin Console</h1>
        <p style={{ color: '#666', fontSize: 13, marginBottom: 24 }}>Restricted area</p>
        <input data-testid="admin-email-input" type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} />
        <input data-testid="admin-password-input" type="password" required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} style={inputStyle} />
        {err && <p style={{ color: '#c00', fontSize: 13, marginBottom: 12 }}>{err}</p>}
        <button data-testid="admin-submit-button" type="submit" disabled={loading} style={btnStyle}>{loading ? '...' : 'Sign in'}</button>
      </form>
    </div>
  );
}
const inputStyle: React.CSSProperties = { width: '100%', padding: 12, marginBottom: 12, border: '1px solid #ddd', borderRadius: 8, fontSize: 14 };
const btnStyle: React.CSSProperties = { width: '100%', padding: 12, background: '#0b0b0b', color: '#fff', border: 0, borderRadius: 8, cursor: 'pointer', fontWeight: 600 };
