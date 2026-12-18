import { useState } from 'react';
import { Link } from 'react-router-dom';
import RestaurantCard from '../components/RestaurantCard';
import { useGeo } from '../context';
import { useRestaurants } from './hooks';

export default function Nearby() {
  const { status, locate, pos, distFromMadurai } = useGeo(), [type, setType] = useState('');
  const { list, loading } = useRestaurants({ sort: 'distance', type, limit: 30 });
  return (
    <div className="wrap section">
      <div className="row between"><h2>Nearby Restaurants & Cafes</h2><Link className="btn sm" to="/map">🗺️ Open map</Link></div>
      {status === 'loading' && <div className="alert">📡 Getting your location… please allow location access.</div>}
      {(status === 'denied' || status === 'unsupported') && <div className="alert bad">Location access is blocked, so we’re showing distances from Madurai city centre. <button className="btn sm" onClick={locate}>Allow location</button></div>}
      {status === 'granted' && <div className="alert ok">📍 Using your live location{distFromMadurai > 40 ? ` — you are about ${distFromMadurai} km from Madurai; distances show the road trip to each place.` : '.'}</div>}
      <div className="chips" style={{ margin: '12px 0 20px' }}>{[['', 'All'], ['restaurant', '🍽️ Restaurants'], ['cafe', '☕ Cafes']].map(([v, l]) => <span key={v} className={'chip ' + (type === v ? 'on' : '')} onClick={() => setType(v)}>{l}</span>)}</div>
      {loading && <p className="muted">Finding places near you…</p>}
      <div className="grid g3">{list.map((r) => <RestaurantCard key={r._id} r={r} />)}</div>
    </div>
  );
}
