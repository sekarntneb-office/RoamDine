import { Routes, Route, Outlet, useLocation } from 'react-router-dom';
import Navbar, { Footer } from './components/Navbar';
import VoiceAssistant from './components/VoiceAssistant';
import { Protected } from './components/ui';
import Home from './pages/Home';
import Explore from './pages/Explore';
import Nearby from './pages/Nearby';
import MapPage from './pages/MapPage';
import Details from './pages/Details';
import { Login, Register, Forgot, Reset } from './pages/Auth';
import { BookingConfirm, MyBookings, MyOrders, Favourites, Profile, Privacy } from './pages/Account';
import { OwnerLayout, OwnerDashboard, MyRestaurant, Reservations, OwnerOrders, Tables, Slots, Customers, OwnerReviews, OwnerAnalytics, OwnerSettings, OwnerProfile } from './owner/Owner';
import * as A from './admin/Admin';

const Site = () => (<><Navbar /><div style={{ minHeight: '70vh' }}><Outlet /></div><Footer /></>);
const Bare = () => <><div style={{ padding: 20 }}><Outlet /></div></>;

export default function App() {
  const { pathname } = useLocation(), panel = /^\/(admin|owner)(\/(?!login|register|forgot)|$)/.test(pathname);
  return (<>
    <Routes>
      <Route element={<Site />}>
        <Route path="/" element={<Home />} /><Route path="/explore" element={<Explore />} /><Route path="/nearby" element={<Nearby />} /><Route path="/map" element={<MapPage />} />
        <Route path="/restaurant/:id" element={<Details />} /><Route path="/login" element={<Login />} /><Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<Forgot />} /><Route path="/reset-password/:token" element={<Reset />} /><Route path="/privacy" element={<Privacy />} />
        <Route element={<Protected />}><Route path="/my-bookings" element={<MyBookings />} /><Route path="/my-orders" element={<MyOrders />} /><Route path="/booking/:id" element={<BookingConfirm />} /><Route path="/favourites" element={<Favourites />} /><Route path="/profile" element={<Profile />} /></Route>
        <Route path="/owner/login" element={<Login portal="owner" />} /><Route path="/owner/register" element={<Register owner />} /><Route path="/admin/login" element={<Login portal="admin" />} />
      </Route>
      <Route path="/owner" element={<Protected role="owner" />}><Route element={<OwnerLayout />}>
        <Route index element={<OwnerDashboard />} /><Route path="restaurant" element={<MyRestaurant />} /><Route path="reservations" element={<Reservations />} /><Route path="orders" element={<OwnerOrders />} /><Route path="tables" element={<Tables />} /><Route path="slots" element={<Slots />} />
        <Route path="customers" element={<Customers />} /><Route path="reviews" element={<OwnerReviews />} /><Route path="analytics" element={<OwnerAnalytics />} /><Route path="settings" element={<OwnerSettings />} /><Route path="profile" element={<OwnerProfile />} />
      </Route></Route>
      <Route path="/admin" element={<Protected role="admin" />}><Route element={<A.AdminLayout />}>
        <Route index element={<A.AdminDashboard />} /><Route path="users" element={<A.Users />} /><Route path="restaurants" element={<A.Restaurants />} /><Route path="owners" element={<A.Owners />} /><Route path="bookings" element={<A.AdminBookings />} />
        <Route path="orders" element={<A.AdminOrders />} /><Route path="reviews" element={<A.AdminReviews />} /><Route path="categories" element={<A.Categories />} /><Route path="payments" element={<A.Payments />} /><Route path="analytics" element={<A.AdminAnalytics />} /><Route path="offers" element={<A.Offers />} />
        <Route path="notifications" element={<A.Notifications />} /><Route path="support" element={<A.Support />} /><Route path="logs" element={<A.Logs />} /><Route path="settings" element={<A.AdminSettings />} /><Route path="profile" element={<A.AdminProfile />} />
      </Route></Route>
    </Routes>
    {!panel && <VoiceAssistant />}
  </>);
}
