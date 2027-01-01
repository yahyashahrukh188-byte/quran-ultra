import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { storage } from '../state/storage';
import { useChats } from '../state/chats';
import { useHifz } from '../state/hifz';
import { useKhatm } from '../state/khatm';
import { useLibrary } from '../state/library';
import { db, plain, useAccount } from './session';
/** What is worth keeping if a phone is lost. Conversations stay on the device. */
const data = <T extends object>(s: T) => Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== 'function')); void useChats;
/** Whose copy this device keeps up to date, and when it last did. Set by saving or bringing back once, so a new and empty phone never writes over a good copy. */
const useKept = create<{ who: string; at: number }>()(persist(() => ({ who: '', at: 0 }), { name: 'kept', version: 1, storage }));
const mine = () => { const me = useAccount.getState().me; if (me) useKept.setState({ who: me.id, at: Date.now() }); };
/** Saves by itself once a day, for someone who has saved before on this device. */
export async function keepUp(): Promise<void> { const me = useAccount.getState().me; const k = useKept.getState(); if (!me || ![useLibrary, useHifz, useKhatm, useKept].every((x) => x.persist.hasHydrated()) || k.who !== me.id || Date.now() - k.at < 20 * 3600000) return; try { await backUp(); } catch { /* next time */ } }
export async function backUp(): Promise<void> { const me = useAccount.getState().me; if (!me) throw new Error('Sign in first.'); const doc = { v: 1, library: data(useLibrary.getState()), hifz: data(useHifz.getState()), khatm: data(useKhatm.getState()) }; const { error } = await db().from('backups').upsert({ user_id: me.id, doc, at: new Date().toISOString() }); if (error) throw new Error(plain(error)); mine(); }
export async function lastBackup(): Promise<string | null> { const { data: r } = await db().from('backups').select('at').maybeSingle(); return (r?.at as string) ?? null; }
export async function restore(): Promise<void> { const { data: r, error } = await db().from('backups').select('doc').maybeSingle(); if (error) throw new Error(plain(error)); const d = r?.doc as { v: number; library: object; hifz: object; khatm: object; } | undefined; if (d?.v !== 1) throw new Error('There is no backup yet.'); useLibrary.setState(d.library); useHifz.setState(d.hifz); useKhatm.setState(d.khatm); mine(); }
