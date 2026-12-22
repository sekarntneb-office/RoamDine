import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import RestaurantCard from '../components/RestaurantCard';
import Photo from '../components/Photo';
import { CATEGORY_PHOTOS } from '../photos';
import { useRestaurants } from './hooks';

const CATS = [['Indian', 'indian'], ['Chinese', 'chinese'], ['Italian', 'italian'], ['Fast Food', 'fastfood'], ['South Indian', 'southindian']];
export default function Home() {
  const nav = useNavigate(), [hq, setHq] = useState(''), [f, setF] = useState({ area: '', q: '', cuisine: '' });
  const [ft, setFt] = useState(''), { list, loading } = useRestaurants({ sort: 'rating', limit: 6, type: ft });
  const go = (p) => nav('/explore?' + new URLSearchParams(Object.fromEntries(Object.entries(p).filter(([, v]) => v))));
  return (<>
    <div className="wrap">
      <section className="hero"><div className="in">
        <h1>Discover Restaurants Near You</h1>
        <p>Find the best restaurants & cafes in Madurai, see live table availability and book your seat in seconds.</p>
        <div className="searchbar"><input placeholder="Search restaurant, cuisine or dish…" value={hq} onChange={(e) => setHq(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go({ q: hq })} /><button className="btn dark" onClick={() => go({ q: hq })}>Search</button></div>
        <div style={{ marginTop: 18 }}><Link className="btn gold" to="/explore">Explore Restaurants</Link></div>
      </div></section>

      <section className="section"><div className="card">
        <h3>Find your table</h3>
        <div className="grid g4" style={{ alignItems: 'end' }}>
          <div><label>Location</label><input placeholder="e.g. Anna Nagar" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} /></div>
          <div><label>Restaurant name</label><input placeholder="Restaurant name" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></div>
          <div><label>Cuisine type</label><select value={f.cuisine} onChange={(e) => setF({ ...f, cuisine: e.target.value })}><option value="">Any cuisine</option>{['South Indian', 'Indian', 'Chinese', 'Italian', 'Fast Food', 'Biryani', 'Continental', 'Cafe'].map((c) => <option key={c}>{c}</option>)}</select></div>
          <button className="btn dark" onClick={() => go(f)}>🔍 Search</button>
        </div></div>
      </section>

      <section><h2>Popular Categories</h2>
        <div className="cats">{CATS.map(([c, e]) => <div key={c} className="cat" onClick={() => go({ cuisine: c })}><div className="catimg"><Photo src={CATEGORY_PHOTOS[e]} alt={c} /></div>{c}</div>)}</div>
      </section>

      <section className="section"><div className="row between"><h2>Featured Restaurants & Cafes</h2><div className="row"><div className="chips">{[['', 'All'], ['restaurant', '🍽️ Restaurants'], ['cafe', '☕ Cafes']].map(([v, l]) => <span key={v} className={'chip ' + (ft === v ? 'on' : '')} onClick={() => setFt(v)}>{l}</span>)}</div><Link className="btn sm" to="/explore">View all →</Link></div></div></section>
      <div className="grid g3">{list.slice(0, 6).map((r) => <RestaurantCard key={r._id} r={r} />)}</div>
      {loading ? (
        <p className="muted">Loading restaurants</p>
      ) : !list.length ? (
        <p className="muted">No restaurants found in Madurai.</p>
      ) : null}
      <section className="section"><h2>Why RoamDine?</h2>
        <div className="grid g2">{[['📍', 'Find nearby restaurants', 'We use your live location to show the closest places with distance and travel time.'], ['🪑', 'Easy table booking', 'Pick date, time and guests, then choose your exact table from the seating blueprint.'], ['⚡', 'Real-time availability', 'See free slots, menu, desserts, soft drinks and fresh juices before you go.']].map(([i, t, d]) => <div key={t} className="card feature"><div className="ic">{i}</div><div><h3>{t}</h3><span className="muted">{d}</span></div></div>)}</div>
      </section>
    </div></>);
}
