import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { register } from '../services/api';

export default function RegisterPage() {
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'user' as 'user' | 'provider' });
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setErr(null);
    try {
      const r = await register(form);
      localStorage.setItem('auth.token', r.accessToken);
      localStorage.setItem('auth.user', JSON.stringify(r.user));
      nav('/search', { replace: true });
    } catch (e: any) {
      setErr(e?.response?.data?.message || 'Registration failed');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: '#fafafa' }}>
      <form data-testid="register-form" onSubmit={onSubmit} style={{ width: 380, background: '#fff', padding: 32, borderRadius: 12, boxShadow: '0 4px 24px rgba(0,0,0,.06)' }}>
        <h1 style={{ marginBottom: 4, fontSize: 24 }}>Create account</h1>
        <p style={{ marginBottom: 24, color: '#666', fontSize: 14 }}>Sign up to Auto Search</p>
        <input data-testid="register-name-input" required placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={inputStyle} />
        <input data-testid="register-email-input" type="email" required placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={inputStyle} />
        <input data-testid="register-password-input" type="password" required minLength={6} placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} style={inputStyle} />
        <select data-testid="register-role-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as any })} style={inputStyle}>
          <option value="user">I want to inspect a car (user)</option>
          <option value="provider">I'm a workshop / inspector (provider)</option>
        </select>
        {err && <p style={{ color: '#c00', fontSize: 13, marginBottom: 12 }}>{err}</p>}
        <button data-testid="register-submit-button" disabled={loading} style={btnStyle}>{loading ? '...' : 'Sign up'}</button>
        <p style={{ marginTop: 16, fontSize: 13, textAlign: 'center' }}>Have an account? <Link to="/login">Sign in</Link></p>
      </form>
    </div>
  );
}
const inputStyle: React.CSSProperties = { width: '100%', padding: 12, marginBottom: 12, border: '1px solid #e1e1e1', borderRadius: 8, fontSize: 14 };
const btnStyle: React.CSSProperties = { width: '100%', padding: 12, background: '#0b0b0b', color: '#fff', border: 0, borderRadius: 8, cursor: 'pointer', fontWeight: 600 };
