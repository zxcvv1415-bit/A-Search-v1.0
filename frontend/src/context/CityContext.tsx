import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as API from '../services/api';

type CityState = {
  city: API.CityDTO | null;
  setCity: (c: API.CityDTO) => Promise<void>;
};

const CityCtx = createContext<CityState | null>(null);

export function CityProvider({ children }: { children: React.ReactNode }) {
  const [city, setCityState] = useState<API.CityDTO | null>(null);

  useEffect(() => {
    AsyncStorage.getItem('city.selected').then((s) => {
      if (s) setCityState(JSON.parse(s));
    });
  }, []);

  const setCity = async (c: API.CityDTO) => {
    await AsyncStorage.setItem('city.selected', JSON.stringify(c));
    setCityState(c);
  };

  return <CityCtx.Provider value={{ city, setCity }}>{children}</CityCtx.Provider>;
}

export function useCity() {
  const ctx = useContext(CityCtx);
  if (!ctx) throw new Error('useCity must be used within CityProvider');
  return ctx;
}
