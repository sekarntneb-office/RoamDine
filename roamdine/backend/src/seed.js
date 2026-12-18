import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Restaurant, Table, Booking, Review, Transaction, Category, Offer, Notification, Ticket, ActivityLog, Setting, Order } from './models.js';
import { genSlots, nowIST } from './util.js';
import { PHOTOS } from './photos.js';

// Real photos come from ./photos.js (edit URLs there). Local illustrations in frontend/public/img are only a fallback.
const THEME = { 'South Indian': 'tn-meals', Biryani: 'in-curry', Indian: 'in-curry', Chinese: 'cn', Italian: 'it', 'Fast Food': 'ff', Continental: 'in-curry' };
const themeOf = (cuisine, type) => (type === 'cafe' ? 'tn-cafe' : THEME[cuisine[0]] || 'in-curry');
const themeImgs = (t, i) => [0, 1, 2].map((k) => PHOTOS[t][(i + k) % PHOTOS[t].length]);

const NAMES = ['Priya Lakshmi', 'Karthik Raja', 'Divya Bharathi', 'Suresh Babu', 'Meenakshi Sundaram', 'Anitha Selvam', 'Vignesh Kumar', 'Harini Devi', 'Ramesh Pandian', 'Kavitha Murugan', 'Saravanan Mani', 'Nandhini Ravi', 'Prakash Velu', 'Swathi Natarajan', 'Gokul Krishnan', 'Janani Subramanian'];
const REVIEW_T = [
  (f) => `The ${f} was fantastic, perfectly cooked and full of flavour.`,
  (f, d) => `Loved the ${d}! A great place for a relaxed family evening.`,
  (f) => `Our table was ready right on time and the staff were very polite. Do try the ${f}.`,
  (f, d, j) => `Lovely ambience, and the ${j} was wonderfully fresh.`,
  (f) => `Good value for money. The ${f} is a must-try, and booking through RoamDine was effortless.`,
  (f) => `Quick service even on a busy weekend. ${f} is my favourite dish here.`,
  (f, d, j, s) => `Perfect for catching up with friends. The ${s} and ${f} really hit the spot.`,
  (f) => `Clean, comfortable seating and the ${f} tasted just like home-cooked food.`,
  (f, d) => `We came for dinner and stayed for the ${d}. Highly recommended.`,
  (f, d, j) => `Great portions and friendly service. Pair the ${f} with a ${j}.`,
  (f) => `Booked a window table online and it was exactly as shown. The ${f} was excellent.`,
  (f, d) => `Kids enjoyed the ${d} and we enjoyed the ${f}. We will be back soon.`,
  (f, d, j, s) => `Nicely presented food, though it gets busy at peak hours. The ${s} was refreshing.`,
  (f) => `Authentic taste and generous servings. The ${f} was the highlight of our meal.`,
  (f, d, j) => `A cosy spot for a quiet evening. The ${j} and ${d} were both great.`,
  (f) => `Excellent hospitality. I ordered the ${f} and it was served hot and fresh.`,
];

const FOOD = {
  'South Indian': [['Ghee Podi Idli', 80, 1], ['Crispy Ghee Roast Dosa', 110, 1], ['Kothu Parotta', 150, 0], ['Madurai Meals (Veg)', 160, 1]],
  Indian: [['Paneer Butter Masala', 220, 1], ['Butter Naan', 45, 1], ['Chicken Chettinad', 280, 0], ['Dal Tadka', 160, 1]],
  Biryani: [['Chicken Dum Biryani', 240, 0], ['Mutton Biryani', 320, 0], ['Veg Biryani', 190, 1], ['Egg Biryani', 200, 0]],
  Chinese: [['Veg Hakka Noodles', 160, 1], ['Chicken Manchurian', 210, 0], ['Schezwan Fried Rice', 180, 1], ['Chilli Paneer', 200, 1]],
  Italian: [['Margherita Pizza', 280, 1], ['Penne Arrabbiata', 260, 1], ['Chicken Alfredo Pasta', 320, 0], ['Garlic Bread', 120, 1]],
  'Fast Food': [['Classic Burger', 150, 0], ['Veg Burger', 120, 1], ['Peri Peri Fries', 110, 1], ['Chicken Wrap', 170, 0]],
  Continental: [['Grilled Chicken Steak', 380, 0], ['Mushroom Soup', 150, 1], ['Caesar Salad', 220, 1], ['Fish & Chips', 360, 0]],
  Cafe: [['Veg Club Sandwich', 150, 1], ['Chicken Panini', 190, 0], ['Cheese Omelette Toast', 130, 0], ['Loaded Nachos', 170, 1]],
};
const COMMON = [['Desserts', 'Jigarthanda', 90, 1], ['Desserts', 'Gulab Jamun', 70, 1], ['Desserts', 'Chocolate Brownie', 120, 1], ['Desserts', 'Ice Cream Sundae', 110, 1],
  ['Soft Drinks', 'Cola', 40, 1], ['Soft Drinks', 'Lime Soda', 50, 1], ['Soft Drinks', 'Rose Milk', 60, 1], ['Soft Drinks', 'Masala Soda', 50, 1],
  ['Fresh Juice', 'Watermelon Juice', 70, 1], ['Fresh Juice', 'Sugarcane Juice', 50, 1], ['Fresh Juice', 'Pomegranate Juice', 110, 1], ['Fresh Juice', 'Mosambi Juice', 80, 1]];
