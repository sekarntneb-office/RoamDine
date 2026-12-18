import { Router } from 'express';
import { Restaurant, Table, Booking, Review, Transaction, Order } from '../models.js';
import { auth, httpErr, nowIST, genSlots, log, ACTIVE } from '../util.js';

const r = Router();
r.use(auth('owner'));

const pick = async (req) => {
  const q = { owner: req.user._id }, id = req.query.restaurant || req.body?.restaurant;
  if (id) q._id = id;
  const rest = await Restaurant.findOne(q);
  if (!rest) throw httpErr(404, 'No restaurant found. Add your restaurant first.');
  return rest;
};
const FIELDS = ['name', 'description', 'images', 'address', 'phone', 'email', 'cuisine', 'type', 'openTime', 'closeTime', 'facilities', 'isOpen', 'priceForTwo', 'menu', 'slots', 'blockedDates', 'autoConfirm'];
const apply = (doc, b) => {
  for (const k of FIELDS) if (b[k] !== undefined) doc[k] = b[k];
  if (b.lat !== undefined && b.lng !== undefined && b.lat !== '') doc.location = { type: 'Point', coordinates: [+b.lng, +b.lat] };
  if (b.openTime || b.closeTime) if (!b.slots) doc.slots = genSlots(doc.openTime, doc.closeTime);
};

r.get('/restaurants', async (req, res) => res.json(await Restaurant.find({ owner: req.user._id })));
r.post('/restaurants', async (req, res) => {
  const d = new Restaurant({ owner: req.user._id, status: 'pending' }); apply(d, req.body);
  if (!d.slots?.length) d.slots = genSlots(d.openTime, d.closeTime);
  await d.save();
  const layout = [[2, 15, 20], [2, 45, 20], [4, 15, 55], [4, 45, 55], [6, 75, 40]];
  await Table.insertMany(layout.map(([capacity, x, y], i) => ({ restaurant: d._id, number: 'T' + (i + 1), capacity, x, y })));
  log('approval', req.user.name, 'New restaurant submitted for approval', d.name);
  res.status(201).json(d);
});
r.put('/restaurants/:id', async (req, res) => {
  const d = await Restaurant.findOne({ _id: req.params.id, owner: req.user._id });
  if (!d) throw httpErr(404, 'Not found'); apply(d, req.body); await d.save(); res.json(d);
});

const months = (n) => { const [y, m] = nowIST().date.split('-').map(Number); return Array.from({ length: n }, (_, i) => { const d = new Date(Date.UTC(y, m - 1 - (n - 1 - i), 1)); return d.toISOString().slice(0, 7); }); };
const lastDays = (n) => { const base = new Date(nowIST().date); return Array.from({ length: n }, (_, i) => { const d = new Date(base); d.setUTCDate(d.getUTCDate() - (n - 1 - i)); return d.toISOString().slice(0, 10); }); };
const countBy = (arr, fn) => arr.reduce((m, x) => ((m[fn(x)] = (m[fn(x)] || 0) + 1), m), {});

r.get('/stats', async (req, res) => {
  const rest = await pick(req), now = nowIST();
  const all = await Booking.find({ restaurant: rest._id }).populate('user', 'name').populate('table', 'number').sort('-createdAt');
  const tables = await Table.find({ restaurant: rest._id, active: true });
  const occupied = new Set(all.filter((b) => b.date === now.date && b.status === 'checked-in').map((b) => String(b.table?._id)));
  const wk = countBy(all, (b) => b.date), mo = countBy(all, (b) => b.date.slice(0, 7)), st = countBy(all, (b) => b.status);
  res.json({
    restaurant: { _id: rest._id, name: rest.name, status: rest.status },
    cards: {
      totalBookings: all.length, todayReservations: all.filter((b) => b.date === now.date).length,
      totalCustomers: new Set(all.map((b) => String(b.user?._id))).size, occupiedTables: occupied.size,
      availableTables: Math.max(0, tables.length - occupied.size), avgRating: rest.rating,
      pending: st.pending || 0, cancelled: st.cancelled || 0,
    },
    weekly: lastDays(7).map((d) => ({ label: d.slice(5), bookings: wk[d] || 0 })),
    monthly: months(6).map((m) => ({ label: m, bookings: mo[m] || 0 })),
    statusOverview: Object.entries(st).map(([name, value]) => ({ name, value })),
    recent: all.slice(0, 8),
    upcoming: all.filter((b) => ACTIVE.includes(b.status) && b.date >= now.date).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 8),
    activity: all.slice(0, 6).map((b) => ({ who: b.user?.name || b.name, what: `booked ${b.table?.number || ''} for ${b.guests}`, when: b.createdAt, status: b.status })),
  });
});

r.get('/analytics', async (req, res) => {
  const rest = await pick(req), all = await Booking.find({ restaurant: rest._id });
  const tx = await Transaction.find({ restaurant: rest._id, status: 'success' });
  const byTime = countBy(all, (b) => b.time), byDay = countBy(all, (b) => b.date);
  res.json({
    peakHours: Object.entries(byTime).map(([label, bookings]) => ({ label, bookings })).sort((a, b) => a.label.localeCompare(b.label)),
    last14: lastDays(14).map((d) => ({ label: d.slice(5), bookings: byDay[d] || 0 })),
    avgGuests: all.length ? +(all.reduce((s, b) => s + b.guests, 0) / all.length).toFixed(1) : 0,
    cancellationRate: all.length ? Math.round((all.filter((b) => b.status === 'cancelled').length / all.length) * 100) : 0,
    completed: all.filter((b) => b.status === 'completed').length, fees: tx.reduce((s, t) => s + t.amount, 0),
  });
});

