import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer } from 'react-leaflet';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import api, { err } from '../api';
import { Panel, Stat, Badge, Field, Modal, Msg } from '../components/ui';
import { ClickPicker } from '../components/MapBits';
import RestaurantCard from '../components/RestaurantCard';
import Photo from '../components/Photo';
import { Profile } from '../pages/Account';
import { CUISINES, FACILITIES, LIB_GROUPS, fmtDate, fmtTime, today, MADURAI } from '../utils';

const OC = createContext(); const useO = () => useContext(OC);
const COLORS = ['#b08d3c', '#2f8f5b', '#2a5aa0', '#c0463b', '#d89a2b', '#7a6f60'];
const ITEMS = [['', 'Dashboard', '📊'], ['/restaurant', 'My Restaurant', '🏠'], ['/reservations', 'Reservations', '📅'], ['/orders', 'Food Orders', '🍴'], ['/tables', 'Manage Tables', '🪑'], ['/slots', 'Availability & Time Slots', '🕐'], ['/customers', 'Customers', '👥'], ['/reviews', 'Reviews & Ratings', '⭐'], ['/analytics', 'Analytics & Reports', '📈'], ['/settings', 'Settings', '⚙️'], ['/profile', 'My Profile', '👤']];

export function OwnerLayout() {
  const [list, setList] = useState(null), [sel, setSel] = useState(localStorage.getItem('rd_rest') || '');
  const reload = useCallback(() => api.get('/owner/restaurants').then((r) => { setList(r.data); setSel((s) => (r.data.find((x) => x._id === s) ? s : r.data[0]?._id || '')); }), []);
  useEffect(() => { reload(); }, [reload]);
  useEffect(() => { sel && localStorage.setItem('rd_rest', sel); }, [sel]);
  if (!list) return <div className="wrap section">Loading…</div>;
  const rest = list.find((x) => x._id === sel), params = { restaurant: sel };
  return (
    <OC.Provider value={{ list, rest, sel, setSel, params, reload }}>
      <Panel base="/owner" items={ITEMS}>
        {list.length > 1 && <div className="row" style={{ marginBottom: 14 }}><label style={{ margin: 0 }}>Restaurant</label><select style={{ maxWidth: 300 }} value={sel} onChange={(e) => setSel(e.target.value)}>{list.map((x) => <option key={x._id} value={x._id}>{x.name}</option>)}</select></div>}
        {rest && rest.status !== 'approved' && <div className="alert">Status: <b>{rest.status}</b> — customers can see your restaurant only after admin approval.</div>}
        <Page />
      </Panel>
    </OC.Provider>
  );
}
import { Outlet } from 'react-router-dom';
const Page = () => { const { rest } = useO(); return <Outlet context={{ hasRest: !!rest }} />; };
const NeedRest = ({ children }) => { const { rest } = useO(); return rest ? children : <div className="card">You have no restaurant yet. <Link to="/owner/restaurant"><u>Add your restaurant</u></Link> first.</div>; };

