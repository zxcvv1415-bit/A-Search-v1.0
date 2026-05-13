import axios from 'axios';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8001';
export const api = axios.create({ baseURL: `${API_URL}/api`, timeout: 15000 });
api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem('admin.token');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});
export const adminLogin = async (email: string, password: string) =>
  (await api.post('/auth/login', { email, password })).data as { accessToken: string; user: { role: string } };
export const listCitiesAdmin = async () => (await api.get('/cities')).data as Array<{ code: string; name: string; country: string; providersCount: number }>;
export const listProvidersAdmin = async (city?: string) =>
  (await api.get('/marketplace/providers', { params: { lat: 52.52, lng: 13.4, radius: 200, city, limit: 100 } })).data;
