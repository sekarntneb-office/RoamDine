import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context';
import { Logo, Modal } from './ui';

export default function Navbar() {
  const { user, logout } = useAuth(), nav = useNavigate(), [open, setOpen] = useState(false);
  const cls = ({ isActive }) => (isActive ? 'active' : '');
  return (
    <header className="nav"><div className="wrap">
      <Logo />
      <button className="burger" onClick={() => setOpen(!open)}>☰</button>
      <nav className={'links ' + (open ? 'open' : '')} onClick={() => setOpen(false)} style={{ marginLeft: 'auto' }}>
        <NavLink to="/" end className={cls}>Home</NavLink>
        <div className="dd"><button>Explore ▾</button>
          <div className="menu"><Link to="/explore">All Restaurants</Link><Link to="/explore?sort=popular">Popular Restaurants</Link><Link to="/explore?sort=rating">Top Rated</Link><Link to="/map?route=1">Restaurants Along My Route</Link></div>
        </div>
        <NavLink to="/nearby" className={cls}>Nearby</NavLink>
        <NavLink to="/map" className={cls}>Map</NavLink>
        <NavLink to="/my-bookings" className={cls}>My Bookings</NavLink>
        <NavLink to="/favourites" className={cls}>Favourites</NavLink>
        {!user ? (<><Link className="btn sm" to="/login">Login</Link><Link className="btn dark sm" to="/register">Sign up</Link></>) : (
          <div className="dd"><button className="btn sm">👤 {user.name.split(' ')[0]} ▾</button>
            <div className="menu">
              {user.role === 'admin' && <Link to="/admin">Admin Dashboard</Link>}{user.role === 'owner' && <Link to="/owner">Owner Dashboard</Link>}
              <Link to="/profile">My Profile</Link><Link to="/my-bookings">My Bookings</Link><Link to="/my-orders">My Orders</Link><Link to="/favourites">Favorite Restaurants</Link><Link to="/profile?tab=settings">Settings</Link>
              <button onClick={() => { logout(); nav('/'); }}>Logout</button>
            </div></div>)}
      </nav>
    </div></header>
  );
}
export function Footer() {
  const [ask, setAsk] = useState(false), nav = useNavigate();
  return (
    <footer>
      <div className="wrap grid g4">
        <div><Logo /><p style={{ opacity: .7 }}>Discover, compare and book tables at the best restaurants & cafes in Madurai.</p></div>
        <div><h4>About</h4><Link to="/">About RoamDine</Link><Link to="/explore">Explore</Link><Link to="/nearby">Nearby</Link></div>
        <div><h4>For Restaurant Owners</h4><p style={{ opacity: .8, margin: '0 0 8px' }}>List your restaurant or cafe and receive table bookings.</p><button className="btn gold sm" onClick={() => setAsk(true)}>Register your restaurant</button><Link to="/owner/login">Owner login</Link></div>
        <div><h4>Contact</h4><a href="mailto:support@roamdine.com">support@roamdine.com</a><a href="tel:+919000000000">+91 90000 00000</a><span style={{ opacity: .8 }}>Madurai, Tamil Nadu</span></div>
        <div><h4>Legal & Social</h4><Link to="/privacy">Privacy Policy</Link><a href="https://instagram.com" target="_blank" rel="noreferrer">Instagram</a><a href="https://facebook.com" target="_blank" rel="noreferrer">Facebook</a><a href="https://x.com" target="_blank" rel="noreferrer">X / Twitter</a></div>
      </div>
      <div className="wrap muted" style={{ marginTop: 24, fontSize: '.8rem' }}>© {new Date().getFullYear()} RoamDine. Demo data for Madurai.</div>
      {ask && (
        <Modal title="Admin approval required" onClose={() => setAsk(false)}>
          <p style={{ color: 'var(--ink)' }}>Restaurant owner accounts must be approved by a RoamDine admin before you can log in and manage your restaurant. Your restaurant will also be reviewed before it appears to customers.</p>
          <p style={{ color: 'var(--ink)' }}>Would you like to continue with registration?</p>
          <div className="row"><button className="btn dark" onClick={() => { setAsk(false); nav('/owner/register'); }}>Continue</button><button className="btn" onClick={() => setAsk(false)}>Cancel</button></div>
        </Modal>
      )}
    </footer>
  );
}