export function OwnerDashboard() {
  const { sel, rest } = useO(), [d, setD] = useState(null);
  useEffect(() => { if (sel) api.get('/owner/stats', { params: { restaurant: sel } }).then((r) => setD(r.data)); }, [sel]);
  if (!rest) return <NeedRest />;
  if (!d) return <p>Loading…</p>;
  const c = d.cards;
  return (<div>
    <h2>Dashboard — {d.restaurant.name}</h2>
    <div className="grid g4">{[['📚 Total Bookings', c.totalBookings], ['📅 Today’s Reservations', c.todayReservations], ['👥 Total Customers', c.totalCustomers], ['🔴 Occupied Tables', c.occupiedTables], ['🟢 Available Tables', c.availableTables], ['⭐ Avg Rating', c.avgRating], ['⏳ Pending', c.pending], ['❌ Cancelled', c.cancelled]].map(([l, v]) => <Stat key={l} label={l} value={v} />)}</div>
    <div className="grid g2" style={{ marginTop: 18 }}>
      <div className="card"><h3>Weekly bookings</h3><ResponsiveContainer height={230}><BarChart data={d.weekly}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="bookings" fill="#b08d3c" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
      <div className="card"><h3>Monthly bookings</h3><ResponsiveContainer height={230}><LineChart data={d.monthly}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" /><YAxis allowDecimals={false} /><Tooltip /><Line dataKey="bookings" stroke="#2f8f5b" strokeWidth={3} /></LineChart></ResponsiveContainer></div>
      <div className="card"><h3>Booking status overview</h3><ResponsiveContainer height={230}><PieChart><Pie data={d.statusOverview} dataKey="value" nameKey="name" outerRadius={85} label>{d.statusOverview.map((_, i) => <Cell key={i} fill={COLORS[i % 6]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div>
      <div className="card"><h3>Recent customer activity</h3>{d.activity.map((a, i) => <div key={i} className="menuitem"><span><b>{a.who}</b> {a.what}</span><Badge s={a.status} /></div>)}</div></div>
    <div className="grid g2" style={{ marginTop: 18 }}>
      <div><h3>Recent reservations</h3><BookTable rows={d.recent.slice(0, 6)} compact /></div>
      <div><h3>Upcoming reservations</h3><BookTable rows={d.upcoming.slice(0, 6)} compact /></div></div>
  </div>);
}
const BookTable = ({ rows, compact }) => (<div className="tw"><table><thead><tr><th>ID</th><th>Customer</th><th>Date</th><th>Time</th><th>Guests</th><th>Table</th><th>Status</th></tr></thead><tbody>{rows.map((b) => <tr key={b._id}><td>{b.bookingId}</td><td>{b.user?.name || b.name}</td><td>{fmtDate(b.date)}</td><td>{fmtTime(b.time)}</td><td>{b.guests}</td><td>{b.table?.number}</td><td><Badge s={b.status} /></td></tr>)}{!rows.length && <tr><td colSpan="7" className="muted">Nothing here</td></tr>}</tbody></table></div>);

export function MyRestaurant() {
  const { list, rest, reload, setSel } = useO(), blank = { name: '', description: '', images: [], address: '', phone: '', email: '', cuisine: [], type: 'restaurant', lat: MADURAI.lat, lng: MADURAI.lng, openTime: '11:00', closeTime: '22:00', facilities: [], isOpen: true, priceForTwo: 500 };
  const [f, setF] = useState(null), [lib, setLib] = useState('tn-meals'), [isNew, setNew] = useState(false), [m, setM] = useState(null), [prev, setPrev] = useState(false), [menu, setMenu] = useState({ category: 'Food', name: '', price: '', veg: true });
  useEffect(() => { if (rest && !isNew) setF({ ...rest, lat: rest.location.coordinates[1], lng: rest.location.coordinates[0] }); else if (!rest) { setF(blank); setNew(true); } }, [rest?._id, isNew]);
  if (!f) return null;
  const up = (k, v) => setF({ ...f, [k]: v }), tog = (k, v) => up(k, f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v]);
  const save = async () => { try { const { data } = isNew ? await api.post('/owner/restaurants', f) : await api.put('/owner/restaurants/' + f._id, f); setM({ t: 'ok', text: isNew ? 'Restaurant submitted for admin approval' : 'Changes saved' }); setNew(false); await reload(); setSel(data._id); } catch (e) { setM(err(e)); } };
  const files = (e) => [...e.target.files].forEach((fl) => { const r = new FileReader(); r.onload = () => setF((p) => ({ ...p, images: [...p.images, r.result] })); r.readAsDataURL(fl); });
  const locate = () => navigator.geolocation?.getCurrentPosition((p) => setF((x) => ({ ...x, lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) })));
  return (<div>
    <div className="row between"><h2>{isNew ? 'Add Restaurant' : 'My Restaurant'}</h2><div className="row">{!isNew && <button className="btn" onClick={() => setNew(true) || setF(blank)}>+ Add another</button>}<button className="btn" onClick={() => setPrev(true)}>👁 Preview</button><button className="btn dark" onClick={save}>Save changes</button></div></div>
    <Msg m={m} />
    <div className="grid g2">
      <div className="card"><Field label="Restaurant name"><input value={f.name} onChange={(e) => up('name', e.target.value)} /></Field><Field label="Description"><textarea rows={4} value={f.description} onChange={(e) => up('description', e.target.value)} /></Field>
        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}><Field label="Type"><select value={f.type} onChange={(e) => up('type', e.target.value)}><option value="restaurant">Restaurant</option><option value="cafe">Cafe</option></select></Field><Field label="Price for two (₹)"><input type="number" value={f.priceForTwo} onChange={(e) => up('priceForTwo', +e.target.value)} /></Field>
          <Field label="Phone"><input value={f.phone || ''} onChange={(e) => up('phone', e.target.value)} /></Field><Field label="Email"><input value={f.email || ''} onChange={(e) => up('email', e.target.value)} /></Field>
          <Field label="Opening hours"><input type="time" value={f.openTime} onChange={(e) => up('openTime', e.target.value)} /></Field><Field label="Closing hours"><input type="time" value={f.closeTime} onChange={(e) => up('closeTime', e.target.value)} /></Field></div>
        <Field label="Address"><textarea rows={2} value={f.address} onChange={(e) => up('address', e.target.value)} /></Field>
        <Field label="Restaurant status"><select value={f.isOpen ? 'open' : 'closed'} onChange={(e) => up('isOpen', e.target.value === 'open')}><option value="open">Open for bookings</option><option value="closed">Temporarily closed</option></select></Field></div>
      <div>
        <div className="card" style={{ marginBottom: 18 }}><label>Cuisine type</label><div className="chips">{CUISINES.map((c) => <span key={c} className={'chip ' + (f.cuisine.includes(c) ? 'on' : '')} onClick={() => tog('cuisine', c)}>{c}</span>)}</div>
          <label style={{ marginTop: 14 }}>Available facilities</label><div className="chips">{FACILITIES.map((c) => <span key={c} className={'chip ' + (f.facilities.includes(c) ? 'on' : '')} onClick={() => tog('facilities', c)}>{c}</span>)}</div></div>
        <div className="card" style={{ marginBottom: 18 }}><label>Restaurant images</label><div className="row">{f.images.map((im, i) => <div key={i} style={{ position: 'relative' }}><Photo src={im} width="90" height="70" style={{ objectFit: 'cover', borderRadius: 10 }} />{i === 0 ? <span className="badge" style={{ position: 'absolute', left: 4, bottom: 4 }}>Cover</span> : <button className="btn sm" title="Make cover image" style={{ position: 'absolute', left: 2, bottom: 2, padding: '0 6px' }} onClick={() => up('images', [im, ...f.images.filter((_, j) => j !== i)])}>★</button>}<button className="btn sm danger" style={{ position: 'absolute', top: -6, right: -6, padding: '0 7px' }} onClick={() => up('images', f.images.filter((_, j) => j !== i))}>×</button></div>)}</div>
          <label style={{ marginTop: 14 }}>Choose from the RoamDine photo library (click to add or remove)</label>
          <div className="chips" style={{ marginBottom: 8 }}>{LIB_GROUPS.map((g) => <span key={g.id} className={'chip ' + (lib === g.id ? 'on' : '')} onClick={() => setLib(g.id)}>{g.label}</span>)}</div>
          <div className="libgrid">{LIB_GROUPS.find((g) => g.id === lib).images.map((src) => <button type="button" key={src} className={'libimg ' + (f.images.includes(src) ? 'sel' : '')} onClick={() => up('images', f.images.includes(src) ? f.images.filter((x) => x !== src) : [...f.images, src])}><Photo src={src} alt="" /></button>)}</div>
          <label style={{ marginTop: 14 }}>Or upload your own photos</label><input type="file" accept="image/*" multiple onChange={files} /><div className="row" style={{ marginTop: 8 }}><input id="imgurl" placeholder="…or paste image URL" /><button className="btn sm" onClick={() => { const v = document.getElementById('imgurl').value; v && up('images', [...f.images, v]); document.getElementById('imgurl').value = ''; }}>Add</button></div></div>
        <div className="card"><div className="row between"><label style={{ margin: 0 }}>Location (click map to set pin)</label><button className="btn sm" onClick={locate}>📍 Use my location</button></div>
          <div style={{ height: 240, margin: '10px 0', borderRadius: 14, overflow: 'hidden' }}><MapContainer key={isNew + (f._id || '')} center={[+f.lat, +f.lng]} zoom={14} style={{ height: '100%' }}><TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" /><ClickPicker value={[+f.lat, +f.lng]} onPick={(la, lo) => setF((x) => ({ ...x, lat: +la.toFixed(6), lng: +lo.toFixed(6) }))} /></MapContainer></div>
          <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}><Field label="Latitude"><input type="number" step="any" value={f.lat} onChange={(e) => up('lat', e.target.value)} /></Field><Field label="Longitude"><input type="number" step="any" value={f.lng} onChange={(e) => up('lng', e.target.value)} /></Field></div></div></div></div>
    {!isNew && <div className="card" style={{ marginTop: 18 }}><h3>Menu items</h3>
      <div className="row"><select style={{ width: 150 }} value={menu.category} onChange={(e) => setMenu({ ...menu, category: e.target.value })}>{['Food', 'Desserts', 'Soft Drinks', 'Fresh Juice'].map((c) => <option key={c}>{c}</option>)}</select><input style={{ width: 220 }} placeholder="Item name" value={menu.name} onChange={(e) => setMenu({ ...menu, name: e.target.value })} /><input style={{ width: 100 }} type="number" placeholder="₹" value={menu.price} onChange={(e) => setMenu({ ...menu, price: e.target.value })} /><label style={{ margin: 0 }}><input type="checkbox" style={{ width: 'auto' }} checked={menu.veg} onChange={(e) => setMenu({ ...menu, veg: e.target.checked })} /> Veg</label><button className="btn dark sm" onClick={() => { if (menu.name && menu.price) { up('menu', [...(f.menu || []), { ...menu, price: +menu.price }]); setMenu({ ...menu, name: '', price: '' }); } }}>Add</button></div>
      <div className="chips" style={{ marginTop: 12 }}>{(f.menu || []).map((x, i) => <span key={i} className="chip">{x.category}: {x.name} ₹{x.price} <b onClick={() => up('menu', f.menu.filter((_, j) => j !== i))} style={{ cursor: 'pointer', marginLeft: 4 }}>×</b></span>)}</div><p className="muted" style={{ fontSize: '.8rem' }}>Click “Save changes” after editing the menu.</p></div>}
    {prev && <Modal title="Preview" onClose={() => setPrev(false)}><RestaurantCard r={{ ...f, _id: f._id || 'x', location: { coordinates: [f.lng, f.lat] }, rating: f.rating || 0 }} /></Modal>}
  </div>);
}

