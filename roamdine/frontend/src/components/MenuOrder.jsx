import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import api, { err } from '../api';
import { useAuth } from '../context';
import { Modal, Msg } from './ui';
import { fmtDate, fmtTime, today } from '../utils';

const TABS = [['Food', '🍽️'], ['Desserts', '🍨'], ['Fresh Juice', '🍹'], ['Soft Drinks', '🥤']];
const key = (m) => `${m.category}|${m.name}`;

// Menu with quantity selectors, live total and "Place Order"
export default function MenuOrder({ r }) {
  const { user } = useAuth(), nav = useNavigate(), loc = useLocation(), [sp] = useSearchParams();
  const [tab, setTab] = useState('Food'), [cart, setCart] = useState({}), [bookings, setBookings] = useState([]), [booking, setBooking] = useState(sp.get('booking') || ''), [note, setNote] = useState('');
  const [msg, setMsg] = useState(null), [busy, setBusy] = useState(false), [done, setDone] = useState(null);
  const menu = r.menu || [];
  useEffect(() => {
    if (user?.role !== 'customer') return;
    api.get('/bookings/mine').then((x) => setBookings(x.data.filter((b) => b.restaurant?._id === r._id && ['pending', 'confirmed', 'checked-in'].includes(b.status) && b.date >= today()))).catch(() => {});
  }, [user, r._id]);

  const lines = useMemo(() => menu.filter((m) => cart[key(m)]).map((m) => ({ ...m, qty: cart[key(m)] })), [cart, menu]);
  const total = lines.reduce((s, l) => s + l.price * l.qty, 0), count = lines.reduce((s, l) => s + l.qty, 0);
  const set = (m, d) => setCart((c) => { const q = Math.max(0, Math.min(20, (c[key(m)] || 0) + d)), n = { ...c }; q ? (n[key(m)] = q) : delete n[key(m)]; return n; });
  const qtyIn = (cat) => menu.filter((m) => m.category === cat).reduce((s, m) => s + (cart[key(m)] || 0), 0);

  const place = async () => {
    if (!user) return nav('/login', { state: { from: loc.pathname + loc.search } });
    if (user.role !== 'customer') return setMsg('Please log in with a customer account to place an order.');
    setBusy(true); setMsg(null);
    try {
      const { data } = await api.post('/orders', { restaurant: r._id, booking: booking || undefined, note, items: lines.map((l) => ({ name: l.name, category: l.category, qty: l.qty })) });
      setDone(data); setCart({}); setNote('');
    } catch (e) { setMsg(err(e)); } finally { setBusy(false); }
  };

  return (
    <div>
      <div className="tabs">{TABS.map(([t, i]) => <button key={t} className={'tab ' + (tab === t ? 'on' : '')} onClick={() => setTab(t)}>{i} {t}{qtyIn(t) > 0 && <span className="badge" style={{ marginLeft: 6 }}>{qtyIn(t)}</span>}</button>)}</div>
      <div className="card">
        {menu.filter((m) => m.category === tab).map((m) => (
          <div key={key(m)} className="menuitem" style={{ alignItems: 'center' }}>
            <span><i className={'veg ' + (m.veg ? '' : 'nv')} />{m.name}<span className="muted"> — ₹{m.price}</span></span>
            {cart[key(m)] ? <span className="qty"><button onClick={() => set(m, -1)} aria-label="Decrease">−</button><b>{cart[key(m)]}</b><button onClick={() => set(m, 1)} aria-label="Increase">+</button></span>
              : <button className="btn sm" onClick={() => set(m, 1)}>+ Add</button>}
          </div>))}
        {!menu.some((m) => m.category === tab) && <span className="muted">No items in this section.</span>}
      </div>

      <div className="cart">
        <div className="row between"><h3 style={{ margin: 0 }}>🛒 Your order</h3><span className="muted">{count} item{count === 1 ? '' : 's'}</span></div>
        {!lines.length && <p className="muted" style={{ margin: '8px 0 0' }}>Tap “+ Add” on any food, dessert, juice or soft drink to start your order.</p>}
        {lines.map((l) => <div key={key(l)} className="menuitem"><span>{l.qty} × {l.name}</span><b>₹{l.price * l.qty}</b></div>)}
        {lines.length > 0 && <>
          <div className="row between" style={{ padding: '10px 0', fontSize: '1.15rem' }}><b>Total amount</b><b style={{ color: 'var(--gold2)' }}>₹{total}</b></div>
          {user?.role === 'customer' && bookings.length > 0 && <div className="field"><label>Serve at my table booking (optional)</label><select value={booking} onChange={(e) => setBooking(e.target.value)}><option value="">Walk-in / no booking</option>{bookings.map((b) => <option key={b._id} value={b._id}>{b.bookingId} • {fmtDate(b.date)} {fmtTime(b.time)} • Table {b.table?.number}</option>)}</select></div>}
          <div className="field"><label>Note for the kitchen (optional)</label><input maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. less spicy" /></div>
          <Msg m={msg} />
          <button className="btn dark" style={{ width: '100%', justifyContent: 'center' }} disabled={busy} onClick={place}>{busy ? 'Placing order…' : user ? `Place Order • ₹${total}` : 'Login to place order'}</button>
          <p className="muted" style={{ fontSize: '.78rem', margin: '8px 0 0' }}>Payment is made at the restaurant.</p>
        </>}
      </div>

      {done && <Modal title="Order placed successfully" onClose={() => setDone(null)}>
        <p>Your order <b>{done.orderId}</b> has been sent to <b>{done.restaurant?.name}</b>.</p>
        {done.items.map((l, i) => <div key={i} className="menuitem"><span>{l.qty} × {l.name}</span><b>₹{l.price * l.qty}</b></div>)}
        <div className="row between" style={{ padding: '10px 0' }}><b>Total amount</b><b>₹{done.total}</b></div>
        <p className="muted">Please pay at the restaurant. You can track this order in My Orders.</p>
        <div className="row"><Link className="btn dark" to="/my-orders" onClick={() => setDone(null)}>View my orders</Link><button className="btn" onClick={() => setDone(null)}>Close</button></div>
      </Modal>}
    </div>
  );
}
