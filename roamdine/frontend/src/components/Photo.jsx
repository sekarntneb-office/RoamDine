import { fallbackFor } from '../photos';
// <img> with automatic fallback to a local illustration if the remote photo cannot load
export default function Photo({ src, alt = '', ...p }) {
  return <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={(e) => { const f = fallbackFor(src); if (!e.currentTarget.src.endsWith(f)) e.currentTarget.src = f; }} {...p} />;
}