export function Reservations() {
  const { sel, rest } = useO(), [rows, setRows] = useState([]), [f, setF] = useState({ q: '', date: '', status: '' }), [det, setDet] = useState(null), [m, setM] = useState(null), [tables, setTables] = useState([]);
  const load = useCallback(() => sel && api.get('/owner/bookings', { params: { restaurant: sel, ...f } }).then((r) => setRows(r.data)), [sel, f]);
  useEffect(() => { load(); }, [load]); useEffect(() => { sel && api.get('/owner/tables', { params: { restaurant: sel } }).then((r) => setTables(r.data)); }, [sel]);
  const act = async (id, body) => { try { await api.patch('/owner/bookings/' + id, body); setM(null); load(); setDet(null); } catch (e) { setM(err(e)); } };
  const quick = async () => {
    const raw = document.getElementById('qrin').value, id = (raw.match(/RD\d+/i) || [])[0]?.toUpperCase();
    if (!id) return setM('Please enter a valid booking ID or paste the text from a RoamDine QR code.');
    try {
      const { data } = await api.get('/owner/bookings', { params: { restaurant: sel, q: id } }), b = data.find((x) => x.bookingId === id);
      if (!b) return setM('No booking with that ID was found for this restaurant.');
      if (b.status === 'pending') return setM('This booking is still pending. Please accept it first.');
      if (b.status !== 'confirmed') return setM(`This booking is ${b.status} and cannot be checked in.`);
      await api.patch('/owner/bookings/' + b._id, { status: 'checked-in' }); setM({ t: 'ok', text: `Checked in ${b.name} (Table ${b.table?.number}).` }); load();
    } catch (e) { setM(err(e)); }
  };
  const B = (label, id, status, cls = '') => <button key={status} className={'btn sm ' + cls} onClick={() => act(id, { status })}>{label}</button>;
  const acts = (b) => ({ pending: [B('Accept', b._id, 'confirmed', 'ok'), B('Reject', b._id, 'rejected', 'danger')], confirmed: [B('Check-in', b._id, 'checked-in', 'ok'), B('Cancel', b._id, 'cancelled', 'danger')], 'checked-in': [B('Complete', b._id, 'completed', 'ok')] }[b.status] || []);
  if (!rest) return <NeedRest />;
  return (<div><h2>Reservations</h2>
    <div className="card" style={{ marginBottom: 12 }}><label>Check in with a QR code or booking ID</label><div className="row"><input id="qrin" style={{ maxWidth: 400 }} placeholder="Paste scanned QR text or booking ID (e.g. RD123456)" onKeyDown={(e) => e.key === 'Enter' && quick()} /><button className="btn dark sm" onClick={quick}>Check in</button></div></div>
    <div className="row" style={{ marginBottom: 12 }}><input style={{ maxWidth: 260 }} placeholder="Search ID, name, phone" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /><input type="date" style={{ width: 170 }} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /><select style={{ width: 160 }} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}><option value="">All status</option>{['pending', 'confirmed', 'checked-in', 'completed', 'cancelled', 'rejected'].map((s) => <option key={s}>{s}</option>)}</select><button className="btn sm" onClick={() => setF({ q: '', date: '', status: '' })}>Clear</button></div>
    <Msg m={m} />
    <div className="tw"><table><thead><tr><th>Booking ID</th><th>Customer</th><th>Contact</th><th>Restaurant</th><th>Date</th><th>Time</th><th>Guests</th><th>Table</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      {rows.map((b) => <tr key={b._id}><td><b>{b.bookingId}</b></td><td>{b.name}</td><td>{b.phone}</td><td>{b.restaurant?.name}</td><td>{fmtDate(b.date)}</td><td>{fmtTime(b.time)}</td><td>{b.guests}</td><td>{b.table?.number}</td><td><Badge s={b.status} /></td><td><div className="row" style={{ gap: 5 }}>{acts(b)}<button className="btn sm" onClick={() => setDet(b)}>Details</button></div></td></tr>)}
      {!rows.length && <tr><td colSpan="10" className="muted">No reservations</td></tr>}</tbody></table></div>
    {det && <Modal title={'Reservation ' + det.bookingId} onClose={() => setDet(null)}>
      <p>👤 {det.name} • 📞 {det.phone}<br />✉️ {det.user?.email}<br />📅 {fmtDate(det.date)} {fmtTime(det.time)} • 👥 {det.guests}<br />Status: <Badge s={det.status} /> • Fee ₹{det.fee}{det.coupon && ` (coupon ${det.coupon})`}</p>
      {['pending', 'confirmed'].includes(det.status) && <Field label="Assign / change table"><select value={det.table?._id} onChange={(e) => act(det._id, { table: e.target.value })}>{tables.filter((t) => t.active && t.capacity >= det.guests).map((t) => <option key={t._id} value={t._id}>{t.number} (seats {t.capacity})</option>)}</select></Field>}
      <div className="row">{acts(det)}</div></Modal>}
  </div>);
}

