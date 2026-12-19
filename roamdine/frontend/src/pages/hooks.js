import { useEffect, useState } from 'react';
import api from '../api';
import { withRoadEta } from '../utils';

// Fixed Madurai Location
const origin = {
  lat: 9.9252,
  lng: 78.1198
};

export function useRestaurants(params) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);

  const key = JSON.stringify(params);

  useEffect(() => {
    let live = true;

    setLoading(true);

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

        if (live) {
          setList(restaurants);
        }

        try {
          const road = await withRoadEta(
            origin,
            restaurants
          );

          if (live && Array.isArray(road) && road.length > 0) {
            setList(road);
          }

        } catch (error) {
          console.error('Road ETA Error:', error);
        }

      })
      .catch((error) => {
        console.error('Restaurant API Error:', error);

        if (live) {
          setList([]);
        }
      })
      .finally(() => {
        if (live) {
          setLoading(false);
        }
      });

    return () => {
      live = false;
    };

  }, [key]);

  return { list, loading };
}