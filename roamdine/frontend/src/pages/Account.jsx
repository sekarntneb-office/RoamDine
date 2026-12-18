import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import api, { err } from '../api';
import { useAuth } from '../context';
import { Badge, Field, Msg } from '../components/ui';
import RestaurantCard from '../components/RestaurantCard';
import { fmtDate, fmtTime, today } from '../utils';

function BookingQR({ b }) {
  const ref = useRef();
  const value = ['ROAMDINE', b.bookingId, b.restaurant?.name, `${b.date} ${b.time}`, `Table ${b.table?.number}`, `${b.guests} guests`].join('|');
  const download = () => {
    const svg = ref.current.querySelector('svg'), url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' })), img = new Image();
    img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 600; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 600, 600); x.drawImage(img, 40, 40, 520, 520); c.toBlob((bl) => { const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = `roamdine-${b.bookingId}.png`; a.click(); }); URL.revokeObjectURL(url); };
    img.src = url;
  };
  return (
    <div className="card qr" ref={ref}>
      <h3>Your entry QR code</h3>
      <QRCodeSVG value={value} size={190} level="M" />
      <p className="muted" style={{ margin: '8px 0' }}>Show this QR code at the restaurant to check in. Booking ID: <b>{b.bookingId}</b></p>
      <div className="row noprint" style={{ justifyContent: 'center' }}><button className="btn sm dark" onClick={download}>⬇ Download QR</button><button className="btn sm" onClick={() => window.print()}>🖨 Print</button></div>
    </div>
  );
}

export function BookingConfirm() {
  const { id } = useParams(), [b, setB] = useState(null), [m, setM] = useState(null);
  useEffect(() => { api.get('/bookings/' + id).then((r) => setB(r.data)).catch((e) => setM(err(e))); }, [id]);
  const cancel = async () => { if (!confirm('Cancel this booking?')) return; try { const { data } = await api.patch(`/bookings/${id}/cancel`); setB(data); } catch (e) { setM(err(e)); } };
  if (!b) return <div className="wrap section"><Msg m={m} /></div>;
  return (
    <div className="wrap section" style={{ maxWidth: 640 }}>
      <div className="alert ok">{b.status === 'pending' ? '⏳ Request sent — waiting for the restaurant to confirm.' : b.status === 'confirmed' ? '🎉 Your table is confirmed!' : `Booking ${b.status}`}</div>
      <div className="ticket">
        <div className="muted">BOOKING ID</div><div className="bigid">{b.bookingId}</div>
        <h3>{b.restaurant?.name}</h3><div className="muted">{b.restaurant?.address}</div><hr style={{ border: 0, borderTop: '1px dashed var(--line)', margin: '16px 0' }} />
        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <div><div className="muted">Date</div><b>{fmtDate(b.date)}</b></div><div><div className="muted">Time</div><b>{fmtTime(b.time)}</b></div>
          <div><div className="muted">Guests</div><b>{b.guests}</b></div><div><div className="muted">Table</div><b>{b.table?.number} ({b.table?.type})</b></div>
          <div><div className="muted">Name</div><b>{b.name}</b></div><div><div className="muted">Status</div><Badge s={b.status} /></div></div>
      </div>
      {['pending', 'confirmed', 'checked-in'].includes(b.status) && <BookingQR b={b} />}
      <Msg m={m} />
      <div className="row noprint" style={{ marginTop: 16 }}><Link className="btn dark" to="/my-bookings">My bookings</Link>{['pending', 'confirmed', 'checked-in'].includes(b.status) && <Link className="btn" to={`/restaurant/${b.restaurant?._id}?booking=${b._id}#menu`}>🍴 Order food for this booking</Link>}{['pending', 'confirmed'].includes(b.status) && <button className="btn danger" onClick={cancel}>Cancel booking</button>}</div>
    </div>
  );
}