r.get('/bookings', async (req, res) => {
  const rest = await pick(req), { q, date, status } = req.query, f = { restaurant: rest._id };
  if (date) f.date = date; if (status) f.status = status;
  if (q) f.$or = [{ bookingId: new RegExp(q, 'i') }, { name: new RegExp(q, 'i') }, { phone: new RegExp(q, 'i') }];
  res.json(await Booking.find(f).populate('table', 'number capacity').populate('user', 'email').populate('restaurant', 'name').sort('-date -time'));
});
const FLOW = { pending: ['confirmed', 'rejected', 'cancelled'], confirmed: ['checked-in', 'cancelled'], 'checked-in': ['completed'] };
r.patch('/bookings/:id', async (req, res) => {
  const mine = (await Restaurant.find({ owner: req.user._id }).select('_id')).map((x) => x._id);
  const b = await Booking.findOne({ _id: req.params.id, restaurant: { $in: mine } });
  if (!b) throw httpErr(404, 'Booking not found');
  if (req.body.table) {
    const clash = await Booking.findOne({ _id: { $ne: b._id }, table: req.body.table, date: b.date, time: b.time, status: { $in: ACTIVE } });
    if (clash) throw httpErr(409, 'Table already taken for that slot'); b.table = req.body.table;
  }
  if (req.body.status) {
    if (!FLOW[b.status]?.includes(req.body.status)) throw httpErr(400, `Cannot change ${b.status} → ${req.body.status}`);
    b.status = req.body.status;
    if (['cancelled', 'rejected'].includes(b.status)) await Transaction.updateOne({ booking: b._id, status: 'success' }, { status: 'refund-requested' });
  }
  await b.save(); log('booking', req.user.name, `Booking ${b.bookingId} → ${b.status}`, 'owner action');
  res.json(await Booking.findById(b._id).populate('table', 'number capacity'));
});

r.get('/tables', async (req, res) => {
  const rest = await pick(req), now = nowIST();
  const busy = await Booking.find({ restaurant: rest._id, date: now.date, status: { $in: ['confirmed', 'checked-in'] } });
  const tables = await Table.find({ restaurant: rest._id }).sort('number');
  res.json(tables.map((t) => ({ ...t.toObject(), todayBookings: busy.filter((b) => String(b.table) === String(t._id)).map((b) => ({ time: b.time, status: b.status })) })));
});
r.post('/tables', async (req, res) => {
  const rest = await pick(req); const { number, capacity, type, x, y } = req.body;
  if (!number) throw httpErr(400, 'Table number required');
  res.status(201).json(await Table.create({ restaurant: rest._id, number, capacity, type, x: x ?? 20, y: y ?? 20 }));
});
r.put('/tables/:id', async (req, res) => {
  const mine = (await Restaurant.find({ owner: req.user._id }).select('_id')).map((x) => x._id);
  const t = await Table.findOne({ _id: req.params.id, restaurant: { $in: mine } });
  if (!t) throw httpErr(404, 'Table not found');
  for (const k of ['number', 'capacity', 'type', 'active', 'maintenance', 'x', 'y']) if (req.body[k] !== undefined) t[k] = req.body[k];
  await t.save(); res.json(t);
});
r.delete('/tables/:id', async (req, res) => {
  const mine = (await Restaurant.find({ owner: req.user._id }).select('_id')).map((x) => x._id);
  const t = await Table.findOne({ _id: req.params.id, restaurant: { $in: mine } });
  if (!t) throw httpErr(404, 'Table not found');
  if (await Booking.findOne({ table: t._id, status: { $in: ACTIVE }, date: { $gte: nowIST().date } })) { t.active = false; await t.save(); return res.json({ deactivated: true }); }
  await t.deleteOne(); res.json({ deleted: true });
});

const OFLOW = { placed: ['preparing', 'cancelled'], preparing: ['served', 'cancelled'], served: ['completed'] };
r.get('/orders', async (req, res) => {
  const rest = await pick(req), f = { restaurant: rest._id }; if (req.query.status) f.status = req.query.status;
  res.json(await Order.find(f).populate('user', 'name phone').populate({ path: 'booking', select: 'bookingId time table', populate: { path: 'table', select: 'number' } }).sort('-createdAt'));
});
r.patch('/orders/:id', async (req, res) => {
  const mine = (await Restaurant.find({ owner: req.user._id }).select('_id')).map((x) => x._id);
  const o = await Order.findOne({ _id: req.params.id, restaurant: { $in: mine } });
  if (!o) throw httpErr(404, 'Order not found');
  if (!OFLOW[o.status]?.includes(req.body.status)) throw httpErr(400, `Cannot change ${o.status} → ${req.body.status}`);
  o.status = req.body.status; await o.save(); log('order', req.user.name, `Order ${o.orderId} → ${o.status}`, 'owner action'); res.json(o);
});

r.get('/customers', async (req, res) => {
  const rest = await pick(req);
  const rows = await Booking.aggregate([{ $match: { restaurant: rest._id } }, { $group: { _id: '$user', name: { $last: '$name' }, phone: { $last: '$phone' }, visits: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } }, last: { $max: '$date' } } }, { $sort: { visits: -1 } }]);
  res.json(rows);
});
r.get('/reviews', async (req, res) => {
  const rest = await pick(req);
  res.json(await Review.find({ restaurant: rest._id, hidden: false }).populate('user', 'name').sort('-createdAt'));
});

export default r;
