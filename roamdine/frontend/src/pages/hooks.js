import { useEffect, useState } from 'react';
import api from '../api';
import { withRoadEta } from '../utils';
import { useGeo } from '../context';

// Fetches restaurants with filters, then upgrades distance/ETA with real road data
export function useRestaurants(params) {
  const { origin } = useGeo();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify(params);

  useEffect(() => {
    let live = true;
    setLoading(true);
    if (!origin) {
  setList([]);
  setLoading(false);
  return;
}
        api.get('/restaurants', {
      params: {
        ...params,
        lat: origin.lat,
        lng: origin.lng
      }
    })
      .then(async (r) => {
  const restaurants = Array.isArray(r.data)
    ? r.data
    : Array.isArray(r.data?.restaurants)
      ? r.data.restaurants
      : [];

  if (live) setList(restaurants);

  try {
    const road = await withRoadEta(origin, restaurants);

    if (live && Array.isArray(road) && road.length > 0) {
      setList(road);
    }
  } catch (error) {
    console.error('Road ETA Error:', error);
  }
})
.catch((error) => {
  console.error('Restaurant API Error:', error);
  if (live) setList([]);
})
.finally(() => {
  if (live) setLoading(false);
});

    return () => {
      live = false;
    };
  }, [key, origin]);

  return { list, loading };
}