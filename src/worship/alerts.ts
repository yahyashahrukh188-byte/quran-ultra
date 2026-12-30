import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { useSettings } from '../state/settings';
import { PRAYERS, clock, timesFor } from './prayer';

if (Platform.OS !== 'web') Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }) });
export async function allowAlerts(): Promise<boolean> { if (Platform.OS === 'web') return false; const p = await Notifications.getPermissionsAsync(); if (p.granted) return true; return p.canAskAgain ? (await Notifications.requestPermissionsAsync()).granted : false; }
/**
 * Rebuilds the schedule: ten days of prayer times, plus the daily reading reminder. iOS keeps at most 64 pending
 * notifications, so prayers are capped at 50. Opening the app renews the ten days.
 */
export async function refreshAlerts(): Promise<void> {
  if (Platform.OS === 'web') return; const s = useSettings.getState();
  try {
    await Notifications.cancelAllScheduledNotificationsAsync(); const on = PRAYERS.filter((p) => s.prayerAlerts[p.id]);
    if (!on.length && !s.reminder) return; if (!(await Notifications.getPermissionsAsync()).granted) return;
    if (Platform.OS === 'android') { await Notifications.setNotificationChannelAsync('prayer', { name: 'Prayer times', importance: Notifications.AndroidImportance.HIGH }); await Notifications.setNotificationChannelAsync('reading', { name: 'Reading and memorisation', importance: Notifications.AndroidImportance.DEFAULT }); }
    let n = 0; const now = new Date();
    for (let d = 0; d < 10; d++) { const day = new Date(now); day.setDate(day.getDate() + d); const t = timesFor(day, s); if (!t) break; for (const p of on) if (t[p.id] > now && n < 50) { n++; await Notifications.scheduleNotificationAsync({ content: { title: p.name, body: `${p.name} is at ${clock(t[p.id])}${s.place?.name ? ` in ${s.place.name}` : ''}`, sound: true }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: t[p.id], channelId: 'prayer' } }); } }
    if (s.reminder) { const [hour, minute] = s.reminder.split(':').map(Number); await Notifications.scheduleNotificationAsync({ content: { title: 'Your Quran is waiting', body: 'Pick up where you left off, or go over what you are memorising.' }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: 'reading' } }); }
  } catch { /* the schedule is rebuilt on the next launch */ }
}
