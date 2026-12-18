import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import api from './api';
import { MADURAI, kmBetween } from './utils';

const AuthCtx = createContext(), GeoCtx = createContext();
export const useAuth = () => useContext(AuthCtx);
export const useGeo = () => useContext(GeoCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null), [ready, setReady] = useState(false);
  useEffect(() => {
    if (!localStorage.getItem('token')) return setReady(true);
    api.get('/auth/me').then((r) => setUser(r.data.user)).catch(() => localStorage.removeItem('token')).finally(() => setReady(true));
  }, []);
  const login = (d) => { localStorage.setItem('token', d.token); setUser(d.user); };
  const logout = () => { localStorage.removeItem('token'); setUser(null); };
  const toggleFav = async (id) => { const { data } = await api.post(`/restaurants/${id}/favourite`); setUser((u) => ({ ...u, favourites: data.favourites })); };
  return <AuthCtx.Provider value={{ user, setUser, ready, login, logout, toggleFav }}>{children}</AuthCtx.Provider>;
}

export function GeoProvider({ children }) {
  const [pos, setPos] = useState(null), [status, setStatus] = useState('idle'); // idle | loading | granted | denied | unsupported
  const locate = useCallback(() => {
    if (!navigator.geolocation) return setStatus('unsupported');
    setStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (p) => { setPos({ lat: p.coords.latitude, lng: p.coords.longitude }); setStatus('granted'); },
      () => setStatus('denied'), { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  }, []);
  useEffect(() => { locate(); }, [locate]);
  const origin = useMemo(() => pos || MADURAI, [pos]);
  const distFromMadurai = pos ? Math.round(kmBetween(pos.lat, pos.lng, MADURAI.lat, MADURAI.lng)) : 0;
  return <GeoCtx.Provider value={{ pos, origin, status, locate, distFromMadurai }}>{children}</GeoCtx.Provider>;
}
