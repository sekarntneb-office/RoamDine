import { Router } from 'express';
import { Restaurant, Table, Booking, Review, User, Transaction, Offer, Category, Notification, Setting, Order } from '../models.js';
import { auth, km, httpErr, nowIST, ACTIVE, bookingCode, orderCode, log } from '../util.js';

const r = Router();
const decorate = (doc, lat, lng) => {
  const o = doc.toObject ? doc.toObject() : doc;
  if (lat != null && !isNaN(lat)) {
    const [lo, la] = o.location.coordinates, d = km(lat, lng, la, lo);
    o.distanceKm = +d.toFixed(1); o.etaMin = Math.max(1, Math.round(((d * 1.3) / 28) * 60)); // rough road estimate; frontend upgrades with OSRM
  }
  return o;
};
const rx = (s) => new RegExp(String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

// ---- restaurants
r.get('/restaurants', async (req, res) => {
  const { q, area, cuisine, type, minRating, maxPrice, maxDistance, sort = 'rating', limit = 50 } = req.query;
  const lat = req.query.lat ? +req.query.lat : null, lng = req.query.lng ? +req.query.lng : null;
  const f = { status: 'approved' };
  if (q) f.$or = [{ name: rx(q) }, { cuisine: rx(q) }];
  if (area) f.address = rx(area);
  if (cuisine) f.cuisine = rx(cuisine);
  if (type) f.type = type;
  if (minRating) f.rating = { $gte: +minRating };
  if (maxPrice) f.priceForTwo = { $lte: +maxPrice };
  let list = (await Restaurant.find(f).select('-menu').limit(200)).map((d) => decorate(d, lat, lng));
  if (maxDistance && lat != null) list = list.filter((x) => x.distanceKm <= +maxDistance);
  const sorters = { rating: (a, b) => b.rating - a.rating, popular: (a, b) => b.bookingCount - a.bookingCount, distance: (a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9), price: (a, b) => a.priceForTwo - b.priceForTwo };
  list.sort(sorters[sort] || sorters.rating);
  res.json(list.slice(0, +limit));
});

r.get('/restaurants/:id', async (req, res) => {
  const d = await Restaurant.findOne({ _id: req.params.id, status: 'approved' });
  if (!d) throw httpErr(404, 'Restaurant not found');
  const reviews = await Review.find({ restaurant: d._id, hidden: false }).populate('user', 'name').sort('-createdAt').limit(30);
  res.json({ ...decorate(d, req.query.lat ? +req.query.lat : null, +req.query.lng), reviews });
});

r.get('/restaurants/:id/availability', async (req, res) => {
  const { date, time, guests = 1 } = req.query, g = +guests;
  const rest = await Restaurant.findById(req.params.id);
  if (!rest || !date) throw httpErr(400, 'Restaurant and date required');
  const tables = await Table.find({ restaurant: rest._id, active: true }).sort('number');
  const booked = await Booking.find({ restaurant: rest._id, date, status: { $in: ACTIVE } });
  const takenAt = (t) => new Set(booked.filter((b) => b.time === t).map((b) => String(b.table)));
  const now = nowIST(), blocked = rest.blockedDates.includes(date) || !rest.isOpen;
  const slots = rest.slots.map((s) => {
    const tk = takenAt(s), past = date < now.date || (date === now.date && s <= now.time);
    const free = blocked || past ? 0 : tables.filter((t) => !t.maintenance && !tk.has(String(t._id)) && t.capacity >= g).length;
    return { time: s, available: free > 0, freeTables: free, past };
  });
  let layout = [];
  if (time) {
    const tk = takenAt(time);
    layout = tables.map((t) => ({ ...t.toObject(), state: t.maintenance ? 'maintenance' : tk.has(String(t._id)) ? 'booked' : t.capacity < g ? 'too-small' : 'available' }));
  }
  res.json({ slots, tables: layout, blocked });
});

r.post('/restaurants/:id/favourite', auth(), async (req, res) => {
  const i = req.user.favourites.findIndex((x) => String(x) === req.params.id);
  if (i >= 0) req.user.favourites.splice(i, 1); else req.user.favourites.push(req.params.id);
  await req.user.save(); res.json({ favourites: req.user.favourites });
});

r.post('/restaurants/:id/reviews', auth('customer'), async (req, res) => {
  const rating = Math.min(5, Math.max(1, +req.body.rating));
  await Review.findOneAndUpdate({ restaurant: req.params.id, user: req.user._id }, { rating, comment: req.body.comment, hidden: false }, { upsert: true });
  const all = await Review.find({ restaurant: req.params.id, hidden: false });
  await Restaurant.findByIdAndUpdate(req.params.id, { rating: +(all.reduce((s, x) => s + x.rating, 0) / all.length).toFixed(1), reviewCount: all.length });
  res.status(201).json({ ok: true });
});
r.post('/reviews/:id/report', auth(), async (req, res) => {
  await Review.findByIdAndUpdate(req.params.id, { reported: true, reportReason: req.body.reason || 'Inappropriate' }); res.json({ ok: true });
});

// ---- bookings
const pop = (q) => q.populate('restaurant', 'name images address phone location').populate('table', 'number capacity type');
r.post('/bookings', auth('customer'), async (req, res) => {
  const { restaurant, table, date, time, guests, name, phone, couponCode } = req.body;
  const rest = await Restaurant.findOne({ _id: restaurant, status: 'approved' }), t = await Table.findOne({ _id: table, restaurant });
  if (!rest || !t || !t.active || t.maintenance) throw httpErr(400, 'Table not available');
  const now = nowIST();
  if (!date || !time || date < now.date || (date === now.date && time <= now.time)) throw httpErr(400, 'Choose a future date & time');
  if (!rest.slots.includes(time) || rest.blockedDates.includes(date) || !rest.isOpen) throw httpErr(400, 'Restaurant is not taking bookings for this slot');
  if (t.capacity < +guests) throw httpErr(400, `This table seats only ${t.capacity}`);
  if (await Booking.findOne({ table: t._id, date, time, status: { $in: ACTIVE } })) throw httpErr(409, 'Sorry, someone just booked this table. Pick another.');
  let fee = 50, coupon;
  if (couponCode) {
    const o = await Offer.findOne({ code: couponCode.toUpperCase(), active: true, start: { $lte: new Date() }, end: { $gte: new Date() } });
    if (!o || o.used >= o.usageLimit) throw httpErr(400, 'Invalid or expired coupon');
    fee = Math.round(fee * (1 - o.discount / 100)); coupon = o.code; o.used++; await o.save();
  }
  const b = await Booking.create({ bookingId: bookingCode(), user: req.user._id, restaurant, table, date, time, guests, name: name || req.user.name, phone: phone || req.user.phone, status: rest.autoConfirm ? 'confirmed' : 'pending', fee, coupon });
  await Transaction.create({ booking: b._id, bookingId: b.bookingId, user: req.user._id, restaurant, amount: fee, commission: Math.round(fee * 0.1) });
  await Restaurant.findByIdAndUpdate(restaurant, { $inc: { bookingCount: 1 } });
  res.status(201).json(await pop(Booking.findById(b._id)));
});
r.get('/bookings/mine', auth(), async (req, res) => res.json(await pop(Booking.find({ user: req.user._id }).sort('-date -time'))));
r.get('/bookings/:id', auth(), async (req, res) => {
  const b = await pop(Booking.findOne({ _id: req.params.id, user: req.user._id }));
  if (!b) throw httpErr(404, 'Booking not found'); res.json(b);
});
r.patch('/bookings/:id/cancel', auth(), async (req, res) => {
  const b = await Booking.findOne({ _id: req.params.id, user: req.user._id });
  if (!b || !['pending', 'confirmed'].includes(b.status)) throw httpErr(400, 'This booking cannot be cancelled');
  b.status = 'cancelled'; await b.save();
  await Transaction.updateOne({ booking: b._id, status: 'success' }, { status: 'refund-requested' });
  log('booking', req.user.name, 'Booking cancelled by customer', b.bookingId);
  res.json(await pop(Booking.findById(b._id)));
});

// ---- food orders (pay at the restaurant)
const opop = (q) => q.populate('restaurant', 'name images').populate({ path: 'booking', select: 'bookingId date time table', populate: { path: 'table', select: 'number' } });
r.post('/orders', auth('customer'), async (req, res) => {
  const { restaurant, items, booking, note } = req.body;
  const rest = await Restaurant.findOne({ _id: restaurant, status: 'approved' });
  if (!rest) throw httpErr(404, 'Restaurant not found');
  if (!rest.isOpen) throw httpErr(400, 'This restaurant is not taking orders right now');
  if (!Array.isArray(items) || !items.length) throw httpErr(400, 'Please add at least one item to your order');
  const lines = items.map((it) => {
    const m = rest.menu.find((x) => x.name === it.name && x.category === it.category), qty = Math.floor(+it.qty);
    if (!m || !(qty >= 1 && qty <= 20)) throw httpErr(400, `Invalid item or quantity: ${it.name}`);
    return { name: m.name, category: m.category, price: m.price, qty };
  });
  let bk = null;
  if (booking) { bk = await Booking.findOne({ _id: booking, user: req.user._id, restaurant, status: { $in: ACTIVE } }); if (!bk) throw httpErr(400, 'The selected booking is not valid for this restaurant'); }
  const total = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const o = await Order.create({ orderId: orderCode(), user: req.user._id, restaurant, booking: bk?._id, items: lines, total, note: String(note || '').slice(0, 200) });
  res.status(201).json(await opop(Order.findById(o._id)));
});
r.get('/orders/mine', auth(), async (req, res) => res.json(await opop(Order.find({ user: req.user._id }).sort('-createdAt'))));
r.patch('/orders/:id/cancel', auth(), async (req, res) => {
  const o = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!o || o.status !== 'placed') throw httpErr(400, 'This order can no longer be cancelled');
  o.status = 'cancelled'; await o.save(); res.json(await opop(Order.findById(o._id)));
});

// ---- misc public
r.get('/categories', async (_, res) => res.json(await Category.find({ active: true })));
r.get('/notifications', async (_, res) => res.json(await Notification.find({ audience: { $in: ['all', 'customers'] } }).sort('-createdAt').limit(10)));
r.get('/settings', async (_, res) => res.json((await Setting.findOne({ key: 'site' }))?.value || {}));

export default r;
