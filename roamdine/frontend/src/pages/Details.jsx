import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import api, { err } from '../api';
import { useAuth, useGeo } from '../context';
import { Msg } from '../components/ui';
import Photo from '../components/Photo';
import MenuOrder from '../components/MenuOrder';
import { dirLink, eta, fmtTime, today, withRoadEta } from '../utils';

const MENU_TABS = [['Food', '🍽️'], ['Desserts', '🍨'], ['Soft Drinks', '🥤'], ['Fresh Juice', '🍹']];

function BookingPanel({ r }) {
  const { user } = useAuth(), nav = useNavigate(), loc = useLocation();
  const [date, setDate] = useState(today()), [guests, setGuests] = useState(2), [time, setTime] = useState(''), [av, setAv] = useState({ slots: [], tables: [] });
  const [table, setTable] = useState(null), [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', couponCode: '' }), [m, setM] = useState(null), [busy, setBusy] = useState(false);
  useEffect(() => {
    setTable(null);
    api.get(`/restaurants/${r._id}/availability`, { params: { date, time, guests } }).then((x) => {
      setAv(x.data); if (time && !x.data.slots.find((s) => s.time === time && s.available)) setTime('');
    }).catch((e) => setM(err(e)));
  }, [r._id, date, time, guests]);
  useEffect(() => { if (user) setForm((f) => ({ ...f, name: f.name || user.name, phone: f.phone || user.phone || '' })); }, [user]);

  const book = async () => {
    if (!user) return nav('/login', { state: { from: loc.pathname } });
    if (user.role !== 'customer') return setM('Please login with a customer account to book.');
    setBusy(true); setM(null);
    try { const { data } = await api.post('/bookings', { restaurant: r._id, table: table._id, date, time, guests, ...form }); nav('/booking/' + data._id); }
    catch (e) { setM(err(e)); setTime(''); } finally { setBusy(false); }
  };
  return (
    <div className="card" id="book" style={{ position: 'sticky', top: 84 }}>
      <h3>Book a Table</h3>
      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="field"><label>Date</label><input type="date" min={today()} value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div className="field"><label>Members</label><select value={guests} onChange={(e) => setGuests(+e.target.value)}>{Array.from({ length: 12 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} {n === 1 ? 'person' : 'people'}</option>)}</select></div>
      </div>
      <label>Time slot</label>
      {av.blocked && <div className="alert">Not accepting bookings on this date.</div>}
      <div className="slots" style={{ marginBottom: 14 }}>{av.slots.map((s) => <button key={s.time} className={'slot ' + (time === s.time ? 'on' : '')} disabled={!s.available} onClick={() => setTime(s.time)}>{fmtTime(s.time)}<small>{s.past ? 'passed' : s.available ? `${s.freeTables} free` : 'full'}</small></button>)}</div>
      {time && <>
        <label>Choose your table — seating blueprint</label>
        <div className="floor">{av.tables.map((t) => (
          <button key={t._id} className={`tbl c${[2, 4, 6, 8].find((c) => t.capacity <= c) || 8} ${t.state} ${table?._id === t._id ? 'sel' : ''}`} style={{ left: t.x + '%', top: t.y + '%' }}
            disabled={t.state !== 'available'} onClick={() => setTable(t)} title={`${t.number} • ${t.type} • seats ${t.capacity} • ${t.state}`}>{t.number}<br />{t.capacity}👤</button>))}<div className="door">▲ ENTRANCE</div></div>
        <div className="legend"><span><i style={{ background: '#dff2e6', border: '1px solid var(--ok)' }} />Available</span><span><i style={{ background: '#f6d9d5', border: '1px solid var(--bad)' }} />Booked</span><span><i style={{ background: 'var(--gold)' }} />Selected</span><span><i style={{ background: '#e0dccf' }} />Maintenance</span><span><i style={{ border: '1px dashed #999' }} />Too small</span></div>
      </>}
      {table && <div style={{ marginTop: 14 }}>
        <div className="alert ok">Table <b>{table.number}</b> ({table.type}, seats {table.capacity}) • {guests} guests • {fmtTime(time)}</div>
        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}><div className="field"><label>Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div><div className="field"><label>Phone</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div></div>
        <div className="field"><label>Coupon (optional) — try WELCOME50</label><input value={form.couponCode} onChange={(e) => setForm({ ...form, couponCode: e.target.value.toUpperCase() })} /></div>
        <p className="muted" style={{ fontSize: '.8rem' }}>Booking fee ₹50 (demo — no real payment is charged).</p>
      </div>}
      <Msg m={m} />
      <button className="btn dark" style={{ width: '100%', justifyContent: 'center' }} disabled={busy || (user && !table)} onClick={book}>{!user ? 'Login to book' : busy ? 'Booking…' : table ? 'Confirm Booking' : 'Select time & table'}</button>
    </div>
  );
}

