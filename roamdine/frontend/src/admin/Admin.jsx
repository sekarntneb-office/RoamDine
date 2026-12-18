import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import api, { err } from '../api';
import { Panel, Stat, Badge, Field, Modal, Msg, FormModal } from '../components/ui';
import { Profile } from '../pages/Account';
import { CUISINES, fmtDate, fmtTime } from '../utils';

const ITEMS = [['', 'Dashboard', '📊'], ['/users', 'Users', '👥'], ['/restaurants', 'Restaurants', '🍽️'], ['/owners', 'Owners', '🧑‍🍳'], ['/bookings', 'Bookings', '📅'], ['/orders', 'Food Orders', '🍴'], ['/reviews', 'Reviews & Moderation', '⭐'], ['/categories', 'Categories & Cuisines', '🏷️'], ['/payments', 'Payments', '💳'], ['/analytics', 'Analytics & Reports', '📈'], ['/offers', 'Offers & Promotions', '🎁'], ['/notifications', 'Notifications', '🔔'], ['/support', 'Support & Complaints', '🛟'], ['/logs', 'Activity Logs & Security', '🔐'], ['/settings', 'Website Settings', '⚙️'], ['/profile', 'Admin Profile', '👤']];
export const AdminLayout = () => <Panel base="/admin" items={ITEMS} search />;
const COLORS = ['#b08d3c', '#2f8f5b', '#2a5aa0', '#c0463b', '#d89a2b', '#7a6f60', '#6b4f9a', '#2d8c8c'];
const get = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);

// Generic management table: search + filters + pagination + row actions
function Manage({ res, title, cols, filters = [], actions, params = {}, head, pageSize = 12 }) {
  const [sp] = useSearchParams(), [rows, setRows] = useState([]), [total, setTotal] = useState(0), [q, setQ] = useState(sp.get('q') || ''), [f, setF] = useState({}), [page, setPage] = useState(1), [m, setM] = useState(null), pk = JSON.stringify(params);
  const load = useCallback(() => api.get('/admin/' + res, { params: { q, page, limit: pageSize, ...params, ...f } }).then((r) => { setRows(r.data.items); setTotal(r.data.total); }).catch((e) => setM(err(e))), [res, q, page, f, pk]);
  useEffect(() => { load(); }, [load]);
  const act = async (id, body) => { try { await api.patch(`/admin/${res}/${id}`, body); setM(null); load(); } catch (e) { setM(err(e)); } };
  const del = async (id) => { if (confirm('Delete permanently?')) { await api.delete(`/admin/${res}/${id}`); load(); } };
  return (<div>
    <div className="row between"><h2>{title}</h2>{head}</div>
    <div className="row" style={{ marginBottom: 12 }}><input style={{ maxWidth: 280 }} placeholder="Search…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      {filters.map(({ k, l, options }) => <select key={k} style={{ width: 170 }} value={f[k] || ''} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setPage(1); }}><option value="">{l}</option>{options.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o}</option>))}</select>)}</div>
    <Msg m={m} />
    <div className="tw"><table><thead><tr>{cols.map((c) => <th key={c.l}>{c.l}</th>)}<th>Actions</th></tr></thead><tbody>
      {rows.map((r) => <tr key={r._id}>{cols.map((c) => <td key={c.l}>{c.r ? c.r(r) : String(get(r, c.k) ?? '')}</td>)}<td><div className="row" style={{ gap: 5 }}>{actions?.(r, { act, del, reload: load })}</div></td></tr>)}
      {!rows.length && <tr><td colSpan={cols.length + 1} className="muted">No records</td></tr>}</tbody></table></div>
    <div className="row between" style={{ marginTop: 10 }}><span className="muted">{total} records</span><div className="row"><button className="btn sm" disabled={page < 2} onClick={() => setPage(page - 1)}>‹ Prev</button><span>Page {page}</span><button className="btn sm" disabled={page * pageSize >= total} onClick={() => setPage(page + 1)}>Next ›</button></div></div>
  </div>);
}
const B = (label, onClick, cls = '') => <button key={label} className={'btn sm ' + cls} onClick={onClick}>{label}</button>;
const badge = (k) => (r) => <Badge s={String(get(r, k))} />;

