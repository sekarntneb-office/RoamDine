# 🍽️ RoamDine — Madurai Table Booking Platform (MERN)

Customer site + Restaurant Owner dashboard + Admin dashboard.
Stack: **MongoDB, Express 5, React 18 (Vite), Node.js** · Maps: Leaflet + OpenStreetMap · Routing/ETA: OSRM · Voice: Web Speech API

## Run in VS Code
Prerequisites: Node.js 18+ and MongoDB running locally (or a MongoDB Atlas URL).

```bash
# Terminal 1 – backend
cd backend
npm install
cp .env.example .env      # edit MONGO_URI / JWT_SECRET if needed
npm run seed              # creates 10 restaurants + 5 cafes in Madurai + demo users
npm run dev               # http://localhost:5000

# Terminal 2 – frontend
cd frontend
npm install
npm run dev               # http://localhost:5173
```

## Demo logins
| Role | URL | Email | Password |
|---|---|---|---|
| Customer | /login | user@roamdine.com (Priya Lakshmi) | User@123 |
| Owner | /owner/login | owner@roamdine.com | Owner@123 |
| Admin | /admin/login | admin@roamdine.com | Admin@123 |

## What's new in this version
- New **RoamDine logo** (ring + location pin + wordmark, warm glow) – `frontend/public/logo.svg`, favicon, navbar, auth pages, footer.
- **Realistic photos** for popular categories, restaurants and cafes (Unsplash CDN). Edit/replace URLs in `frontend/src/photos.js` and `backend/src/photos.js`. If a photo can't load, a local illustration from `frontend/public/img` is shown instead.
- **Menu button** on every restaurant card: Food / Desserts / Fresh Juice / Soft Drinks.
- **Unique reviewers** per restaurant (16 demo customers).
- **Owner registration popups** (English): admin approval required.
- **Owner > My Restaurant**: pick images from the RoamDine photo library, upload your own, set cover image.
- **Food ordering**: every restaurant/cafe menu (card Menu button or details page) has quantity selectors, live total and *Place Order* (pay at restaurant). Customers see *My Orders*; owners get *Food Orders*; admin gets *Food Orders*.
- **QR code** on booking confirmation (download / print). Owners can check customers in from *Reservations* by pasting the QR text or booking ID.

> After updating, run `npm run seed` again in `backend` (it resets demo data) and `npm install` in `frontend` (new package: qrcode.react).

## Key features
- **Geolocation**: browser asks location permission → nearby list sorted by distance, road distance + travel time (OSRM). Falls back to Madurai centre if denied. Works from any city you travel from.
- **Restaurant page**: gallery, menu tabs (Food / Desserts / Soft Drinks / Fresh Juice), hours, facilities, reviews, directions.
- **Booking**: date → members → time slot (live availability) → pick a table on the seating blueprint → confirmation with Booking ID → cancel option.
- **Map**: markers + popup (distance, directions), **Search along route** (restaurants within 1.5 km of your route).
- **Voice assistant** 🎙️ (Chrome/Edge): "restaurants near me", "show biryani", "my bookings", "open map"… Right-click the mic for Tamil mode.
- **Owner** (10 sidebar modules) and **Admin** (16 modules) with JWT auth, role-based routes, forgot/reset password.

## Folder structure
```
backend/src  models.js · util.js · server.js · seed.js · routes/{auth,public,owner,admin}.js
frontend/src pages/ · owner/ · admin/ · components/ · context.jsx · styles.css
```

## Main API
`POST /api/auth/register|login|forgot-password|reset-password` · `GET /api/restaurants?lat&lng&q&cuisine&type&minRating&maxPrice&maxDistance&sort`
`GET /api/restaurants/:id` · `GET /api/restaurants/:id/availability?date&time&guests` · `POST /api/bookings` · `GET /api/bookings/mine` · `PATCH /api/bookings/:id/cancel`
`/api/owner/*` (owner role) · `/api/admin/*` (admin role)

## Notes
- Restaurant data & coordinates are **demo data** (approximate). Owners/admin can edit real data from dashboards.
- Forgot password prints the reset link in the backend console (and returns it in dev mode). Plug in nodemailer for real emails.
- Payments are simulated (₹50 booking fee, 10% commission). 2FA is a saved preference only. Notifications are stored and listed (no push/email sending yet).
- OSRM/Nominatim public servers are for light/demo use; self-host or use a paid provider for production.
- Browser geolocation needs `localhost` or HTTPS.
