import { useSearchParams } from 'react-router-dom';
import RestaurantCard from '../components/RestaurantCard';
import { CUISINES } from '../utils';
import { useRestaurants } from './hooks';
import { useGeo } from '../context';

export default function Explore() {
  const [sp, setSp] = useSearchParams(), { pos } = useGeo();
  const p = Object.fromEntries(sp), set = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); setSp(n, { replace: true }); };
  const { list, loading } = useRestaurants({ sort: 'rating', ...p });
  return (
    <div className="wrap section">
      <h2>{p.sort === 'popular' ? 'Popular Restaurants' : p.sort === 'rating' ? 'Top Rated' : 'Explore Restaurants & Cafes'}</h2>
      <div className="layout" style={{ gridTemplateColumns: 'minmax(240px,300px) 1fr' }}>
        <aside className="card" style={{ position: 'sticky', top: 84 }}>
          <div className="field"><label>Search</label><input placeholder="Name or cuisine" value={p.q || ''} onChange={(e) => set('q', e.target.value)} /></div>
          <div className="field"><label>Area</label><input placeholder="e.g. KK Nagar" value={p.area || ''} onChange={(e) => set('area', e.target.value)} /></div>
          <div className="field"><label>Cuisine</label><select value={p.cuisine || ''} onChange={(e) => set('cuisine', e.target.value)}><option value="">All</option>{CUISINES.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div className="field"><label>Type</label><select value={p.type || ''} onChange={(e) => set('type', e.target.value)}><option value="">Restaurants & Cafes</option><option value="restaurant">Restaurants</option><option value="cafe">Cafes</option></select></div>
          <div className="field"><label>Minimum rating</label><select value={p.minRating || ''} onChange={(e) => set('minRating', e.target.value)}><option value="">Any</option>{[4.5, 4, 3.5, 3].map((x) => <option key={x} value={x}>{x}+ ★</option>)}</select></div>
          <div className="field"><label>Price for two (max)</label><select value={p.maxPrice || ''} onChange={(e) => set('maxPrice', e.target.value)}><option value="">Any</option>{[300, 500, 800, 1200].map((x) => <option key={x} value={x}>Up to ₹{x}</option>)}</select></div>
          <div className="field"><label>Distance (max)</label><select disabled={!pos} value={p.maxDistance || ''} onChange={(e) => set('maxDistance', e.target.value)}><option value="">{pos ? 'Any' : 'Enable location'}</option>{[2, 5, 10, 25].map((x) => <option key={x} value={x}>Within {x} km</option>)}</select></div>
          <div className="field"><label>Sort by</label><select value={p.sort || 'rating'} onChange={(e) => set('sort', e.target.value)}><option value="rating">Rating</option><option value="distance">Distance</option><option value="popular">Popularity</option><option value="price">Price (low → high)</option></select></div>
          <button className="btn sm" onClick={() => setSp({})}>Reset filters</button>
        </aside>
        <div><p className="muted">{loading ? 'Loading…' : `${list.length} places found`}</p>
          <div className="grid g3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(270px,1fr))' }}>{list.map((r) => <RestaurantCard key={r._id} r={r} />)}</div>
          {!loading && !list.length && <div className="card">No restaurants match your filters.</div>}
        </div>
      </div>
    </div>
  );
}