export function AdminDashboard() {
  const [d, setD] = useState(null);
  useEffect(() => { api.get('/admin/stats').then((r) => setD(r.data)); }, []);
  if (!d) return <p>Loading…</p>; const c = d.cards;
  return (<div><h2>Dashboard Overview</h2>
    <div className="grid g4">{[['👥 Customers', c.customers], ['🧑‍🍳 Restaurant owners', c.owners], ['🍽️ Restaurants', c.restaurants], ['📅 Bookings', c.bookings], ['⏳ Pending approvals', c.pendingApprovals], ['🟢 Active users', c.activeUsers], ['❌ Cancelled bookings', c.cancelled], ['💰 Revenue (₹)', c.revenue]].map(([l, v]) => <Stat key={l} label={l} value={v} />)}</div>
    <div className="grid g2" style={{ marginTop: 18 }}>
      <div className="card"><h3>Bookings (14 days)</h3><ResponsiveContainer height={240}><BarChart data={d.bookingChart}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="bookings" fill="#b08d3c" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
      <div className="card"><h3>User growth</h3><ResponsiveContainer height={240}><LineChart data={d.userGrowth}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" /><YAxis allowDecimals={false} /><Tooltip /><Line dataKey="users" stroke="#2f8f5b" strokeWidth={3} /></LineChart></ResponsiveContainer></div></div>
    <div className="card" style={{ marginTop: 18 }}><h3>Recent activities</h3>{d.activities.map((a) => <div className="menuitem" key={a._id}><span><b>{a.actor}</b> — {a.action}</span><span className="muted">{new Date(a.createdAt).toLocaleString()}</span></div>)}</div></div>);
}

export const Users = () => {
  const [view, setView] = useState(null), [edit, setEdit] = useState(null), [hist, setHist] = useState([]);
  const open = async (u) => { setView(u); setHist((await api.get(`/admin/users/${u._id}/bookings`)).data); };
  return (<>
    <Manage res="users" title="User Management" filters={[{ k: 'role', l: 'All roles', options: ['customer', 'owner', 'admin'] }, { k: 'status', l: 'All status', options: ['active', 'pending', 'suspended', 'deactivated'] }]}
      cols={[{ l: 'Name', k: 'name' }, { l: 'Email', k: 'email' }, { l: 'Phone', k: 'phone' }, { l: 'Role', r: (u) => <span className="badge">{u.role}</span> }, { l: 'Status', r: badge('status') }, { l: 'Joined', r: (u) => fmtDate(u.createdAt?.slice(0, 10)) }]}
      actions={(u, { act }) => [B('View', () => open(u)), B('Edit', () => setEdit({ ...u, act })), u.status !== 'active' && B('Activate', () => act(u._id, { status: 'active' }), 'ok'), u.status === 'active' && B('Suspend', () => act(u._id, { status: 'suspended' }), 'danger'), u.status === 'active' && B('Deactivate', () => act(u._id, { status: 'deactivated' })),
        <select key="r" style={{ width: 105, padding: '4px 8px' }} value={u.role} onChange={(e) => act(u._id, { role: e.target.value })}>{['customer', 'owner', 'admin'].map((r) => <option key={r}>{r}</option>)}</select>]} />
    {edit && <FormModal title="Edit user" fields={[{ k: 'name', l: 'Name' }, { k: 'email', l: 'Email' }, { k: 'phone', l: 'Phone' }]} initial={edit} onClose={() => setEdit(null)} onSave={(v) => edit.act(edit._id, v)} />}
    {view && <Modal title={view.name} onClose={() => setView(null)}><p>{view.email} • {view.phone}<br />Role: {view.role} • <Badge s={view.status} /></p><h3>Booking history</h3>{hist.map((b) => <div key={b._id} className="menuitem"><span>{b.restaurant?.name} • {fmtDate(b.date)} {fmtTime(b.time)}</span><Badge s={b.status} /></div>)}{!hist.length && <span className="muted">No bookings</span>}</Modal>}
  </>);
};