export function MyBookings() {
  const [list, setList] = useState([]), [tab, setTab] = useState('upcoming'), [m, setM] = useState(null);
  const load = () => api.get('/bookings/mine').then((r) => setList(r.data));
  useEffect(() => { load(); }, []);
  const t = today(), groups = {
    upcoming: list.filter((b) => ['pending', 'confirmed', 'checked-in'].includes(b.status) && b.date >= t),
    completed: list.filter((b) => b.status === 'completed' || (['confirmed', 'checked-in'].includes(b.status) && b.date < t)),
    cancelled: list.filter((b) => ['cancelled', 'rejected'].includes(b.status)),
  };
  const cancel = async (id) => { if (!confirm('Cancel this booking?')) return; try { await api.patch(`/bookings/${id}/cancel`); load(); } catch (e) { setM(err(e)); } };
  return (
    <div className="wrap section"><h2>My Bookings</h2>
      <div className="tabs">{Object.keys(groups).map((k) => <button key={k} className={'tab ' + (tab === k ? 'on' : '')} onClick={() => setTab(k)} style={{ textTransform: 'capitalize' }}>{k} ({groups[k].length})</button>)}</div>
      <Msg m={m} />
      <div className="grid g2">{groups[tab].map((b) => (
        <div className="card" key={b._id}><div className="row between"><h3 style={{ margin: 0 }}>{b.restaurant?.name}</h3><Badge s={b.status} /></div>
          <div className="muted">#{b.bookingId}</div><p>📅 {fmtDate(b.date)} • 🕐 {fmtTime(b.time)}<br />👥 {b.guests} guests • 🪑 Table {b.table?.number}</p>
          <div className="row"><Link className="btn sm" to={'/booking/' + b._id}>View</Link>{['pending', 'confirmed'].includes(b.status) && <button className="btn sm danger" onClick={() => cancel(b._id)}>Cancel</button>}{b.status === 'completed' && <Link className="btn sm" to={'/restaurant/' + b.restaurant?._id}>Rate</Link>}</div></div>))}</div>
      {!groups[tab].length && <div className="card">No {tab} reservations. <Link to="/explore"><u>Find a table</u></Link></div>}
    </div>
  );
}

export function MyOrders() {
  const [list, setList] = useState([]), [m, setM] = useState(null);
  const load = () => api.get('/orders/mine').then((r) => setList(r.data));
  useEffect(() => { load(); }, []);
  const cancel = async (id) => { if (!confirm('Cancel this order?')) return; try { await api.patch(`/orders/${id}/cancel`); load(); } catch (e) { setM(err(e)); } };
  return (
    <div className="wrap section"><h2>My Orders</h2><Msg m={m} />
      <div className="grid g2">{list.map((o) => (
        <div className="card" key={o._id}><div className="row between"><h3 style={{ margin: 0 }}>{o.restaurant?.name}</h3><Badge s={o.status} /></div>
          <div className="muted">#{o.orderId} • {new Date(o.createdAt).toLocaleString()}</div>
          {o.booking && <div className="muted">Table {o.booking.table?.number} • Booking {o.booking.bookingId}</div>}
          <div style={{ margin: '10px 0' }}>{o.items.map((l, i) => <div key={i} className="menuitem"><span>{l.qty} × {l.name}</span><b>₹{l.price * l.qty}</b></div>)}</div>
          <div className="row between"><b>Total ₹{o.total}</b>{o.status === 'placed' && <button className="btn sm danger" onClick={() => cancel(o._id)}>Cancel order</button>}</div></div>))}</div>
      {!list.length && <div className="card">No orders yet. Open any restaurant or cafe menu to order food. <Link to="/explore"><u>Explore</u></Link></div>}
    </div>
  );
}

export function Favourites() {
  const [list, setList] = useState([]), { user } = useAuth();
  useEffect(() => { api.get('/auth/favourites').then((r) => setList(r.data)); }, [user?.favourites?.length]);
  return (<div className="wrap section"><h2>Favourite Restaurants</h2><div className="grid g3">{list.map((r) => <RestaurantCard key={r._id} r={r} />)}</div>{!list.length && <div className="card">Tap the 🤍 on any restaurant to save it here.</div>}</div>);
}

