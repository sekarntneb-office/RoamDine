import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { Modal } from './ui';
import MenuOrder from './MenuOrder';

export default function MenuModal({ id, name, onClose }) {
  const [r, setR] = useState(null), [bad, setBad] = useState(false);
  useEffect(() => { api.get('/restaurants/' + id).then((x) => setR(x.data)).catch(() => setBad(true)); }, [id]);
  return (
    <Modal title={`${name} — Menu & Order`} onClose={onClose} wide>
      {bad && <div className="alert bad">The menu is not available right now.</div>}
      {!r && !bad && <p className="muted">Loading menu…</p>}
      {r && <MenuOrder r={r} />}
      <div style={{ marginTop: 14 }}><Link className="btn" to={`/restaurant/${id}`} onClick={onClose}>Book a table instead</Link></div>
    </Modal>
  );
}
