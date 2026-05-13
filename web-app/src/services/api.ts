import axios from 'axios';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8001';
export const api = axios.create({ baseURL: `${API_URL}/api`, timeout: 15000 });
api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem('auth.token');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});
export type CityDTO = { code: string; name: string; country: string; lat: number; lng: number; providersCount: number; aliases: string[]; };
export type ProviderDTO = { id: string; slug: string; name: string; city: string; address: string; description: string; ratingAvg: number; reviewsCount: number; priceFrom: number; isVerified: boolean; isOnline: boolean; lat: number; lng: number; distance?: number; eta?: number; };
export const listCities = async () => (await api.get<CityDTO[]>('/cities')).data;
export const listProviders = async (p: { lat: number; lng: number; radius?: number; city?: string; q?: string }) =>
  (await api.get<{ providers: ProviderDTO[]; total: number }>('/marketplace/providers', { params: p })).data;
export const login = async (email: string, password: string) =>
  (await api.post('/auth/login', { email, password })).data as { accessToken: string; user: any };
export const register = async (b: { email: string; password: string; name: string; role: 'user' | 'provider' }) =>
  (await api.post('/auth/register', b)).data as { accessToken: string; user: any };
