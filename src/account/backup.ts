import { useChats } from '../state/chats';
import { useHifz } from '../state/hifz';
import { useKhatm } from '../state/khatm';
import { useLibrary } from '../state/library';
import { useTasbih } from '../state/tasbih';
import { db, plain, useAccount } from './session';
/** What is worth keeping if a phone is lost. Conversations stay on the device. */
const data = <T extends object>(s: T) => Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== 'function')); void useChats;
export async function backUp(): Promise<void> { const me = useAccount.getState().me; if (!me) throw new Error('Sign in first.'); const doc = { v: 1, library: data(useLibrary.getState()), hifz: data(useHifz.getState()), khatm: data(useKhatm.getState()), tasbih: data(useTasbih.getState()) }; const { error } = await db().from('backups').upsert({ user_id: me.id, doc, at: new Date().toISOString() }); if (error) throw new Error(plain(error)); }
export async function lastBackup(): Promise<string | null> { const { data: r } = await db().from('backups').select('at').maybeSingle(); return (r?.at as string) ?? null; }
export async function restore(): Promise<void> { const { data: r, error } = await db().from('backups').select('doc').maybeSingle(); if (error) throw new Error(plain(error)); const d = r?.doc as { v: number; library: object; hifz: object; khatm: object; tasbih: object } | undefined; if (d?.v !== 1) throw new Error('There is no backup yet.'); useLibrary.setState(d.library); useHifz.setState(d.hifz); useKhatm.setState(d.khatm); useTasbih.setState(d.tasbih); }
