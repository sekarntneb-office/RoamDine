import { useEffect, useState } from 'react';
import api from '../api';
import { withRoadEta } from '../utils';
import { useGeo } from '../context';

// Fetches restaurants with filters, then upgrades distance/ETA with real road data
export function useRestaurants(params) {
  const { origin } = useGeo(), [list, setList] = useState([]), [loading, setLoading] = useState(true), key = JSON.stringify(params);
  useEffect(() => {
    let live = true; setLoading(true);
    api.get('/restaurants', { params: { ...params, lat: origin.lat, lng: origin.lng } })
      .then(async (r) => { if (live) setList(r.data); const road = await withRoadEta(origin, r.data); if (live) setList(road); })
      .catch(() => live && setList([])).finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [key, origin]);
  return { list, loading };
}