export default function Details() {
  const { id } = useParams(), { origin, pos } = useGeo(), { user, toggleFav } = useAuth(), [r, setR] = useState(null), [tab, setTab] = useState('Food'), [e, setE] = useState(null), [rv, setRv] = useState({ rating: 5, comment: '' }), [rm, setRm] = useState(null);
  const load = () => api.get('/restaurants/' + id, { params: { lat: origin.lat, lng: origin.lng } }).then(async (x) => { setR(x.data); const [w] = await withRoadEta(origin, [x.data]); setR((p) => ({ ...p, distanceKm: w.distanceKm, etaMin: w.etaMin, road: w.road })); }).catch((x) => setE(err(x)));
  useEffect(() => { load(); }, [id, origin]);
  if (e) return <div className="wrap section"><div className="alert bad">{e}</div></div>;
  if (!r) return <div className="wrap section">Loading…</div>;
  const img = r.images?.length ? r.images : [''];
  const submit = async () => { try { await api.post(`/restaurants/${id}/reviews`, rv); setRm({ t: 'ok', text: 'Thanks for your review!' }); load(); } catch (x) { setRm(err(x)); } };
  return (
    <div className="wrap section">
      <div className="gallery"><div><Photo src={img[0]} alt={r.name} /></div><div className="gside"><div><Photo src={img[1] || img[0]} alt="" /></div><div><Photo src={img[2] || img[0]} alt="" /></div></div></div>
      <div className="layout" style={{ marginTop: 24 }}>
        <div>
          <div className="row between"><h1 style={{ fontSize: '2.6rem', margin: 0 }}>{r.name}</h1>
            <div className="row">{user?.role === 'customer' && <button className="btn sm" onClick={() => toggleFav(r._id)}>{user.favourites?.includes(r._id) ? '❤️ Saved' : '🤍 Save'}</button>}<a href="#book" className="btn dark">Book a Table</a></div></div>
          <p><span className="stars">★ {r.rating} </span><span className="muted">({r.reviewCount} reviews)</span> • {r.cuisine.join(', ')} • ₹{r.priceForTwo} for two {r.verified && <span className="badge approved">✔ Verified</span>} {!r.isOpen && <span className="badge cancelled">Closed now</span>}</p>
          <p>{r.description}</p>
          <div className="card" style={{ margin: '16px 0' }}><div className="grid g2">
            <div><b>📍 Address</b><div>{r.address}</div>{r.distanceKm != null && <div className="muted">{r.distanceKm} km • 🚗 {eta(r.etaMin)} from {pos ? 'you' : 'Madurai centre'}</div>}<a className="btn sm" style={{ marginTop: 8 }} target="_blank" rel="noreferrer" href={dirLink(r, pos)}>Get directions</a></div>
            <div><b>🕐 Opening hours</b><div>{fmtTime(r.openTime)} – {fmtTime(r.closeTime)}</div><b style={{ display: 'block', marginTop: 8 }}>📞 Contact</b><div>{r.phone}</div><div className="muted">{r.email}</div></div></div>
            <b style={{ display: 'block', marginTop: 12 }}>Facilities</b><div className="chips" style={{ marginTop: 6 }}>{r.facilities.map((f) => <span key={f} className="chip">{f}</span>)}</div></div>
          <h3 id="menu">Menu & Order Food</h3>
          <MenuOrder r={r} />
          <h3 style={{ marginTop: 28 }}>Ratings & Reviews</h3>
          {user?.role === 'customer' && <div className="card" style={{ marginBottom: 12 }}><div className="row"><select style={{ width: 120 }} value={rv.rating} onChange={(x) => setRv({ ...rv, rating: +x.target.value })}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)}</option>)}</select><input className="grow" placeholder="Share your experience" value={rv.comment} onChange={(x) => setRv({ ...rv, comment: x.target.value })} /><button className="btn dark sm" onClick={submit}>Post</button></div><Msg m={rm} /></div>}
          {r.reviews.map((x) => <div key={x._id} className="card" style={{ marginBottom: 10, padding: 14 }}><div className="row between"><b>{x.user?.name}</b><span className="stars">{'★'.repeat(x.rating)}</span></div><div>{x.comment}</div>{user && <button className="btn sm" style={{ marginTop: 6 }} onClick={() => api.post(`/reviews/${x._id}/report`, {}).then(() => alert('Reported to admin'))}>Report</button>}</div>)}
          {!r.reviews.length && <p className="muted">No reviews yet.</p>}
        </div>
        <BookingPanel r={r} />
      </div>
    </div>
  );
}
