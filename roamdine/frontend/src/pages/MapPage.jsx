import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import axios from 'axios';
import { pin, meIcon } from '../components/MapBits';
import { useGeo } from '../context';
import { useRestaurants } from './hooks';
import { dirLink, eta, kmBetween } from '../utils';

const Fit = ({ pts }) => { const m = useMap(); useEffect(() => { if (pts.length > 1) m.fitBounds(pts, { padding: [40, 40] }); else if (pts.length) m.setView(pts[0], 14); }, [JSON.stringify(pts)]); return null; };

export default function MapPage() {
  const [sp] = useSearchParams(), { origin, pos, status } = useGeo(), { list } = useRestaurants({ sort: 'distance' });
  const [q, setQ] = useState(''), [dest, setDest] = useState(null), [route, setRoute] = useState(null), [msg, setMsg] = useState(''), [routeMode, setRouteMode] = useState(!!sp.get('route')), [type, setType] = useState('');
  const shown = list.filter((r) => (!type || r.type === type) && (!q || (r.name + r.cuisine.join(' ')).toLowerCase().includes(q.toLowerCase())));

  const along = useMemo(() => {
    if (!route) return [];
    return shown.map((r) => { const [lo, la] = r.location.coordinates; return { ...r, off: Math.min(...route.coords.map(([a, b]) => kmBetween(la, lo, a, b))) }; }).filter((r) => r.off <= 1.5).sort((a, b) => a.off - b.off);
  }, [route, shown.length, type, q]);

  const findRoute = async (text) => {
    setMsg('Searching route…'); setRoute(null);
    try {
      const g = await axios.get('https://nominatim.openstreetmap.org/search', { params: { q: text, format: 'json', limit: 1, countrycodes: 'in' } });
      if (!g.data[0]) return setMsg('Destination not found. Try a more specific place name.');
      await drawRoute({ lat: +g.data[0].lat, lng: +g.data[0].lon, name: g.data[0].display_name.split(',').slice(0, 2).join(',') });
    } catch { setMsg('Could not fetch route right now. Please try again.'); }
  };
  const drawRoute = async (d) => {
    setDest(d); setMsg('');
    try {
      const { data } = await axios.get(`https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${d.lng},${d.lat}`, { params: { overview: 'full', geometries: 'geojson' } });
      const rt = data.routes[0]; setRoute({ coords: rt.geometry.coordinates.map(([lo, la]) => [la, lo]), km: (rt.distance / 1000).toFixed(1), min: Math.round(rt.duration / 60) });
    } catch { setMsg('Could not fetch route right now. Please try again.'); }
  };
  const showRoute = (r) => drawRoute({ lat: r.location.coordinates[1], lng: r.location.coordinates[0], name: r.name });
  const pts = route ? route.coords : shown.slice(0, 12).map((r) => [r.location.coordinates[1], r.location.coordinates[0]]).concat([[origin.lat, origin.lng]]);

  return (
    <div className="wrap section">
      <h2>Map & Route Search</h2>
      <div className="row" style={{ marginBottom: 14 }}>
        <input style={{ maxWidth: 280 }} placeholder="Search restaurant on map…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select style={{ width: 150 }} value={type} onChange={(e) => setType(e.target.value)}><option value="">All</option><option value="restaurant">Restaurants</option><option value="cafe">Cafes</option></select>
        <button className={'btn ' + (routeMode ? 'dark' : '')} onClick={() => setRouteMode(!routeMode)}>🛣️ Search along route</button>
        {status !== 'granted' && <span className="badge">Showing Madurai centre — allow location for accuracy</span>}
      </div>
      {routeMode && <div className="card" style={{ marginBottom: 14 }}>
        <label>Where are you going? (restaurants within 1.5 km of your route are shown)</label>
        <div className="row"><input className="grow" placeholder="e.g. Madurai Airport, Meenakshi Amman Temple…" onKeyDown={(e) => e.key === 'Enter' && findRoute(e.target.value)} id="dest" /><button className="btn dark" onClick={() => findRoute(document.getElementById('dest').value)}>Find route</button></div>
        {msg && <div className="alert">{msg}</div>}
        {route && <p style={{ margin: '10px 0 0' }}>🚗 <b>{route.km} km</b> • {eta(route.min)} to <b>{dest?.name}</b> — <b>{along.length}</b> places along the way.</p>}
      </div>}
      <div className="layout" style={{ gridTemplateColumns: 'minmax(0,2fr) minmax(260px,1fr)' }}>
        <div className="mapbox"><MapContainer center={[origin.lat, origin.lng]} zoom={13} style={{ height: '100%' }}>
          <TileLayer attribution="© OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <Fit pts={pts} />
          <Marker position={[origin.lat, origin.lng]} icon={meIcon}><Popup>{pos ? 'You are here' : 'Madurai centre (default)'}</Popup></Marker>
          {dest && <Marker position={[dest.lat, dest.lng]} icon={pin('🏁')}><Popup>{dest.name}</Popup></Marker>}
          {route && <Polyline positions={route.coords} pathOptions={{ color: '#b08d3c', weight: 5 }} />}
          {(route ? along : shown).map((r) => (
            <Marker key={r._id} position={[r.location.coordinates[1], r.location.coordinates[0]]} icon={pin(r.type === 'cafe' ? '☕' : '🍽️')}>
              <Popup><b>{r.name}</b><br />★ {r.rating} • {r.cuisine.join(', ')}<br />📍 {r.distanceKm} km • 🚗 {eta(r.etaMin)}<br />
                <div className="row" style={{ marginTop: 6, gap: 6 }}><Link className="btn sm dark" to={`/restaurant/${r._id}`}>Details & Book</Link><a className="btn sm" target="_blank" rel="noreferrer" href={dirLink(r, pos)}>Directions</a><button className="btn sm" onClick={() => showRoute(r)}>Show route</button></div></Popup>
            </Marker>))}
        </MapContainer></div>
        <div style={{ maxHeight: 620, overflow: 'auto', display: 'grid', gap: 10, alignContent: 'start' }}>
          {(route ? along : shown).map((r) => (
            <Link key={r._id} to={`/restaurant/${r._id}`} className="card" style={{ padding: 14 }}>
              <b>{r.name}</b> <span className="stars">★ {r.rating}</span><div className="muted" style={{ fontSize: '.82rem' }}>{r.cuisine.join(' • ')}</div>
              <div style={{ fontSize: '.85rem' }}>📍 {r.distanceKm} km • 🚗 {eta(r.etaMin)}{r.off != null && <> • <span className="badge">{r.off.toFixed(1)} km off route</span></>}</div>
            </Link>))}
        </div>
      </div>
    </div>
  );
}
