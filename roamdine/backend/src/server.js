import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import authR from './routes/auth.js';
import publicR from './routes/public.js';
import ownerR from './routes/owner.js';
import adminR from './routes/admin.js';
import { Setting } from './models.js';

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : true }));
app.use(express.json({ limit: '8mb' }));

app.get('/api/health', (_, res) => res.json({ ok: true }));
// Maintenance mode (Admin → Website Settings) blocks customer-facing restaurant/booking APIs
app.use(['/api/restaurants', '/api/bookings'], async (req, res, next) => {
  const s = (await Setting.findOne({ key: 'site' }))?.value;
  if (s?.maintenance) return res.status(503).json({ message: 'RoamDine is under maintenance. Please come back soon.', maintenance: true });
  next();
});
app.use('/api/auth', authR);
app.use('/api/owner', ownerR);
app.use('/api/admin', adminR);
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "RoamDine Backend is Working!"
  });
});

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "API is Working!"
  });
});
app.use('/api', publicR);

app.use((err, req, res, next) => {
  if (err.name === 'CastError') err.status = 400;
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ message: err.status ? err.message : 'Server error: ' + err.message });
});

const PORT = process.env.PORT || 5000;
mongoose.connect(process.env.MONGO_URI)
  .then(() => app.listen(PORT, () => console.log(`✅ RoamDine API running on http://localhost:${PORT}`)))
  .catch((e) => { console.error('❌ MongoDB connection failed:', e.message); process.exit(1); });
