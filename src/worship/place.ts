import * as Location from 'expo-location';
import { useSettings, type Place } from '../state/settings';
import { methodFor } from './prayer';
import { refreshAlerts } from './alerts';

/** Asked for only when someone turns on prayer times or the Qibla. */
export async function locate(): Promise<Place> {
  const p = await Location.requestForegroundPermissionsAsync(); if (!p.granted) throw new Error('Location is off for Quran Ultra. You can turn it on in your phone settings, or type a city.');
  const at = (await Location.getLastKnownPositionAsync()) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })); const { latitude: lat, longitude: lng } = at.coords; let name = ''; let iso: string | null = null;
  try { const g = (await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng }))[0]; iso = g?.isoCountryCode ?? null; name = g?.city ?? g?.subregion ?? g?.region ?? ''; } catch { /* the name is only a label */ }
  const place = { lat, lng, name: name || `${lat.toFixed(2)}, ${lng.toFixed(2)}` }; keep(place, iso); return place;
}
export async function findCity(q: string): Promise<Place> { const r = (await Location.geocodeAsync(q))[0]; if (!r) throw new Error(`No place found for “${q}”.`); const place = { lat: r.latitude, lng: r.longitude, name: q.trim() }; let iso: string | null = null; try { iso = (await Location.reverseGeocodeAsync(r))[0]?.isoCountryCode ?? null; } catch { /* keep the current method */ } keep(place, iso); return place; }
function keep(place: Place, iso: string | null) { const s = useSettings.getState(); const method = s.methodChosen ? null : methodFor(iso); s.set(method ? { place, method } : { place }); void refreshAlerts(); }
