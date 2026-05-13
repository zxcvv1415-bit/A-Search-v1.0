import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8001';

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 15000,
});

// Attach JWT from AsyncStorage on every request
api.interceptors.request.use(async (cfg) => {
  const token = await AsyncStorage.getItem('auth.token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// Types
export type CityDTO = {
  code: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  timezone: string;
  currency: string;
  providersCount: number;
  aliases: string[];
};

export type ProviderDTO = {
  id: string;
  slug: string;
  name: string;
  city: string;
  address: string;
  description: string;
  ratingAvg: number;
  reviewsCount: number;
  priceFrom: number;
  isVerified: boolean;
  isOnline: boolean;
  serviceIds: string[];
  lat: number;
  lng: number;
  distance?: number;
  eta?: number;
  score?: number;
};

export type UserDTO = {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'provider' | 'admin';
};

// Auth
export async function login(email: string, password: string) {
  const { data } = await api.post('/auth/login', { email, password });
  return data as { accessToken: string; user: UserDTO };
}

export async function register(email: string, password: string, name: string, role: 'user' | 'provider') {
  const { data } = await api.post('/auth/register', { email, password, name, role });
  return data as { accessToken: string; user: UserDTO };
}

export async function getMe() {
  const { data } = await api.get('/auth/me');
  return data as UserDTO;
}

export async function forgotPassword(email: string) {
  const { data } = await api.post('/auth/forgot-password', { email });
  return data;
}

// Cities
export async function listCities() {
  const { data } = await api.get('/cities');
  return data as CityDTO[];
}

// Providers
export async function listProviders(params: {
  lat: number; lng: number; radius?: number; city?: string; q?: string; limit?: number;
}) {
  const { data } = await api.get('/marketplace/providers', { params });
  return data as { providers: ProviderDTO[]; total: number };
}