export function OwnerOrders() {
  const { sel, rest } = useO(), [rows, setRows] = useState([]), [st, setSt] = useState(''), [m, setM] = useState(null);
  const load = useCallback(() => sel && api.get('/owner/orders', { params: { restaurant: sel, status: st } }).then((r) => setRows(r.data)), [sel, st]);
  useEffect(() => { load(); }, [load]);
  const set = async (id, status) => { try { await api.patch('/owner/orders/' + id, { status }); setM(null); load(); } catch (e) { setM(err(e)); } };
  const NEXT = { placed: [['Start preparing', 'preparing', 'ok'], ['Cancel', 'cancelled', 'danger']], preparing: [['Mark served', 'served', 'ok'], ['Cancel', 'cancelled', 'danger']], served: [['Complete', 'completed', 'ok']] };
  if (!rest) return <NeedRest />;
  return (<div><h2>Food Orders</h2>
    <div className="row" style={{ marginBottom: 12 }}><select style={{ width: 180 }} value={st} onChange={(e) => setSt(e.target.value)}><option value="">All status</option>{['placed', 'preparing', 'served', 'completed', 'cancelled'].map((s) => <option key={s}>{s}</option>)}</select></div><Msg m={m} />
    <div className="tw"><table><thead><tr><th>Order ID</th><th>Customer</th><th>Items</th><th>Total</th><th>Table</th><th>Placed</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      {rows.map((o) => <tr key={o._id}><td><b>{o.orderId}</b></td><td>{o.user?.name}<div className="muted">{o.user?.phone}</div></td><td>{o.items.map((l) => `${l.qty}× ${l.name}`).join(', ')}{o.note && <div className="muted">Note: {o.note}</div>}</td><td><b>₹{o.total}</b></td><td>{o.booking?.table?.number || 'Walk-in'}</td><td>{new Date(o.createdAt).toLocaleString()}</td><td><Badge s={o.status} /></td>
        <td><div className="row" style={{ gap: 5 }}>{(NEXT[o.status] || []).map(([l, s, c]) => <button key={s} className={'btn sm ' + c} onClick={() => set(o._id, s)}>{l}</button>)}</div></td></tr>)}
      {!rows.length && <tr><td colSpan="8" className="muted">No orders yet</td></tr>}</tbody></table></div></div>);
}