export const Restaurants = () => {
  const [edit, setEdit] = useState(null);
  return (<>
    <Manage res="restaurants" title="Restaurant Management" filters={[{ k: 'cuisine', l: 'All cuisines', options: CUISINES }, { k: 'status', l: 'All status', options: ['pending', 'approved', 'rejected', 'suspended'] }, { k: 'type', l: 'Restaurant & Cafe', options: ['restaurant', 'cafe'] }, { k: 'area', l: 'Any area', options: ['Anna Nagar', 'KK Nagar', 'Goripalayam', 'Tamukkam', 'Pasumalai', 'Vaigai', 'Alagar'].map((a) => [a, a]) }]}
      cols={[{ l: 'Name', r: (r) => <b>{r.name}</b> }, { l: 'Type', k: 'type' }, { l: 'Cuisine', r: (r) => r.cuisine?.join(', ') }, { l: 'Address', k: 'address' }, { l: 'Owner', k: 'owner.name' }, { l: 'Rating', k: 'rating' }, { l: 'Verified', r: (r) => (r.verified ? '✔' : '—') }, { l: 'Status', r: badge('status') }]}
      actions={(r, { act }) => [r.status === 'pending' && B('Approve', () => act(r._id, { status: 'approved' }), 'ok'), r.status === 'pending' && B('Reject', () => act(r._id, { status: 'rejected' }), 'danger'), !r.verified && B('Verify', () => act(r._id, { verified: true })), r.status === 'approved' && B('Suspend', () => act(r._id, { status: 'suspended' }), 'danger'), ['suspended', 'rejected'].includes(r.status) && B('Reactivate', () => act(r._id, { status: 'approved' }), 'ok'), B('Edit', () => setEdit({ ...r, act }))]} />
    {edit && <FormModal title="Edit restaurant" fields={[{ k: 'name', l: 'Name' }, { k: 'description', l: 'Description', type: 'textarea' }, { k: 'address', l: 'Address' }, { k: 'phone', l: 'Phone' }, { k: 'email', l: 'Email' }]} initial={edit} onClose={() => setEdit(null)} onSave={(v) => edit.act(edit._id, v)} />}
  </>);
};

export const Owners = () => {
  const [v, setV] = useState(null);
  const open = async (u) => setV((await api.get('/admin/owners/' + u._id)).data);
  return (<>
    <Manage res="users" params={{ role: 'owner' }} title="Owner Management" filters={[{ k: 'status', l: 'All status', options: ['pending', 'active', 'suspended'] }]}
      cols={[{ l: 'Name', k: 'name' }, { l: 'Email', k: 'email' }, { l: 'Phone', k: 'phone' }, { l: 'Verified', r: (u) => (u.verified ? '✔' : '—') }, { l: 'Status', r: badge('status') }]}
      actions={(u, { act }) => [u.status === 'pending' && B('Approve', () => act(u._id, { status: 'active' }), 'ok'), !u.verified && B('Verify', () => act(u._id, { verified: true })), B('Profile & restaurants', () => open(u)), u.status === 'active' && B('Suspend', () => act(u._id, { status: 'suspended' }), 'danger'), u.status === 'suspended' && B('Reactivate', () => act(u._id, { status: 'active' }), 'ok')]} />
    {v && <Modal title={v.user.name} onClose={() => setV(null)}><p>{v.user.email} • {v.user.phone}</p><h3>Restaurants</h3>{v.restaurants.map((r) => <div key={r._id} className="menuitem"><span>{r.name}</span><Badge s={r.status} /></div>)}<h3>Recent activity</h3>{v.activity.map((a) => <div key={a._id} className="menuitem"><span>{a.action}</span><span className="muted">{new Date(a.createdAt).toLocaleDateString()}</span></div>)}{!v.activity.length && <span className="muted">None</span>}</Modal>}
  </>);
};

