import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import api, { err } from '../api';
import { useAuth } from '../context';
import { Field, Msg, Modal } from '../components/ui';
import { LogoBadge } from '../components/Logo';

const HOME = { admin: '/admin', owner: '/owner', customer: '/' };
export function Login({ portal = 'customer' }) {
  const [f, setF] = useState({ email: '', password: '' }), [m, setM] = useState(null), { login } = useAuth(), nav = useNavigate(), loc = useLocation();
  const submit = async (e) => { e.preventDefault(); try { const { data } = await api.post('/auth/login', { ...f, portal }); login(data); nav(loc.state?.from || HOME[data.user.role], { replace: true }); } catch (x) { setM(err(x)); } };
  const demo = { customer: ['user@roamdine.com', 'User@123'], owner: ['owner@roamdine.com', 'Owner@123'], admin: ['admin@roamdine.com', 'Admin@123'] }[portal];
  return (
    <form className="card auth" onSubmit={submit}><LogoBadge size={110} />
      <h2>{portal === 'admin' ? 'Admin Login' : portal === 'owner' ? 'Restaurant Owner Login' : 'Welcome back'}</h2>
      <Field label="Email"><input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
      <Field label="Password"><input type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
      <Msg m={m} /><button className="btn dark" style={{ width: '100%', justifyContent: 'center' }}>Login</button>
      <p className="row between" style={{ fontSize: '.85rem' }}><Link to={`/forgot-password?portal=${portal}`}>Forgot password?</Link>{portal !== 'admin' && <Link to={portal === 'owner' ? '/owner/register' : '/register'}>Create account</Link>}</p>
      <p className="muted" style={{ fontSize: '.78rem' }}>Demo: <a href="#" onClick={(e) => { e.preventDefault(); setF({ email: demo[0], password: demo[1] }); }}>{demo[0]} / {demo[1]}</a></p>
    </form>
  );
}
export function Register({ owner }) {
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' }), [m, setM] = useState(null), [done, setDone] = useState(false), { login } = useAuth(), nav = useNavigate();
  const submit = async (e) => { e.preventDefault(); try { const { data } = await api.post('/auth/register', { ...f, role: owner ? 'owner' : 'customer' }); if (data.pending) return setDone(true); login(data); nav('/'); } catch (x) { setM(err(x)); } };
  return (<>
    <form className="card auth" onSubmit={submit}><LogoBadge size={110} />
      <h2>{owner ? 'Register your restaurant' : 'Create your account'}</h2>
      {owner && <div className="alert">Owner accounts require admin approval before you can log in.</div>}
      {[['name', 'Name'], ['email', 'Email', 'email'], ['phone', 'Phone', 'tel'], ['password', 'Password', 'password']].map(([k, l, t]) => <Field key={k} label={l}><input type={t || 'text'} required value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>)}
      <Msg m={m} /><button className="btn dark" style={{ width: '100%', justifyContent: 'center' }}>Sign up</button>
      <p style={{ fontSize: '.85rem' }}>Already registered? <Link to={owner ? '/owner/login' : '/login'}>Login</Link></p>
    </form>
    {done && <Modal title="Registration submitted" onClose={() => nav('/owner/login')}>
      <p>Your owner account has been created and is waiting for admin approval. You will be able to log in once an admin approves your account.</p>
      <button className="btn dark" onClick={() => nav('/owner/login')}>OK</button></Modal>}
  </>);
}
export function Forgot() {
  const [email, setEmail] = useState(''), [m, setM] = useState(null);
  const submit = async (e) => { e.preventDefault(); try { const { data } = await api.post('/auth/forgot-password', { email }); setM({ t: 'ok', text: data.message, link: data.devLink }); } catch (x) { setM(err(x)); } };
  return (
    <form className="card auth" onSubmit={submit}><LogoBadge size={110} /><h2>Forgot password</h2>
      <Field label="Registered email"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
      <Msg m={m} />{m?.link && <p style={{ fontSize: '.8rem', wordBreak: 'break-all' }}>Dev mode link: <a href={m.link.replace(/^https?:\/\/[^/]+/, '')}>{m.link}</a></p>}
      <button className="btn dark">Send reset link</button></form>
  );
}
export function Reset() {
  const { token } = useParams(), nav = useNavigate(), [password, setP] = useState(''), [m, setM] = useState(null);
  const submit = async (e) => { e.preventDefault(); try { await api.post('/auth/reset-password', { token, password }); setM({ t: 'ok', text: 'Password updated! Redirecting…' }); setTimeout(() => nav('/login'), 1200); } catch (x) { setM(err(x)); } };
  return (<form className="card auth" onSubmit={submit}><LogoBadge size={110} /><h2>Reset password</h2><Field label="New password"><input type="password" minLength={6} required value={password} onChange={(e) => setP(e.target.value)} /></Field><Msg m={m} /><button className="btn dark">Update password</button></form>);
}
