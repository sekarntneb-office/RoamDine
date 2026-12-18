import L from 'leaflet';
import { Marker, useMapEvents } from 'react-leaflet';
export const pin = (emoji = '🍽️') => L.divIcon({ className: '', html: `<div class="pin">${emoji}</div>`, iconSize: [30, 30], iconAnchor: [15, 28], popupAnchor: [0, -26] });
export const meIcon = L.divIcon({ className: '', html: '<div style="width:18px;height:18px;border-radius:50%;background:#2a5aa0;border:3px solid #fff;box-shadow:0 0 0 6px rgba(42,90,160,.25)"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });
export function ClickPicker({ value, onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return value ? <Marker position={value} icon={pin('📍')} /> : null;
}
