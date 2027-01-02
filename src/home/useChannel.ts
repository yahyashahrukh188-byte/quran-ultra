import { useEffect } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ACCOUNT_URL, accountsOn } from '../account/config';
import { ask } from '../data/net';
import { storage } from '../state/storage';
/** The owner's YouTube channel: what is on now, and the newest upload. Nothing about the reader is sent. */
export interface Video { id: string; title: string; at?: string; ago?: string }
export interface Channel { name: string; url: string; live: Video | null; latest: Video | null }
const useSaved = create<{ doc: Channel | null; at: number }>()(persist(() => ({ doc: null as Channel | null, at: 0 }), { name: 'channel', version: 1, storage }));
const video = (v: unknown): Video | null => { const q = v as Video | null; return q && /^[\w-]{11}$/.test(q.id) && typeof q.title === 'string' ? { id: q.id, title: q.title.slice(0, 200), at: typeof q.at === 'string' ? q.at : undefined, ago: typeof q.ago === 'string' ? q.ago.slice(0, 40) : undefined } : null; };
let busy = false;
async function see() {
  if (!accountsOn || busy || Date.now() - useSaved.getState().at < 110000) return; busy = true;
  try { const r = await ask(`${ACCOUNT_URL}/functions/v1/channel`, {}, 2, 20000); if (!r.ok) throw new Error(); const d = (await r.json()) as Channel; useSaved.setState({ at: Date.now(), doc: { name: String(d.name ?? '').slice(0, 80), url: /^https:\/\/www\.youtube\.com\//.test(d.url) ? d.url : 'https://www.youtube.com', live: video(d.live), latest: video(d.latest) } }); } catch { /* the last one stays, and nothing is said */ } finally { busy = false; }
}
/** A stream is only called live while that is fresh. */
export function useChannel(): Channel | null {
  const { doc, at } = useSaved();
  useEffect(() => { void see(); const id = setInterval(() => { if (AppState.currentState !== 'background') void see(); }, 120000); const on = AppState.addEventListener('change', (s) => { if (s === 'active') void see(); }); return () => { clearInterval(id); on.remove(); }; }, []);
  return doc && doc.live && Date.now() - at > 600000 ? { ...doc, live: null } : doc;
}
export const since = (v: Video, now = Date.now()): string => { if (!v.at) return v.ago ?? ''; const m = Math.max(0, Math.round((now - Date.parse(v.at)) / 60000)); if (!Number.isFinite(m)) return ''; const f = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'} ago`; return m < 2 ? 'Just now' : m < 60 ? f(m, 'minute') : m < 1440 ? f(Math.round(m / 60), 'hour') : m < 10080 ? f(Math.round(m / 1440), 'day') : m < 43200 ? f(Math.round(m / 10080), 'week') : m < 525600 ? f(Math.max(1, Math.round(m / 43800)), 'month') : f(Math.round(m / 525600), 'year'); };
