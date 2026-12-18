import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { User, Restaurant, Booking, Review, Category, Offer, Notification, Ticket, ActivityLog, Transaction, Setting, Order } from '../models.js';
import { auth, httpErr, log, nowIST } from '../util.js';

const r = Router();
r.use(auth('admin'));

const RES = {
  users: { M: User, search: ['name', 'email', 'phone'], sel: '-password -resetToken -resetExpires', edit: ['name', 'email', 'phone', 'status', 'role', 'verified'], logType: 'user-change' },
  restaurants: { M: Restaurant, search: ['name', 'address'], sel: '-menu', pop: [['owner', 'name email']], edit: ['name', 'description', 'address', 'phone', 'email', 'status', 'verified', 'cuisine', 'type'], logType: 'approval' },
  bookings: { M: Booking, search: ['bookingId', 'name', 'phone'], pop: [['restaurant', 'name'], ['user', 'name email'], ['table', 'number']], edit: ['status'], logType: 'booking' },
  reviews: { M: Review, search: ['comment'], pop: [['restaurant', 'name'], ['user', 'name']], edit: ['hidden', 'fake', 'reported'], logType: 'moderation' },
  categories: { M: Category, search: ['name'], edit: ['name', 'image', 'type', 'active'], create: true },
  offers: { M: Offer, search: ['code', 'title'], edit: ['title', 'discount', 'start', 'end', 'usageLimit', 'active'], create: true },
  notifications: { M: Notification, search: ['title', 'message'], edit: ['title', 'message'], create: true },
  tickets: { M: Ticket, search: ['subject', 'message'], pop: [['user', 'name email'], ['restaurant', 'name']], edit: ['status', 'agent'], create: true },
  orders: { M: Order, search: ['orderId'], pop: [['restaurant', 'name'], ['user', 'name email']], edit: ['status'], logType: 'order' },
  logs: { M: ActivityLog, search: ['actor', 'action', 'detail'] },
  transactions: { M: Transaction, search: ['bookingId'], pop: [['restaurant', 'name'], ['user', 'name']], edit: ['status'] },
};
const FILTERS = ['status', 'role', 'type', 'restaurant', 'user', 'date', 'hidden', 'reported', 'fake', 'active', 'verified', 'audience'];
const countBy = (arr, fn) => arr.reduce((m, x) => ((m[fn(x)] = (m[fn(x)] || 0) + 1), m), {});
const months = (n) => { const [y, m] = nowIST().date.split('-').map(Number); return Array.from({ length: n }, (_, i) => new Date(Date.UTC(y, m - 1 - (n - 1 - i), 1)).toISOString().slice(0, 7)); };
const days = (n) => { const b = new Date(nowIST().date); return Array.from({ length: n }, (_, i) => { const d = new Date(b); d.setUTCDate(d.getUTCDate() - (n - 1 - i)); return d.toISOString().slice(0, 10); }); };

r.get('/stats', async (_, res) => {
  const [users, rests, books, tx, logs] = await Promise.all([User.find(), Restaurant.find().select('status'), Booking.find().select('date status createdAt'), Transaction.find({ status: { $in: ['success', 'refund-requested'] } }), ActivityLog.find().sort('-createdAt').limit(10)]);
  const bd = countBy(books, (b) => b.date), ug = countBy(users, (u) => u.createdAt.toISOString().slice(0, 7));
  res.json({
    cards: {
      customers: users.filter((u) => u.role === 'customer').length, owners: users.filter((u) => u.role === 'owner').length, restaurants: rests.length, bookings: books.length,
      pendingApprovals: rests.filter((x) => x.status === 'pending').length + users.filter((u) => u.status === 'pending').length,
      activeUsers: users.filter((u) => u.status === 'active').length, cancelled: books.filter((b) => b.status === 'cancelled').length, revenue: tx.reduce((s, t) => s + (t.commission || 0), 0),
    },
    bookingChart: days(14).map((d) => ({ label: d.slice(5), bookings: bd[d] || 0 })),
    userGrowth: months(6).map((m) => ({ label: m, users: ug[m] || 0 })), activities: logs,
  });
});

