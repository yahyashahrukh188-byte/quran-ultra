import { fetchPack } from './src/data/pack';
const saved = () => { try { return JSON.parse(localStorage.getItem('settings') || '{}').state || {}; } catch { return {}; } };
const s = saved();
/* The Quran text and one translation come first. Everything else arrives quietly once the app is on screen. */
Promise.all(['quran', 'layout', 'tr-hilali', ...(s.tajweed ? ['tajweed'] : [])].map(fetchPack)).then(() => {
  require('expo-router/entry');
  const rest = [...(s.translations || []).filter((t) => ['sahih', 'pickthall', 'yusufali', 'translit'].includes(t)).map((t) => `tr-${t}`), 'tajweed', 'tr-sahih', 'semantic', 'roots'];
  setTimeout(async () => { for (const n of rest) await fetchPack(n).catch(() => {}); }, 2500);
  if ('serviceWorker' in navigator && location.protocol === 'https:') setTimeout(() => navigator.serviceWorker.register(`${globalThis.__B ?? `${process.env.EXPO_BASE_URL ?? ''}/`}sw.js`).catch(() => {}), 1500);
}).catch(() => { document.getElementById('opening')?.remove(); document.body.insertAdjacentHTML('beforeend', '<div style="position:fixed;inset:0;display:grid;place-content:center;gap:16px;text-align:center;background:#F4F7F6;color:#0F1513;font:17px system-ui"><div>The Quran text could not be loaded.<br>Check your connection.</div><button onclick="location.reload()" style="font:inherit;padding:12px 20px;border-radius:14px;border:0;background:#0B7557;color:#fff">Try again</button></div>'); });
