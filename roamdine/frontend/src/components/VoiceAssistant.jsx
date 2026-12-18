import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CUISINES } from '../utils';

// AI-style voice assistant using the browser's Web Speech API (Chrome/Edge). Works in English (India) & Tamil.
export default function VoiceAssistant() {
  const nav = useNavigate(), [live, setLive] = useState(false), [text, setText] = useState(''), [lang, setLang] = useState('en-IN'), rec = useRef();
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const say = (t, l = lang) => { setText(t); try { const u = new SpeechSynthesisUtterance(t); u.lang = l; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {} setTimeout(() => setText(''), 6000); };

  const handle = (raw) => {
    const s = raw.toLowerCase();
    const has = (...w) => w.some((x) => s.includes(x));
    if (has('near', 'nearby', 'close', 'பக்க', 'அருகில்')) { nav('/nearby'); return say('Showing restaurants near you'); }
    if (has('map', 'வரைபடம்')) { nav('/map'); return say('Opening the map'); }
    if (has('route', 'way', 'வழி')) { nav('/map?route=1'); return say('Let’s find restaurants along your route'); }
    if (has('booking', 'reservation', 'முன்பதிவு')) { nav('/my-bookings'); return say('Here are your bookings'); }
    if (has('favourite', 'favorite', 'saved')) { nav('/favourites'); return say('Your favourites'); }
    if (has('profile')) { nav('/profile'); return say('Opening your profile'); }
    if (has('home')) { nav('/'); return say('Going home'); }
    if (has('top rated', 'best', 'highest')) { nav('/explore?sort=rating'); return say('Top rated places'); }
    if (has('popular')) { nav('/explore?sort=popular'); return say('Popular places'); }
    if (has('cafe', 'coffee', 'காபி')) { nav('/explore?type=cafe'); return say('Here are cafes in Madurai'); }
    const c = CUISINES.find((x) => s.includes(x.toLowerCase())) || (has('biriyani', 'பிரியாணி') && 'Biryani') || (has('dosa', 'idli', 'tiffin') && 'South Indian');
    if (c) { nav('/explore?cuisine=' + encodeURIComponent(c)); return say(`Showing ${c} restaurants`); }
    const m = s.match(/(?:search|find|book)\s+(?:for\s+)?(.+)/); const q = m ? m[1] : raw;
    nav('/explore?q=' + encodeURIComponent(q)); say(`Searching for ${q}`);
  };
  const toggle = () => {
    if (!SR) return say('Voice is not supported in this browser. Please use Chrome or Edge.');
    if (live) return rec.current?.stop();
    const r = new SR(); r.lang = lang; r.interimResults = false; rec.current = r;
    r.onstart = () => { setLive(true); setText('Listening… try “restaurants near me”'); };
    r.onresult = (e) => handle(e.results[0][0].transcript);
    r.onerror = () => say('Sorry, I could not hear that.'); r.onend = () => setLive(false); r.start();
  };
  return (<>
    {text && <div className="bubble">{text}</div>}
    <button className={'fab ' + (live ? 'live' : '')} onClick={toggle} onContextMenu={(e) => { e.preventDefault(); const l = lang === 'en-IN' ? 'ta-IN' : 'en-IN'; setLang(l); say(l === 'ta-IN' ? 'Tamil mode on' : 'English mode on', l); }} title="Voice assistant (right-click / long-press to switch Tamil ↔ English)">🎙️</button>
  </>);
}
