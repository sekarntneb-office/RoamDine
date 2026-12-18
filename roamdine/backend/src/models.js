import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const ref = (r) => ({ type: Schema.Types.ObjectId, ref: r });
const T = { timestamps: true };

export const User = model('User', new Schema({
  name: String, email: { type: String, unique: true, lowercase: true, trim: true }, phone: String, password: String,
  role: { type: String, enum: ['customer', 'owner', 'admin'], default: 'customer' },
  status: { type: String, enum: ['active', 'pending', 'suspended', 'deactivated'], default: 'active' },
  verified: { type: Boolean, default: false },
  favourites: [ref('Restaurant')], avatar: String, twoFactor: { type: Boolean, default: false },
  resetToken: String, resetExpires: Date, loginHistory: [{ at: Date, ip: String }],
}, T));

const rs = new Schema({
  owner: ref('User'), name: String, description: String, images: [String], address: String, phone: String, email: String,
  cuisine: [String], type: { type: String, enum: ['restaurant', 'cafe'], default: 'restaurant' },
  location: { type: { type: String, default: 'Point' }, coordinates: { type: [Number], default: [78.1198, 9.9252] } },
  openTime: { type: String, default: '11:00' }, closeTime: { type: String, default: '22:00' },
  facilities: [String], isOpen: { type: Boolean, default: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'suspended'], default: 'pending' },
  verified: { type: Boolean, default: false }, rating: { type: Number, default: 0 }, reviewCount: { type: Number, default: 0 },
  bookingCount: { type: Number, default: 0 }, priceForTwo: { type: Number, default: 500 },
  menu: [{ category: String, name: String, price: Number, veg: Boolean }],
  slots: [String], blockedDates: [String], autoConfirm: { type: Boolean, default: true },
}, T);
rs.index({ location: '2dsphere' });
export const Restaurant = model('Restaurant', rs);

export const Table = model('Table', new Schema({
  restaurant: ref('Restaurant'), number: String, capacity: { type: Number, default: 2 }, type: { type: String, default: 'Regular' },
  active: { type: Boolean, default: true }, maintenance: { type: Boolean, default: false }, x: { type: Number, default: 10 }, y: { type: Number, default: 10 },
}, T));

export const Booking = model('Booking', new Schema({
  bookingId: { type: String, unique: true }, user: ref('User'), restaurant: ref('Restaurant'), table: ref('Table'),
  date: String, time: String, guests: Number, name: String, phone: String,
  status: { type: String, enum: ['pending', 'confirmed', 'checked-in', 'completed', 'cancelled', 'rejected'], default: 'pending' },
  fee: { type: Number, default: 0 }, coupon: String,
}, T));

export const Transaction = model('Transaction', new Schema({
  booking: ref('Booking'), bookingId: String, user: ref('User'), restaurant: ref('Restaurant'),
  amount: Number, commission: Number, status: { type: String, enum: ['success', 'failed', 'refund-requested', 'refunded'], default: 'success' },
}, T));

export const Review = model('Review', new Schema({
  restaurant: ref('Restaurant'), user: ref('User'), rating: Number, comment: String,
  hidden: { type: Boolean, default: false }, reported: { type: Boolean, default: false }, fake: { type: Boolean, default: false }, reportReason: String,
}, T));

export const Order = model('Order', new Schema({
  orderId: { type: String, unique: true }, user: ref('User'), restaurant: ref('Restaurant'), booking: ref('Booking'),
  items: [{ name: String, category: String, price: Number, qty: Number }], total: Number, note: String,
  status: { type: String, enum: ['placed', 'preparing', 'served', 'completed', 'cancelled'], default: 'placed' },
}, T));

export const Category = model('Category', new Schema({ name: String, image: String, type: { type: String, default: 'category' }, active: { type: Boolean, default: true } }, T));
export const Offer = model('Offer', new Schema({ code: { type: String, uppercase: true, unique: true }, title: String, discount: Number, start: Date, end: Date, usageLimit: { type: Number, default: 100 }, used: { type: Number, default: 0 }, active: { type: Boolean, default: true } }, T));
export const Notification = model('Notification', new Schema({ title: String, message: String, audience: { type: String, default: 'all' }, type: { type: String, default: 'general' } }, T));
export const Ticket = model('Ticket', new Schema({
  user: ref('User'), restaurant: ref('Restaurant'), subject: String, message: String,
  type: { type: String, enum: ['customer', 'restaurant', 'dispute'], default: 'customer' },
  status: { type: String, enum: ['open', 'in-progress', 'resolved'], default: 'open' }, agent: String,
  replies: [{ by: String, text: String, at: { type: Date, default: Date.now } }],
}, T));
export const ActivityLog = model('ActivityLog', new Schema({ type: String, actor: String, action: String, detail: String }, T));
export const Setting = model('Setting', new Schema({ key: { type: String, unique: true }, value: Schema.Types.Mixed }));