export const AdminBookings = () => {
  const [v, setV] = useState(null), [sp, setSp] = useState({});
  return (<>
    <Manage res="bookings" title="Booking Management" params={sp} head={<div className="row"><button className="btn sm" onClick={() => setSp({})}>All</button><button className="btn sm" onClick={() => setSp({ status: 'cancelled' })}>Cancellation history</button></div>}
      filters={[{ k: 'status', l: 'All status', options: ['pending', 'confirmed', 'checked-in', 'completed', 'cancelled', 'rejected'] }]}
      cols={[{ l: 'Booking ID', r: (b) => <b>{b.bookingId}</b> }, { l: 'Restaurant', k: 'restaurant.name' }, { l: 'Customer', k: 'user.name' }, { l: 'Date', r: (b) => fmtDate(b.date) }, { l: 'Time', r: (b) => fmtTime(b.time) }, { l: 'Guests', k: 'guests' }, { l: 'Status', r: badge('status') }]}
      actions={(b) => [B('Details', () => setV(b))]} />
    {v && <Modal title={v.bookingId} onClose={() => setV(null)}><p>{v.restaurant?.name}<br />Customer: {v.user?.name} ({v.user?.email}) • {v.phone}<br />{fmtDate(v.date)} {fmtTime(v.time)} • {v.guests} guests • Table {v.table?.number}<br />Fee ₹{v.fee} {v.coupon && `(coupon ${v.coupon})`}<br /><Badge s={v.status} /></p></Modal>}
  </>);
};

export const AdminOrders = () => (
  <Manage res="orders" title="Food Orders" filters={[{ k: 'status', l: 'All status', options: ['placed', 'preparing', 'served', 'completed', 'cancelled'] }]}
    cols={[{ l: 'Order ID', r: (o) => <b>{o.orderId}</b> }, { l: 'Restaurant', k: 'restaurant.name' }, { l: 'Customer', k: 'user.name' }, { l: 'Items', r: (o) => o.items.map((l) => `${l.qty}× ${l.name}`).join(', ') }, { l: 'Total ₹', k: 'total' }, { l: 'Status', r: badge('status') }, { l: 'Placed', r: (o) => new Date(o.createdAt).toLocaleString() }]} />
);

export const AdminReviews = () => (
  <Manage res="reviews" title="Reviews & Moderation" filters={[{ k: 'reported', l: 'Reported?', options: [['true', 'Reported'], ['false', 'Not reported']] }, { k: 'hidden', l: 'Visibility', options: [['true', 'Hidden'], ['false', 'Visible']] }, { k: 'fake', l: 'Fake?', options: [['true', 'Flagged fake']] }]}
    cols={[{ l: 'Restaurant', k: 'restaurant.name' }, { l: 'Customer', k: 'user.name' }, { l: 'Rating', r: (r) => '★'.repeat(r.rating) }, { l: 'Comment', k: 'comment' }, { l: 'Flags', r: (r) => [r.reported && '🚩 reported', r.hidden && '🙈 hidden', r.fake && '⚠ fake'].filter(Boolean).join(' ') }]}
    actions={(r, { act }) => [r.hidden ? B('Restore', () => act(r._id, { hidden: false }), 'ok') : B('Hide', () => act(r._id, { hidden: true }), 'danger'), !r.fake ? B('Flag fake', () => act(r._id, { fake: true })) : B('Clear flag', () => act(r._id, { fake: false })), r.reported && B('Dismiss report', () => act(r._id, { reported: false }))]} />
);

export const Categories = () => {
  const [form, setForm] = useState(null);
  return (<>
    <Manage res="categories" title="Categories & Cuisine Management" head={<button className="btn dark" onClick={() => setForm({ name: '', image: '', type: 'cuisine' })}>+ Add</button>}
      cols={[{ l: 'Image', r: (c) => c.image ? <img src={c.image} width="44" height="34" style={{ objectFit: 'cover', borderRadius: 8 }} /> : '—' }, { l: 'Name', k: 'name' }, { l: 'Type', k: 'type' }, { l: 'Active', r: badge('active') }]}
      actions={(c, { act, del }) => [B('Edit', () => setForm({ ...c, act })), B(c.active ? 'Deactivate' : 'Activate', () => act(c._id, { active: !c.active })), B('Delete', () => del(c._id), 'danger')]} />
    {form && <FormModal title={form._id ? 'Edit category' : 'Add category'} fields={[{ k: 'name', l: 'Name' }, { k: 'type', l: 'Type', options: ['cuisine', 'category'] }, { k: 'image', l: 'Image URL' }]} initial={form} onClose={() => setForm(null)} onSave={(v) => (form._id ? form.act(form._id, v) : api.post('/admin/categories', v)).then(() => window.location.reload())} />}
  </>);
};

