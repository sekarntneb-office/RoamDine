import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { User, Restaurant, Ticket } from '../models.js';
import { auth, log, httpErr } from '../util.js';

const r = Router();
const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const pub = (u) => ({ id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role, avatar: u.avatar, twoFactor: u.twoFactor, favourites: u.favourites, loginHistory: u.loginHistory?.slice(-10).reverse() });

r.post('/register', async (req, res) => {
  const { name, email, phone, password, role } = req.body;
  if (!name || !email || !password) throw httpErr(400, 'Name, email and password are required');
  if (password.length < 6) throw httpErr(400, 'Password must be at least 6 characters');
  if (await User.findOne({ email: email.toLowerCase() })) throw httpErr(400, 'Email already registered');
  const isOwner = role === 'owner';
  const u = await User.create({ name, email, phone, password: await bcrypt.hash(password, 10), role: isOwner ? 'owner' : 'customer', status: isOwner ? 'pending' : 'active' });
  log('approval', name, isOwner ? 'Owner registered (awaiting approval)' : 'Customer registered', email);
  if (isOwner) return res.status(201).json({ pending: true, message: 'Registration submitted. Your account must be approved by an admin before you can log in.' });
  res.status(201).json({ token: sign(u), user: pub(u) });
});

r.post('/login', async (req, res) => {
  const { email, password, portal } = req.body;
  const u = await User.findOne({ email: (email || '').toLowerCase() });
  if (!u || !(await bcrypt.compare(password || '', u.password))) {
    log('failed-login', email || '-', 'Failed login attempt', req.ip);
    throw httpErr(401, 'Invalid email or password');
  }
  if (portal && portal !== 'customer' && u.role !== portal) throw httpErr(403, `This login is only for ${portal}s`);
  if (u.status === 'pending') throw httpErr(403, 'Your account is awaiting admin approval');
  if (u.status !== 'active') throw httpErr(403, `Account ${u.status}. Contact support.`);
  u.loginHistory.push({ at: new Date(), ip: req.ip }); await u.save();
  log('login', u.name, `${u.role} login`, req.ip);
  res.json({ token: sign(u), user: pub(u) });
});

r.post('/forgot-password', async (req, res) => {
  const u = await User.findOne({ email: (req.body.email || '').toLowerCase() });
  if (u) {
    u.resetToken = crypto.randomBytes(24).toString('hex'); u.resetExpires = Date.now() + 3600e3; await u.save();
    const link = `${process.env.CLIENT_URL?.split(',')[0] || 'http://localhost:5173'}/reset-password/${u.resetToken}`;
    console.log('\n[RESET LINK]', link, '\n'); // plug an email service (nodemailer) here for production
    if (process.env.NODE_ENV !== 'production') return res.json({ message: 'Reset link generated (dev mode)', devLink: link });
  }
  res.json({ message: 'If this email is registered, a password reset link has been sent.' });
});

r.post('/reset-password', async (req, res) => {
  const { token, password } = req.body;
  const u = await User.findOne({ resetToken: token, resetExpires: { $gt: Date.now() } });
  if (!u) throw httpErr(400, 'Reset link invalid or expired');
  if (!password || password.length < 6) throw httpErr(400, 'Password must be at least 6 characters');
  u.password = await bcrypt.hash(password, 10); u.resetToken = undefined; u.resetExpires = undefined; await u.save();
  res.json({ message: 'Password updated. Please login.' });
});

r.get('/me', auth(), (req, res) => res.json({ user: pub(req.user) }));
r.put('/me', auth(), async (req, res) => {
  for (const k of ['name', 'phone', 'avatar', 'twoFactor']) if (req.body[k] !== undefined) req.user[k] = req.body[k];
  await req.user.save(); res.json({ user: pub(req.user) });
});
r.put('/password', auth(), async (req, res) => {
  if (!(await bcrypt.compare(req.body.current || '', req.user.password))) throw httpErr(400, 'Current password is wrong');
  if ((req.body.password || '').length < 6) throw httpErr(400, 'Password must be at least 6 characters');
  req.user.password = await bcrypt.hash(req.body.password, 10); await req.user.save();
  res.json({ message: 'Password changed' });
});
r.get('/favourites', auth(), async (req, res) => {
  const u = await User.findById(req.user._id).populate({ path: 'favourites', select: '-menu' });
  res.json(u.favourites);
});
r.post('/tickets', auth(), async (req, res) => {
  const t = await Ticket.create({ user: req.user._id, restaurant: req.body.restaurant || undefined, subject: req.body.subject, message: req.body.message, type: req.body.type || 'customer' });
  res.status(201).json(t);
});
r.get('/tickets', auth(), async (req, res) => res.json(await Ticket.find({ user: req.user._id }).sort('-createdAt')));

export default r;
