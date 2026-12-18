import jwt from 'jsonwebtoken';
import { User, ActivityLog } from './models.js';

export const httpErr = (status, message) => Object.assign(new Error(message), { status });
export const log = (type, actor, action, detail = '') => ActivityLog.create({ type, actor, action, detail }).catch(() => {});
export const ACTIVE = ['pending', 'confirmed', 'checked-in'];

export const km = (la1, lo1, la2, lo2) => {
  const R = 6371, rad = (x) => (x * Math.PI) / 180;
  const a = Math.sin(rad(la2 - la1) / 2) ** 2 + Math.cos(rad(la1)) * Math.cos(rad(la2)) * Math.sin(rad(lo2 - lo1) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
};
export const nowIST = () => {
  const s = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }); // "YYYY-MM-DD HH:mm:ss"
  return { date: s.slice(0, 10), time: s.slice(11, 16) };
};
export const genSlots = (open = '11:00', close = '22:00', step = 60) => {
  const toM = (t) => +t.slice(0, 2) * 60 + +t.slice(3, 5), out = [];
  for (let m = toM(open); m <= toM(close) - step; m += step) out.push(String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'));
  return out;
};
export const orderCode = () => 'OD' + Math.floor(100000 + Math.random() * 900000);
export const bookingCode = () => 'RD' + Math.floor(100000 + Math.random() * 900000);

export const auth = (...roles) => async (req, res, next) => {
  try {
    const { id } = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), process.env.JWT_SECRET);
    const u = await User.findById(id);
    if (!u || u.status !== 'active') return res.status(401).json({ message: 'Account is not active' });
    if (roles.length && !roles.includes(u.role)) return res.status(403).json({ message: 'Access denied for your role' });
    req.user = u; next();
  } catch { res.status(401).json({ message: 'Please login again' }); }
};