export const Payments = () => {
  const [tot, setTot] = useState(null), [rows, setRows] = useState([]);
  useEffect(() => { api.get('/admin/transactions', { params: { limit: 500 } }).then((r) => setRows(r.data.items)); }, []);
  const sum = (f) => rows.filter(f).reduce((s, t) => s + t.amount, 0);
  const csv = () => { const h = 'BookingID,Restaurant,Customer,Amount,Commission,Status,Date\n', b = rows.map((t) => [t.bookingId, t.restaurant?.name, t.user?.name, t.amount, t.commission, t.status, t.createdAt].join(',')).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([h + b], { type: 'text/csv' })); a.download = 'roamdine-payments.csv'; a.click(); };
  return (<div>
    <div className="grid g4" style={{ marginBottom: 16 }}><Stat label="Total collected (₹)" value={sum((t) => t.status === 'success')} /><Stat label="Platform revenue / commission (₹)" value={rows.filter((t) => t.status === 'success').reduce((s, t) => s + t.commission, 0)} /><Stat label="Refund requests" value={rows.filter((t) => t.status === 'refund-requested').length} /><Stat label="Failed payments" value={rows.filter((t) => t.status === 'failed').length} /></div>
    <Manage res="transactions" title="Payments & Transactions" head={<button className="btn dark" onClick={csv}>⬇ Download report</button>} filters={[{ k: 'status', l: 'All transactions', options: ['success', 'failed', 'refund-requested', 'refunded'] }]}
      cols={[{ l: 'Booking', k: 'bookingId' }, { l: 'Restaurant', k: 'restaurant.name' }, { l: 'Customer', k: 'user.name' }, { l: 'Amount ₹', k: 'amount' }, { l: 'Commission ₹', k: 'commission' }, { l: 'Status', r: badge('status') }, { l: 'Date', r: (t) => fmtDate(t.createdAt?.slice(0, 10)) }]}
      actions={(t, { act }) => t.status === 'refund-requested' ? [B('Approve refund', () => act(t._id, { status: 'refunded' }), 'ok')] : []} />
    <p className="muted">Payments are simulated (₹50 booking fee, 10% commission). Integrate Razorpay/Stripe in <code>backend/src/routes/public.js</code> for real charges.</p></div>);
};

