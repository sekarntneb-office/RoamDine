import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context';
import { eta } from '../utils';
import MenuModal from './MenuModal';
import Photo from './Photo';

export default function RestaurantCard({ r }) {
  const { user, toggleFav } = useAuth(), fav = user?.favourites?.includes(r._id), [menu, setMenu] = useState(false);
  return (
    <div className="card rc">
      <div className="imgwrap">
        <Photo src={r.images?.[0]} alt={r.name} />
        <span className="badge tag">{r.type === 'cafe' ? '☕ Cafe' : '🍽️ Restaurant'}</span>
        {user?.role === 'customer' && <button className="heart" title="Save" onClick={() => toggleFav(r._id)}>{fav ? '❤️' : '🤍'}</button>}
      </div>
      <div className="body">
        <div className="row between"><h3>{r.name}</h3><span className="stars">★ {r.rating?.toFixed?.(1) ?? r.rating}</span></div>
        <div className="muted" style={{ fontSize: '.85rem' }}>{r.cuisine?.join(' • ')} • ₹{r.priceForTwo} for two</div>
        {r.distanceKm != null && <div style={{ fontSize: '.88rem' }}>📍 <b>{r.distanceKm} km</b> • 🚗 {eta(r.etaMin)} {r.road ? '' : <span className="muted">(approx)</span>}</div>}
        <div className="row" style={{ marginTop: 'auto', paddingTop: 8 }}>
          <Link className="btn dark sm" to={`/restaurant/${r._id}`}>View Details</Link>
          {r._id !== 'x' && <button className="btn sm" onClick={() => setMenu(true)}>🍴 Menu</button>}
        </div>
      </div>
      {menu && <MenuModal id={r._id} name={r.name} onClose={() => setMenu(false)} />}
    </div>
  );
}
