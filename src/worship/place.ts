import * as Location from 'expo-location';
import { useSettings, type Place } from '../state/settings';
import { methodFor } from './prayer';
import { refreshAlerts } from './alerts';

export const CITIES: (Place & { iso: string })[] = [
  { name: 'Makkah', lat: 21.4225, lng: 39.8262, iso: 'SA' }, { name: 'Madinah', lat: 24.4672, lng: 39.6111, iso: 'SA' }, { name: 'Riyadh', lat: 24.7136, lng: 46.6753, iso: 'SA' }, { name: 'Dubai', lat: 25.2048, lng: 55.2708, iso: 'AE' }, { name: 'Cairo', lat: 30.0444, lng: 31.2357, iso: 'EG' }, { name: 'Istanbul', lat: 41.0082, lng: 28.9784, iso: 'TR' },
  { name: 'Karachi', lat: 24.8607, lng: 67.0011, iso: 'PK' }, { name: 'Lahore', lat: 31.5204, lng: 74.3587, iso: 'PK' }, { name: 'Dhaka', lat: 23.8103, lng: 90.4125, iso: 'BD' }, { name: 'Jakarta', lat: -6.2088, lng: 106.8456, iso: 'ID' }, { name: 'London', lat: 51.5074, lng: -0.1278, iso: 'GB' }, { name: 'New York', lat: 40.7128, lng: -74.006, iso: 'US' },
];
export const setCity = ({ iso, ...place }: Place & { iso: string }) => keep(place, iso);

/** Asked for only when someone turns on prayer times or the Qibla. */
export async function locate(): Promise<Place> {
  const p = await Location.requestForegroundPermissionsAsync(); if (!p.granted) throw new Error('Location is off for Quran Ultra. You can turn it on in your phone settings, or type a city.');
  const at = (await Location.getLastKnownPositionAsync()) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })); const { latitude: lat, longitude: lng } = at.coords; let name = ''; let iso: string | null = null;
  try { const g = (await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng }))[0]; iso = g?.isoCountryCode ?? null; name = g?.city ?? g?.subregion ?? g?.region ?? ''; } catch { /* the name is only a label */ }
  const place = { lat, lng, name: name || `${lat.toFixed(2)}, ${lng.toFixed(2)}` }; keep(place, iso); return place;
}
export async function findCity(q: string): Promise<Place> { const r = (await Location.geocodeAsync(q))[0]; if (!r) throw new Error(`No place found for “${q}”.`); const place = { lat: r.latitude, lng: r.longitude, name: q.trim() }; let iso: string | null = null; try { iso = (await Location.reverseGeocodeAsync(r))[0]?.isoCountryCode ?? null; } catch { /* keep the current method */ } keep(place, iso); return place; }
function keep(place: Place, iso: string | null) { const s = useSettings.getState(); const method = s.methodChosen ? null : methodFor(iso); s.set(method ? { place, method } : { place }); void refreshAlerts(); }