export function Tables() {
  const { sel, rest } = useO(), [rows, setRows] = useState([]), [form, setForm] = useState(null), [m, setM] = useState(null);
  const load = useCallback(() => sel && api.get('/owner/tables', { params: { restaurant: sel } }).then((r) => setRows(r.data)), [sel]);
  useEffect(() => { load(); }, [load]);
  const patch = async (t, body) => { await api.put('/owner/tables/' + t._id, body); load(); };
  const save = async () => { try { form._id ? await api.put('/owner/tables/' + form._id, form) : await api.post('/owner/tables', { ...form, restaurant: sel }); setForm(null); load(); } catch (e) { setM(err(e)); } };
  const del = async (t) => { if (!confirm('Delete table ' + t.number + '? (If it has future bookings it will be deactivated)')) return; const { data } = await api.delete('/owner/tables/' + t._id); if (data.deactivated) alert('Table has upcoming bookings, so it was deactivated instead.'); load(); };
  if (!rest) return <NeedRest />;
  return (<div><div className="row between"><h2>Manage Tables</h2><button className="btn dark" onClick={() => setForm({ number: 'T' + (rows.length + 1), capacity: 2, type: 'Regular', x: 30, y: 30 })}>+ Add table</button></div><Msg m={m} />
    <div className="grid g2"><div className="card"><h3>Table layout (today)</h3><div className="floor">{rows.filter((t) => t.active).map((t) => <div key={t._id} className={`tbl c${[2, 4, 6, 8].find((c) => t.capacity <= c) || 8} ${t.maintenance ? 'maintenance' : t.todayBookings.length ? 'booked' : ''}`} style={{ left: t.x + '%', top: t.y + '%' }} title={t.todayBookings.map((b) => `${b.time} ${b.status}`).join('\n')}>{t.number}<br />{t.capacity}👤</div>)}<div className="door">▲ ENTRANCE</div></div><div className="legend"><span><i style={{ background: '#dff2e6' }} />Free today</span><span><i style={{ background: '#f6d9d5' }} />Has bookings today</span><span><i style={{ background: '#e0dccf' }} />Maintenance</span></div></div>
      <div className="tw"><table><thead><tr><th>No.</th><th>Seats</th><th>Type</th><th>Active</th><th>Maint.</th><th>Today</th><th></th></tr></thead><tbody>{rows.map((t) => <tr key={t._id} style={{ opacity: t.active ? 1 : .5 }}><td><b>{t.number}</b></td><td>{t.capacity}</td><td>{t.type}</td><td><input type="checkbox" style={{ width: 'auto' }} checked={t.active} onChange={() => patch(t, { active: !t.active })} /></td><td><input type="checkbox" style={{ width: 'auto' }} checked={t.maintenance} onChange={() => patch(t, { maintenance: !t.maintenance })} /></td><td>{t.todayBookings.length ? t.todayBookings.map((b) => fmtTime(b.time)).join(', ') : <span className="badge approved">Free</span>}</td><td><div className="row" style={{ gap: 4 }}><button className="btn sm" onClick={() => setForm(t)}>Edit</button><button className="btn sm danger" onClick={() => del(t)}>✕</button></div></td></tr>)}</tbody></table></div></div>
    {form && <Modal title={form._id ? 'Edit table' : 'Add table'} onClose={() => setForm(null)}>
      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}><Field label="Table number"><input value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} /></Field><Field label="Capacity"><input type="number" min="1" max="20" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: +e.target.value })} /></Field>
        <Field label="Type"><select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{['Regular', 'Window', 'Couple', 'Family', 'Outdoor', 'Private'].map((x) => <option key={x}>{x}</option>)}</select></Field><div /><Field label="Layout X (0-100)"><input type="number" min="5" max="95" value={form.x} onChange={(e) => setForm({ ...form, x: +e.target.value })} /></Field><Field label="Layout Y (0-100)"><input type="number" min="5" max="90" value={form.y} onChange={(e) => setForm({ ...form, y: +e.target.value })} /></Field></div>
      <button className="btn dark" onClick={save}>Save</button></Modal>}
  </div>);
}