r.get('/analytics', async (_, res) => {
  const [books, rests, users, tx, revs] = await Promise.all([Booking.find().populate('restaurant', 'name cuisine'), Restaurant.find({ status: 'approved' }).select('name rating cuisine'), User.find().select('createdAt role'), Transaction.find({ status: 'success' }), Review.countDocuments()]);
  const bd = countBy(books, (b) => b.date), bm = countBy(books, (b) => b.date.slice(0, 7)), ug = countBy(users, (u) => u.createdAt.toISOString().slice(0, 7));
  const pop = Object.entries(countBy(books, (b) => b.restaurant?.name || '?')).map(([name, bookings]) => ({ name, bookings })).sort((a, b) => b.bookings - a.bookings).slice(0, 8);
  const cu = {}; books.forEach((b) => (b.restaurant?.cuisine || []).forEach((c) => (cu[c] = (cu[c] || 0) + 1)));
  const rev = countBy(tx, (t) => t.createdAt.toISOString().slice(0, 7)); const revAmt = {}; tx.forEach((t) => { const k = t.createdAt.toISOString().slice(0, 7); revAmt[k] = (revAmt[k] || 0) + (t.commission || 0); });
  res.json({
    daily: days(14).map((d) => ({ label: d.slice(5), bookings: bd[d] || 0 })), weekly: Array.from({ length: 6 }, (_, w) => ({ label: `W-${5 - w}`, bookings: days(42).slice(w * 7, w * 7 + 7).reduce((s, d) => s + (bd[d] || 0), 0) })),
    monthly: months(6).map((m) => ({ label: m, bookings: bm[m] || 0 })), userGrowth: months(6).map((m) => ({ label: m, users: ug[m] || 0 })),
    revenue: months(6).map((m) => ({ label: m, revenue: revAmt[m] || 0 })), popularRestaurants: pop,
    popularCuisines: Object.entries(cu).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8),
    topRated: [...rests].sort((a, b) => b.rating - a.rating).slice(0, 8).map((x) => ({ name: x.name, rating: x.rating })),
    cancellationRate: books.length ? Math.round((books.filter((b) => b.status === 'cancelled').length / books.length) * 100) : 0,
    totals: { users: users.length, restaurants: rests.length, reviews: revs },
  });
});

r.get('/settings', async (_, res) => res.json((await Setting.findOne({ key: 'site' }))?.value || {}));
r.put('/settings', async (req, res) => {
  const s = await Setting.findOneAndUpdate({ key: 'site' }, { value: req.body }, { upsert: true, new: true });
  log('security', req.user.name, 'Website settings updated'); res.json(s.value);
});
r.put('/profile', async (req, res) => { for (const k of ['name', 'phone', 'avatar', 'twoFactor']) if (req.body[k] !== undefined) req.user[k] = req.body[k]; await req.user.save(); res.json({ ok: true }); });

r.get('/owners/:id', async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  const restaurants = await Restaurant.find({ owner: req.params.id }).select('-menu');
  const activity = await ActivityLog.find({ actor: user?.name }).sort('-createdAt').limit(15);
  res.json({ user, restaurants, activity });
});
r.get('/users/:id/bookings', async (req, res) => res.json(await Booking.find({ user: req.params.id }).populate('restaurant', 'name').sort('-date')));
r.post('/tickets/:id/reply', async (req, res) => {
  const t = await Ticket.findById(req.params.id); if (!t) throw httpErr(404, 'Ticket not found');
  t.replies.push({ by: req.user.name, text: req.body.text }); if (t.status === 'open') t.status = 'in-progress'; await t.save(); res.json(t);
});
r.post('/users', async (req, res) => { // admin can create users/admins
  const { name, email, password, role = 'customer' } = req.body;
  res.status(201).json(await User.create({ name, email, role, password: await bcrypt.hash(password || 'Welcome@123', 10) }));
});

r.get('/:res', async (req, res) => {
  const c = RES[req.params.res]; if (!c) throw httpErr(404, 'Unknown resource');
  const { q, page = 1, limit = 15 } = req.query, f = {};
  for (const k of FILTERS) if (req.query[k] !== undefined && req.query[k] !== '') f[k] = ['true', 'false'].includes(req.query[k]) ? req.query[k] === 'true' : req.query[k];
  if (req.query.cuisine) f.cuisine = new RegExp(req.query.cuisine, 'i');
  if (req.query.logType) f.type = req.query.logType;
  if (q) f.$or = c.search.map((k) => ({ [k]: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }));
  if (req.params.res === 'restaurants' && req.query.area) f.address = new RegExp(req.query.area, 'i');
  let qq = c.M.find(f).sort('-createdAt').skip((page - 1) * limit).limit(+limit);
  if (c.sel) qq = qq.select(c.sel); (c.pop || []).forEach(([p, s]) => (qq = qq.populate(p, s)));
  res.json({ items: await qq, total: await c.M.countDocuments(f) });
});
r.post('/:res', async (req, res) => {
  const c = RES[req.params.res]; if (!c?.create) throw httpErr(400, 'Cannot create this resource');
  const body = { ...req.body }; if (req.params.res === 'tickets') body.user = body.user || req.user._id;
  const d = await c.M.create(body); log('admin', req.user.name, `Created ${req.params.res}`, d.title || d.name || d.code || ''); res.status(201).json(d);
});
r.patch('/:res/:id', async (req, res) => {
  const c = RES[req.params.res]; if (!c?.edit) throw httpErr(400, 'Cannot edit this resource');
  const set = {}; for (const k of c.edit) if (req.body[k] !== undefined) set[k] = req.body[k];
  const d = await c.M.findByIdAndUpdate(req.params.id, set, { new: true }); if (!d) throw httpErr(404, 'Not found');
  const type = set.status && ['suspended', 'deactivated'].includes(set.status) ? 'suspension' : c.logType;
  if (type) log(type, req.user.name, `${req.params.res}: ${JSON.stringify(set)}`, d.name || d.bookingId || String(d._id));
  res.json(d);
});
r.delete('/:res/:id', async (req, res) => {
  const c = RES[req.params.res]; if (!c?.create) throw httpErr(400, 'Cannot delete this resource');
  await c.M.findByIdAndDelete(req.params.id); res.json({ deleted: true });
});

export default r;