export function AdminAnalytics() {
  const [d, setD] = useState(null);
  useEffect(() => { api.get('/admin/analytics').then((r) => setD(r.data)); }, []);
  if (!d) return <p>Loading…</p>;
  const bar = (title, data, key, color = '#b08d3c', x = 'label') => <div className="card"><h3>{title}</h3><ResponsiveContainer height={230}><BarChart data={data}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey={x} tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey={key} fill={color} radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>;
  return (<div><h2>Analytics & Reports</h2><div className="grid g4"><Stat label="Registered users" value={d.totals.users} /><Stat label="Restaurants" value={d.totals.restaurants} /><Stat label="Reviews" value={d.totals.reviews} /><Stat label="Cancellation rate" value={d.cancellationRate + '%'} /></div>
    <div className="grid g2" style={{ marginTop: 18 }}>{bar('Daily bookings', d.daily, 'bookings')}{bar('Weekly bookings', d.weekly, 'bookings', '#2a5aa0')}{bar('Monthly bookings', d.monthly, 'bookings', '#2f8f5b')}
      <div className="card"><h3>User growth</h3><ResponsiveContainer height={230}><LineChart data={d.userGrowth}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" /><YAxis allowDecimals={false} /><Tooltip /><Line dataKey="users" stroke="#c0463b" strokeWidth={3} /></LineChart></ResponsiveContainer></div>
      {bar('Revenue (₹ commission)', d.revenue, 'revenue', '#d89a2b')}{bar('Popular restaurants', d.popularRestaurants, 'bookings', '#b08d3c', 'name')}
      <div className="card"><h3>Popular cuisines</h3><ResponsiveContainer height={230}><PieChart><Pie data={d.popularCuisines} dataKey="value" nameKey="name" outerRadius={80}>{d.popularCuisines.map((_, i) => <Cell key={i} fill={COLORS[i % 8]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></div>
      {bar('Top rated restaurants', d.topRated, 'rating', '#2f8f5b', 'name')}</div></div>);
}

export const Offers = () => {
  const [form, setForm] = useState(null), [use, setUse] = useState(null);
  return (<>
    <Manage res="offers" title="Offers & Promotions" head={<button className="btn dark" onClick={() => setForm({ code: 'FEAST' + Math.floor(Math.random() * 90 + 10), title: '', discount: 10, start: new Date().toISOString().slice(0, 10), end: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10), usageLimit: 100 })}>+ Create offer</button>}
      cols={[{ l: 'Code', r: (o) => <b>{o.code}</b> }, { l: 'Title', k: 'title' }, { l: 'Discount', r: (o) => o.discount + '%' }, { l: 'Valid', r: (o) => `${fmtDate(o.start?.slice(0, 10))} → ${fmtDate(o.end?.slice(0, 10))}` }, { l: 'Used', r: (o) => `${o.used}/${o.usageLimit}` }, { l: 'Active', r: badge('active') }]}
      actions={(o, { act, del }) => [B(o.active ? 'Deactivate' : 'Activate', () => act(o._id, { active: !o.active })), B('Usage', () => setUse(o)), B('Delete', () => del(o._id), 'danger')]} />
    {form && <FormModal title="Create offer" fields={[{ k: 'code', l: 'Coupon code' }, { k: 'title', l: 'Title' }, { k: 'discount', l: 'Discount %', type: 'number' }, { k: 'start', l: 'Start date', type: 'date' }, { k: 'end', l: 'End date', type: 'date' }, { k: 'usageLimit', l: 'Usage limit', type: 'number' }]} initial={form} onClose={() => setForm(null)} onSave={(v) => api.post('/admin/offers', v).then(() => window.location.reload())} />}
    {use && <Modal title={use.code} onClose={() => setUse(null)}><p>Used <b>{use.used}</b> of {use.usageLimit} times.</p></Modal>}
  </>);
};

export const Notifications = () => {
  const [f, setF] = useState({ title: '', message: '', audience: 'all', type: 'general' }), [m, setM] = useState(null), [k, setK] = useState(0);
  const send = async () => { try { await api.post('/admin/notifications', f); setF({ ...f, title: '', message: '' }); setM({ t: 'ok', text: 'Notification sent' }); setK(k + 1); } catch (e) { setM(err(e)); } };
  return (<div><div className="card" style={{ maxWidth: 640, marginBottom: 18 }}><h3>Send notification</h3>
    <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}><Field label="Audience"><select value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value })}><option value="all">Everyone</option><option value="customers">Customers</option><option value="owners">Owners</option></select></Field><Field label="Type"><select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>{['general', 'booking', 'promo', 'maintenance'].map((t) => <option key={t}>{t}</option>)}</select></Field></div>
    <Field label="Title"><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field><Field label="Message"><textarea rows={3} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></Field><Msg m={m} /><button className="btn dark" onClick={send}>Send</button></div>
    <Manage key={k} res="notifications" title="Notification history" cols={[{ l: 'Title', k: 'title' }, { l: 'Message', k: 'message' }, { l: 'Audience', k: 'audience' }, { l: 'Type', k: 'type' }, { l: 'Sent', r: (n) => new Date(n.createdAt).toLocaleString() }]} actions={(n, { del }) => [B('Delete', () => del(n._id), 'danger')]} /></div>);
};