export function Slots() {
  const { rest, reload, sel } = useO(), [f, setF] = useState(null), [m, setM] = useState(null), [ns, setNs] = useState(''), [bd, setBd] = useState('');
  useEffect(() => { rest && setF({ slots: rest.slots, blockedDates: rest.blockedDates, autoConfirm: rest.autoConfirm, isOpen: rest.isOpen }); }, [rest?._id]);
  if (!rest) return <NeedRest />; if (!f) return null;
  const save = async () => { try { await api.put('/owner/restaurants/' + sel, f); await reload(); setM({ t: 'ok', text: 'Saved' }); } catch (e) { setM(err(e)); } };
  return (<div><h2>Availability & Time Slots</h2><Msg m={m} />
    <div className="grid g2"><div className="card"><h3>Booking time slots</h3><div className="chips">{f.slots.map((s) => <span key={s} className="chip on">{fmtTime(s)} <b style={{ cursor: 'pointer' }} onClick={() => setF({ ...f, slots: f.slots.filter((x) => x !== s) })}>×</b></span>)}</div>
      <div className="row" style={{ marginTop: 12 }}><input type="time" style={{ width: 150 }} value={ns} onChange={(e) => setNs(e.target.value)} /><button className="btn sm dark" onClick={() => ns && !f.slots.includes(ns) && setF({ ...f, slots: [...f.slots, ns].sort() }) & setNs('')}>Add slot</button></div></div>
      <div className="card"><h3>Blocked dates (holidays / private events)</h3><div className="chips">{f.blockedDates.map((d) => <span key={d} className="chip on">{fmtDate(d)} <b style={{ cursor: 'pointer' }} onClick={() => setF({ ...f, blockedDates: f.blockedDates.filter((x) => x !== d) })}>×</b></span>)}</div>
        <div className="row" style={{ marginTop: 12 }}><input type="date" min={today()} style={{ width: 170 }} value={bd} onChange={(e) => setBd(e.target.value)} /><button className="btn sm dark" onClick={() => bd && !f.blockedDates.includes(bd) && setF({ ...f, blockedDates: [...f.blockedDates, bd] }) & setBd('')}>Block date</button></div>
        <hr /><label><input type="checkbox" style={{ width: 'auto' }} checked={f.autoConfirm} onChange={(e) => setF({ ...f, autoConfirm: e.target.checked })} /> Auto-confirm bookings (otherwise you accept manually)</label></div></div>
    <button className="btn dark" style={{ marginTop: 16 }} onClick={save}>Save availability</button></div>);
}