const CAFE_EXTRA = [['Desserts', 'Tiramisu', 180, 1], ['Soft Drinks', 'Cold Coffee', 110, 1], ['Soft Drinks', 'Iced Latte', 140, 1]];
const menuFor = (cuis, cafe) => [...(cuis.flatMap((c) => FOOD[c] || []).slice(0, 6).map(([name, price, veg]) => ({ category: 'Food', name, price, veg: !!veg }))), ...COMMON.map(([category, name, price, veg]) => ({ category, name, price, veg: !!veg })), ...(cafe ? CAFE_EXTRA.map(([category, name, price, veg]) => ({ category, name, price, veg: !!veg })) : [])];

// [name, type, cuisines, lat, lng, address, priceForTwo, rating, ownerIdx, facilities]  (DEMO DATA — coordinates are approximate)
const R = [
  ['Meenakshi Bhavan', 'restaurant', ['South Indian', 'Indian'], 9.9195, 78.1193, 'West Masi Street, Madurai', 350, 4.6, 0, ['AC', 'Parking', 'Family Seating', 'Wi-Fi']],
  ['Temple City Biryani House', 'restaurant', ['Biryani', 'Indian'], 9.9330, 78.1230, 'Goripalayam, Madurai', 500, 4.5, 0, ['AC', 'Parking', 'Takeaway']],
  ['Vaigai Spice Garden', 'restaurant', ['Indian', 'Chinese'], 9.9390, 78.1470, 'Vaigai North Bank Road, Madurai', 650, 4.3, 0, ['AC', 'Outdoor Seating', 'Live Music', 'Parking']],
  ['Koodal Fine Dine', 'restaurant', ['Continental', 'Indian'], 9.9150, 78.1075, 'Koodal Nagar, Madurai', 1200, 4.7, 1, ['AC', 'Valet Parking', 'Bar Lounge', 'Private Dining', 'Wi-Fi']],
  ['Anna Nagar Tandoor Hub', 'restaurant', ['Indian', 'Fast Food'], 9.9410, 78.1000, 'Anna Nagar, Madurai', 450, 4.1, 1, ['AC', 'Parking', 'Takeaway']],
  ['Pasumalai Italian Kitchen', 'restaurant', ['Italian', 'Continental'], 9.8970, 78.0980, 'Pasumalai, Madurai', 900, 4.4, 1, ['AC', 'Wi-Fi', 'Outdoor Seating']],
  ['Goripalayam Dragon Wok', 'restaurant', ['Chinese'], 9.9300, 78.1180, 'Goripalayam Main Road, Madurai', 550, 4.0, 1, ['AC', 'Family Seating', 'Takeaway']],
  ['KK Nagar Burger Barn', 'restaurant', ['Fast Food', 'Italian'], 9.9330, 78.1420, 'KK Nagar, Madurai', 400, 4.2, 1, ['Wi-Fi', 'Parking', 'Kids Zone']],
  ['Thirumalai Nayak Dining', 'restaurant', ['South Indian', 'Biryani'], 9.9150, 78.1250, 'Near Thirumalai Nayak Mahal, Madurai', 420, 4.4, 1, ['AC', 'Family Seating', 'Parking']],
  ['Alagar Road Grill & Bar', 'restaurant', ['Continental', 'Indian', 'Chinese'], 9.9780, 78.1500, 'Alagar Kovil Road, Madurai', 1000, 4.5, 1, ['AC', 'Outdoor Seating', 'Live Music', 'Bar Lounge']],
  ['Jigarthanda Junction Cafe', 'cafe', ['Cafe', 'Desserts'], 9.9240, 78.1180, 'Town Hall Road, Madurai', 300, 4.6, 0, ['AC', 'Wi-Fi', 'Takeaway']],
  ['Bean & Bloom Cafe', 'cafe', ['Cafe', 'Continental'], 9.9420, 78.1130, 'Bypass Road, Madurai', 450, 4.5, 1, ['AC', 'Wi-Fi', 'Power Outlets', 'Outdoor Seating']],
  ['Vaigai Brew House', 'cafe', ['Cafe'], 9.9275, 78.1390, 'Tamukkam, Madurai', 350, 4.3, 1, ['AC', 'Wi-Fi', 'Pet Friendly']],
  ['Tea Tales Lounge', 'cafe', ['Cafe', 'Fast Food'], 9.9100, 78.1180, 'SS Colony, Madurai', 280, 4.2, 1, ['Wi-Fi', 'Board Games', 'Takeaway']],
  ['The Reading Nook Cafe', 'cafe', ['Cafe', 'Desserts'], 9.9560, 78.1300, 'KK Nagar 80ft Road, Madurai', 380, 4.4, 1, ['AC', 'Wi-Fi', 'Library Corner', 'Quiet Zone']],
];
const LAYOUT = [[2, 12, 15, 'Window'], [2, 12, 45, 'Window'], [2, 12, 75, 'Couple'], [4, 42, 15, 'Regular'], [4, 42, 45, 'Regular'], [4, 42, 75, 'Family'], [6, 75, 25, 'Family'], [8, 75, 65, 'Private']];