export const Support = () => {
  const [v, setV] = useState(null), [txt, setTxt] = useState('');
  const reply = async () => { const { data } = await api.post(`/admin/tickets/${v._id}/reply`, { text: txt }); setV({ ...v, ...data }); setTxt(''); };
  return (<>
    <Manage res="tickets" title="Support & Complaints" filters={[{ k: 'status', l: 'All status', options: ['open', 'in-progress', 'resolved'] }, { k: 'type', l: 'All types', options: [['customer', 'Customer complaints'], ['restaurant', 'Restaurant complaints'], ['dispute', 'Booking disputes']] }]}
      cols={[{ l: 'Subject', r: (t) => <b>{t.subject}</b> }, { l: 'From', k: 'user.name' }, { l: 'Type', k: 'type' }, { l: 'Agent', k: 'agent' }, { l: 'Status', r: badge('status') }]}
      actions={(t, { act }) => [B('Open', () => setV(t)), t.status !== 'resolved' && B('Resolve', () => act(t._id, { status: 'resolved' }), 'ok'), B('Assign to me', () => act(t._id, { agent: 'Support Agent', status: 'in-progress' }))]} />
    {v && <Modal title={v.subject} onClose={() => setV(null)}><p>{v.message}</p><Badge s={v.status} /> {v.agent && <span className="badge">Agent: {v.agent}</span>}<hr />{v.replies?.map((r, i) => <div key={i} className="menuitem"><span><b>{r.by}:</b> {r.text}</span></div>)}<div className="row" style={{ marginTop: 10 }}><input className="grow" placeholder="Reply…" value={txt} onChange={(e) => setTxt(e.target.value)} /><button className="btn dark sm" onClick={reply}>Send</button></div></Modal>}
  </>);
};

export const Logs = () => {
  const [t, setT] = useState('');
  return <Manage res="logs" title="Activity Logs & Security" params={t ? { logType: t } : {}} pageSize={20}
    filters={[]} head={<select style={{ width: 230 }} value={t} onChange={(e) => setT(e.target.value)}><option value="">All logs</option>{[['login', 'Login history'], ['failed-login', 'Failed login attempts'], ['user-change', 'User account changes'], ['approval', 'Restaurant approvals'], ['suspension', 'Suspension history'], ['booking', 'Booking actions'], ['security', 'Security alerts'], ['admin', 'Admin activity']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}
    cols={[{ l: 'Time', r: (l) => new Date(l.createdAt).toLocaleString() }, { l: 'Type', r: (l) => <span className="badge">{l.type}</span> }, { l: 'Actor', k: 'actor' }, { l: 'Action', k: 'action' }, { l: 'Detail', k: 'detail' }]} />;
};

export function AdminSettings() {
  const [s, setS] = useState(null), [m, setM] = useState(null);
  useEffect(() => { api.get('/admin/settings').then((r) => setS(r.data)); }, []);
  if (!s) return null; const up = (k, v) => setS({ ...s, [k]: v });
  const save = async () => { try { await api.put('/admin/settings', s); setM({ t: 'ok', text: 'Settings saved' }); } catch (e) { setM(err(e)); } };
  const txt = (k, l, area) => <Field label={l}>{area ? <textarea rows={3} value={s[k] || ''} onChange={(e) => up(k, e.target.value)} /> : <input value={s[k] || ''} onChange={(e) => up(k, e.target.value)} />}</Field>;
  return (<div><div className="row between"><h2>Website Settings</h2><button className="btn dark" onClick={save}>Save settings</button></div><Msg m={m} />
    <div className="grid g2"><div className="card">{txt('siteName', 'Website name')}{txt('logo', 'Logo URL')}{txt('contactEmail', 'Contact email')}{txt('contactPhone', 'Contact phone')}{txt('address', 'Address')}</div>
      <div className="card"><Field label="Booking fee (₹)"><input type="number" value={s.bookingFee ?? 50} onChange={(e) => up('bookingFee', +e.target.value)} /></Field><Field label="Platform commission %"><input type="number" value={s.commissionPercent ?? 10} onChange={(e) => up('commissionPercent', +e.target.value)} /></Field>
        {[['emailNotifications', 'Email notifications'], ['smsNotifications', 'SMS notifications'], ['maintenance', '🚧 Maintenance mode (blocks customer site)']].map(([k, l]) => <label key={k} style={{ textTransform: 'none', margin: '8px 0' }}><input type="checkbox" style={{ width: 'auto' }} checked={!!s[k]} onChange={(e) => up(k, e.target.checked)} /> {l}</label>)}</div>
      <div className="card">{txt('privacyPolicy', 'Privacy policy', 1)}</div><div className="card">{txt('terms', 'Terms & conditions', 1)}</div></div></div>);
}
export const AdminProfile = () => <Profile embedded />;