export function Profile({ embedded }) {
  const { user, setUser } = useAuth(), [sp] = useSearchParams(), [tab, setTab] = useState(sp.get('tab') || 'details');
  const [f, setF] = useState({ name: user.name, phone: user.phone || '', avatar: user.avatar || '' }), [pw, setPw] = useState({ current: '', password: '' }), [t, setT] = useState({ subject: '', message: '' }), [m, setM] = useState(null);
  const save = async () => { try { const { data } = await api.put('/auth/me', f); setUser(data.user); setM({ t: 'ok', text: 'Profile updated' }); } catch (e) { setM(err(e)); } };
  const chpw = async () => { try { await api.put('/auth/password', pw); setPw({ current: '', password: '' }); setM({ t: 'ok', text: 'Password changed' }); } catch (e) { setM(err(e)); } };
  const tfa = async () => { const { data } = await api.put('/auth/me', { twoFactor: !user.twoFactor }); setUser(data.user); };
  const ticket = async () => { try { await api.post('/auth/tickets', t); setT({ subject: '', message: '' }); setM({ t: 'ok', text: 'Support ticket sent' }); } catch (e) { setM(err(e)); } };
  const pic = (e) => { const fl = e.target.files[0]; if (!fl) return; const r = new FileReader(); r.onload = () => setF({ ...f, avatar: r.result }); r.readAsDataURL(fl); };
  const body = (<>
    <div className="tabs">{[['details', 'Personal details'], ['settings', 'Account settings'], ...(user.role === 'customer' ? [['support', 'Support']] : []), ['history', 'Login history']].map(([k, l]) => <button key={k} className={'tab ' + (tab === k ? 'on' : '')} onClick={() => setTab(k)}>{l}</button>)}</div>
    <Msg m={m} />
    {tab === 'details' && <div className="card" style={{ maxWidth: 520 }}>
      <div className="row" style={{ marginBottom: 12 }}><div style={{ width: 72, height: 72, borderRadius: '50%', background: `#ddd center/cover url(${f.avatar})` }} /><input type="file" accept="image/*" onChange={pic} /></div>
      <Field label="Name"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field><Field label="Email"><input value={user.email} disabled /></Field><Field label="Phone"><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
      <button className="btn dark" onClick={save}>Save changes</button></div>}
    {tab === 'settings' && <div className="grid g2" style={{ maxWidth: 900 }}>
      <div className="card"><h3>Change password</h3><Field label="Current password"><input type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field><Field label="New password"><input type="password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} /></Field><button className="btn dark" onClick={chpw}>Update</button></div>
      <div className="card"><h3>Two-factor authentication</h3><p className="muted">Preference is saved to your account. (Connect an SMS/email OTP provider to enforce it at login.)</p><button className="btn" onClick={tfa}>{user.twoFactor ? '✅ Enabled — click to disable' : 'Enable 2FA'}</button></div></div>}
    {tab === 'support' && <div className="card" style={{ maxWidth: 520 }}><h3>Raise a complaint / support ticket</h3><Field label="Subject"><input value={t.subject} onChange={(e) => setT({ ...t, subject: e.target.value })} /></Field><Field label="Message"><textarea rows={4} value={t.message} onChange={(e) => setT({ ...t, message: e.target.value })} /></Field><button className="btn dark" onClick={ticket}>Submit</button></div>}
    {tab === 'history' && <div className="card" style={{ maxWidth: 520 }}>{(user.loginHistory || []).map((h, i) => <div key={i} className="menuitem"><span>{new Date(h.at).toLocaleString()}</span><span className="muted">{h.ip}</span></div>)}{!user.loginHistory?.length && <span className="muted">No history yet.</span>}</div>}
  </>);
  return embedded ? <div><h2>My Profile</h2>{body}</div> : <div className="wrap section"><h2>My Profile</h2>{body}</div>;
}

export const Privacy = () => <div className="wrap section" style={{ maxWidth: 760 }}><h2>Privacy Policy</h2><p>RoamDine uses your device location only to show nearby restaurants, distance and travel time. Location is never stored on our servers. We store your name, email, phone and bookings to run the reservation service.</p></div>;