await mongoose.connect(process.env.MONGO_URI);
await Promise.all([User, Restaurant, Table, Booking, Review, Transaction, Category, Offer, Notification, Ticket, ActivityLog, Setting, Order].map((m) => m.deleteMany({})));
const hash = (p) => bcrypt.hash(p, 10);

const [admin, o1, o2] = await User.create([
  { name: 'RoamDine Admin', email: 'admin@roamdine.com', password: await hash('Admin@123'), role: 'admin', phone: '9000000001' },
  { name: 'Karthik Owner', email: 'owner@roamdine.com', password: await hash('Owner@123'), role: 'owner', phone: '9000000002', verified: true },
  { name: 'Meena Owner', email: 'owner2@roamdine.com', password: await hash('Owner@123'), role: 'owner', phone: '9000000003', verified: true },
]);
await User.create({ name: 'Pending Owner', email: 'pending@roamdine.com', password: await hash('Owner@123'), role: 'owner', status: 'pending' });

const pw = await hash('User@123');
const custs = await User.create(NAMES.map((name, i) => ({ name, email: i === 0 ? 'user@roamdine.com' : name.toLowerCase().replace(/[^a-z]+/g, '.') + '@roamdine.demo', password: pw, phone: '98' + Math.floor(10000000 + Math.random() * 89999999) })));
const owners = [o1, o2], rests = [];
for (const [i, [name, type, cuisine, lat, lng, address, priceForTwo, rating, oi, facilities]] of R.entries()) {
  const th = themeOf(cuisine, type), open = type === 'cafe' ? '09:00' : '11:00', close = type === 'cafe' ? '22:00' : '23:00';
  const r = await Restaurant.create({
    owner: owners[oi]._id, name, type, cuisine, address, priceForTwo, rating, reviewCount: 2, bookingCount: Math.floor(Math.random() * 40) + 5, facilities,
    description: `${name} serves ${cuisine.join(' & ')} favourites in the heart of Madurai. A warm ambience, fresh ingredients and quick service — perfect for families, friends and travellers. (Demo data)`,
    images: themeImgs(th, i), phone: `+91 98430 ${10000 + i * 137}`, email: `hello@${name.toLowerCase().replace(/[^a-z]/g, '')}.demo`,
    location: { type: 'Point', coordinates: [lng, lat] }, openTime: open, closeTime: close, slots: genSlots(open, close, 60), status: 'approved', verified: true, menu: menuFor(cuisine, type === 'cafe'),
  });
  await Table.insertMany(LAYOUT.map(([capacity, x, y, ttype], k) => ({ restaurant: r._id, number: 'T' + (k + 1), capacity, type: ttype, x, y, maintenance: i === 0 && k === 7 })));
  const dish = (cat, k) => { const l = r.menu.filter((m) => m.category === cat); return l[k % l.length].name; };
  const revs = [0, 1, 2].map((k) => ({ restaurant: r._id, user: custs[(i * 3 + k) % custs.length]._id, rating: Math.max(3, Math.min(5, Math.round(rating + [0.4, -0.4, 0.1][k]))),
    comment: REVIEW_T[(i * 3 + k) % REVIEW_T.length](dish('Food', i + k), dish('Desserts', i + k), dish('Fresh Juice', i + k), dish('Soft Drinks', i + k)), reported: i === 3 && k === 1 }));
  await Review.create(revs);
  await Restaurant.updateOne({ _id: r._id }, { rating: +(revs.reduce((t, x) => t + x.rating, 0) / 3).toFixed(1), reviewCount: 3 });
  rests.push(r);
}

