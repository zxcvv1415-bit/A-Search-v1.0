import { Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';

function isAdmin() {
  try {
    const u = JSON.parse(localStorage.getItem('admin.user') || 'null');
    return u?.role === 'admin';
  } catch { return false; }
}
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to={isAdmin() ? '/dashboard' : '/login'} replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/dashboard" element={isAdmin() ? <DashboardPage /> : <Navigate to="/login" replace />} />
    </Routes>
  );
}