export function Customers() {
  const { sel, rest } = useO(), [rows, setRows] = useState([]);
  useEffect(() => { sel && api.get('/owner/customers', { params: { restaurant: sel } }).then((r) => setRows(r.data)); }, [sel]);
  if (!rest) return <NeedRest />;
  return (<div><h2>Customers</h2><div className="tw"><table><thead><tr><th>Name</th><th>Phone</th><th>Total bookings</th><th>Completed visits</th><th>Last booking</th></tr></thead><tbody>{rows.map((c) => <tr key={c._id}><td><b>{c.name}</b></td><td>{c.phone}</td><td>{c.visits}</td><td>{c.completed}</td><td>{fmtDate(c.last)}</td></tr>)}{!rows.length && <tr><td colSpan="5" className="muted">No customers yet</td></tr>}</tbody></table></div></div>);
}
export function OwnerReviews() {
  const { sel, rest } = useO(), [rows, setRows] = useState([]);
  useEffect(() => { sel && api.get('/owner/reviews', { params: { restaurant: sel } }).then((r) => setRows(r.data)); }, [sel]);
  if (!rest) return <NeedRest />;
  return (<div><h2>Reviews & Ratings</h2><div className="card row"><div className="bigid">★ {rest.rating}</div><span className="muted">{rest.reviewCount} reviews</span></div>{rows.map((x) => <div key={x._id} className="card" style={{ marginTop: 10 }}><div className="row between"><b>{x.user?.name}</b><span className="stars">{'★'.repeat(x.rating)}</span></div>{x.comment}<div className="muted" style={{ fontSize: '.78rem' }}>{fmtDate(x.createdAt)}</div></div>)}</div>);
}
export function OwnerAnalytics() {
  const { sel, rest } = useO(), [d, setD] = useState(null);
  useEffect(() => { sel && api.get('/owner/analytics', { params: { restaurant: sel } }).then((r) => setD(r.data)); }, [sel]);
  if (!rest) return <NeedRest />; if (!d) return null;
  return (<div><h2>Analytics & Reports</h2><div className="grid g4"><Stat label="Avg guests / booking" value={d.avgGuests} /><Stat label="Cancellation rate" value={d.cancellationRate + '%'} /><Stat label="Completed visits" value={d.completed} /><Stat label="Booking fees (₹)" value={d.fees} /></div>
    <div className="grid g2" style={{ marginTop: 18 }}><div className="card"><h3>Last 14 days</h3><ResponsiveContainer height={240}><LineChart data={d.last14}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" /><YAxis allowDecimals={false} /><Tooltip /><Line dataKey="bookings" stroke="#b08d3c" strokeWidth={3} /></LineChart></ResponsiveContainer></div>
      <div className="card"><h3>Peak booking hours</h3><ResponsiveContainer height={240}><BarChart data={d.peakHours}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="bookings" fill="#2a5aa0" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></div></div>);
}
export function OwnerSettings() {
  const { rest, reload, sel } = useO(), [n, setN] = useState({ email: true, sms: false }), [m, setM] = useState(null);
  const set = async (isOpen) => { await api.put('/owner/restaurants/' + sel, { isOpen }); reload(); setM({ t: 'ok', text: 'Updated' }); };
  if (!rest) return <NeedRest />;
  return (<div><h2>Settings</h2><Msg m={m} /><div className="grid g2"><div className="card"><h3>Restaurant status</h3><p>Currently <Badge s={rest.isOpen ? 'active' : 'suspended'} /> {rest.isOpen ? 'Open for bookings' : 'Closed'}</p><button className="btn" onClick={() => set(!rest.isOpen)}>{rest.isOpen ? 'Pause bookings' : 'Resume bookings'}</button></div>
    <div className="card"><h3>Notification preferences</h3>{[['email', 'Email me new bookings'], ['sms', 'SMS alerts']].map(([k, l]) => <label key={k} style={{ textTransform: 'none' }}><input type="checkbox" style={{ width: 'auto' }} checked={n[k]} onChange={(e) => setN({ ...n, [k]: e.target.checked })} /> {l}</label>)}<p className="muted" style={{ fontSize: '.8rem' }}>(UI only — connect an email/SMS provider to send.)</p></div></div></div>);
}
export const OwnerProfile = () => <Profile embedded />;