const { date: today } = nowIST(); const addDays = (n) => { const d = new Date(today); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const tables = (r) => Table.find({ restaurant: r._id }).sort('number');
let n = 100000; const mk = async (r, u, dOff, time, guests, status, ti) => {
  const t = (await tables(r))[ti];
  const b = await Booking.create({ bookingId: 'RD' + ++n, user: u._id, restaurant: r._id, table: t._id, date: addDays(dOff), time, guests, name: u.name, phone: u.phone, status, fee: 50 });
  await Transaction.create({ booking: b._id, bookingId: b.bookingId, user: u._id, restaurant: r._id, amount: 50, commission: 5, status: status === 'cancelled' ? 'refund-requested' : 'success' });
};
for (let k = 0; k < 5; k++) {
  await mk(rests[0], custs[k + 1], -k * 2 - 1, '13:00', 3, k % 4 === 3 ? 'cancelled' : 'completed', k);
  await mk(rests[1], custs[k + 6], -k - 1, '20:00', 4, 'completed', k);
  await mk(rests[3], custs[(k + 11) % custs.length], -k - 2, '19:00', 2, 'completed', k % 3);
}
await mk(rests[0], custs[0], 0, '20:00', 2, 'checked-in', 0); await mk(rests[0], custs[1], 0, '21:00', 4, 'confirmed', 3); await mk(rests[0], custs[0], 1, '13:00', 4, 'pending', 4);
await mk(rests[0], custs[2], 2, '19:00', 6, 'confirmed', 6); await mk(rests[3], custs[0], 1, '20:00', 2, 'confirmed', 1); await mk(rests[10], custs[3], 3, '17:00', 2, 'confirmed', 0);

// sample food orders
const pickM = (r, cat, k) => { const l = r.menu.filter((m) => m.category === cat); const m = l[k % l.length]; return (qty) => ({ name: m.name, category: m.category, price: m.price, qty }); };
const mkOrder = async (id, r, u, lines, status) => Order.create({ orderId: id, user: u._id, restaurant: r._id, items: lines, total: lines.reduce((s, l) => s + l.price * l.qty, 0), status });
await mkOrder('OD100001', rests[0], custs[0], [pickM(rests[0], 'Food', 0)(2), pickM(rests[0], 'Fresh Juice', 0)(2)], 'placed');
await mkOrder('OD100002', rests[0], custs[1], [pickM(rests[0], 'Food', 1)(1), pickM(rests[0], 'Desserts', 0)(2), pickM(rests[0], 'Soft Drinks', 1)(1)], 'preparing');
await mkOrder('OD100003', rests[0], custs[2], [pickM(rests[0], 'Food', 3)(3)], 'completed');
await mkOrder('OD100004', rests[3], custs[0], [pickM(rests[3], 'Food', 0)(1), pickM(rests[3], 'Desserts', 1)(1)], 'placed');

await Category.create(['South Indian', 'Indian', 'Chinese', 'Italian', 'Fast Food', 'Biryani', 'Continental', 'Cafe', 'Desserts'].map((name) => ({ name, type: 'cuisine' })));
await Offer.create({ code: 'WELCOME50', title: 'Welcome offer — 50% off booking fee', discount: 50, start: new Date(), end: new Date(Date.now() + 90 * 864e5), usageLimit: 200 });
await Notification.create({ title: 'Welcome to RoamDine 🍽️', message: 'Book tables in 15 Madurai restaurants & cafes. Use WELCOME50!', audience: 'all', type: 'promo' });
await Ticket.create({ user: custs[0]._id, restaurant: rests[3]._id, subject: 'Wrong table number shown', message: 'My booking showed T2 but staff seated me at T5.', type: 'restaurant' });
await ActivityLog.create([{ type: 'login', actor: admin.name, action: 'admin login', detail: '::1' }, { type: 'failed-login', actor: 'unknown@x.com', action: 'Failed login attempt', detail: '::1' }, { type: 'approval', actor: admin.name, action: 'Restaurants approved', detail: 'Seed data' }]);
await Setting.create({ key: 'site', value: { siteName: 'RoamDine', contactEmail: 'support@roamdine.com', contactPhone: '+91 90000 00000', address: 'Madurai, Tamil Nadu', privacyPolicy: 'We use your location only to show nearby restaurants.', terms: 'Bookings are subject to restaurant availability.', maintenance: false, emailNotifications: true, smsNotifications: false, bookingFee: 50, commissionPercent: 10 } });

console.log('🌱 Seed complete: 10 restaurants + 5 cafes, 19 users');
console.log('   Admin    admin@roamdine.com / Admin@123\n   Owner    owner@roamdine.com / Owner@123\n   Customer user@roamdine.com  / User@123');
process.exit(0);
