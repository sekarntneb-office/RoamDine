import axios from 'axios';
export const MADURAI = { lat: 9.9252, lng: 78.1198 };
export const CUISINES = ['South Indian', 'Indian', 'Chinese', 'Italian', 'Fast Food', 'Biryani', 'Continental', 'Cafe', 'Desserts'];
export const FACILITIES = ['AC', 'Wi-Fi', 'Parking', 'Valet Parking', 'Outdoor Seating', 'Family Seating', 'Live Music', 'Bar Lounge', 'Private Dining', 'Kids Zone', 'Pet Friendly', 'Takeaway', 'Power Outlets'];
export const today = () => new Date().toLocaleDateString('sv-SE');
export const fmtTime = (t) => { if (!t) return ''; const [h, m] = t.split(':'); const H = +h; return `${H % 12 || 12}:${m} ${H >= 12 ? 'PM' : 'AM'}`; };
export const fmtDate = (d) => (d ? new Date(d + (d.length === 10 ? 'T00:00:00' : '')).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '');
export const eta = (m) => (m == null ? '' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`);
export const kmBetween = (a, b, c, d) => { const r = (x) => (x * Math.PI) / 180, A = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(A)); };
export const dirLink = (r, o) => `https://www.google.com/maps/dir/?api=1${o ? `&origin=${o.lat},${o.lng}` : ''}&destination=${r.location.coordinates[1]},${r.location.coordinates[0]}&travelmode=driving`;

// Real road distance + travel time via OSRM public demo server (falls back to backend's straight-line estimate)
export async function withRoadEta(origin, list) {
  if (!list.length || !origin) return list;
  try {
    const coords = [[origin.lng, origin.lat], ...list.map((r) => r.location.coordinates)].map((c) => c.join(',')).join(';');
    const { data } = await axios.get(`https://router.project-osrm.org/table/v1/driving/${coords}`, { params: { sources: 0, annotations: 'duration,distance' }, timeout: 7000 });
    if (data.code !== 'Ok') return list;
    return list.map((r, i) => ({ ...r, distanceKm: +(data.distances[0][i + 1] / 1000).toFixed(1), etaMin: Math.max(1, Math.round(data.durations[0][i + 1] / 60)), road: true }));
  } catch { return list; }
}

// Built-in image library (real photos) owners can pick from
import { PHOTOS } from './photos';
const L = (id, label) => ({ id, label, images: PHOTOS[id] });
export const LIB_GROUPS = [L('tn-meals', 'South Indian restaurant'), L('tn-cafe', 'Tamil Nadu cafe'), L('in-curry', 'Indian restaurant'), L('cn', 'Indo-Chinese'), L('it', 'Italian (Indian style)'), L('ff', 'Fast food (Indian style)')];
