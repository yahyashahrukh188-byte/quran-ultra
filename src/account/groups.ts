import { useHifz } from '../state/hifz';
import { db, plain, useAccount } from './session';

export interface Group { id: string; name: string; owner: string; from: number; to: number; weekly: number; code: string }
export interface Member { id: string; name: string; held: number; days: number }
export interface CheckIn { id: string; who: string; name: string; kind: 'new' | 'review'; from: number; to: number; at: number; cheers: number; cheered: boolean }
export interface Circle { group: Group; members: Member[]; checkins: CheckIn[] }
const ok = <T>(r: { data: T; error: unknown }): NonNullable<T> => { if (r.error) throw new Error(plain(r.error)); return r.data as NonNullable<T>; };
type Raw = { id: string; name: string; owner: string; from_ayah: number; to_ayah: number; weekly: number; code: string };
const toGroup = (g: Raw): Group => ({ id: g.id, name: g.name, owner: g.owner, from: g.from_ayah, to: g.to_ayah, weekly: g.weekly, code: g.code });
const COLS = 'id,name,owner,from_ayah,to_ayah,weekly,code';
/** Ayahs of a passage that this person already holds, from their own memorisation on this device. */
export function heldIn(from: number, to: number): number { const have = new Set<number>(); for (const p of useHifz.getState().portions) if (p.stage === 'review') for (let i = Math.max(from, p.from); i <= Math.min(to, p.to); i++) have.add(i); return have.size; }
/** Midnight on Monday, in the reader's own time. */
export function weekStart(now = new Date()): Date { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }
export const daysThisWeek = (at: number[], now = new Date()) => { const from = weekStart(now).getTime(); return new Set(at.filter((t) => t >= from).map((t) => new Date(t).toDateString())).size; };
export async function myGroups(): Promise<Group[]> { return (ok(await db().from('groups').select(COLS).order('created_at')) as Raw[]).map(toGroup); }
export async function openGroup(id: string): Promise<Circle> {
  const me = useAccount.getState().me!.id; const g = await db().from('groups').select(COLS).eq('id', id).maybeSingle(); if (g.error) throw new Error(plain(g.error)); if (!g.data) throw new Error('You are no longer in this group.'); const group = toGroup(g.data as Raw);
  const held = heldIn(group.from, group.to); await db().from('members').update({ held }).eq('group_id', id).eq('user_id', me);
  const [m, week, last] = await Promise.all([
    db().from('members').select('user_id,held,profiles(name)').eq('group_id', id).order('joined_at'), db().from('checkins').select('user_id,at').eq('group_id', id).gte('at', weekStart().toISOString()).limit(1000), db().from('checkins').select('id,user_id,kind,from_ayah,to_ayah,at,cheers(user_id)').eq('group_id', id).order('at', { ascending: false }).limit(40)]);
  const names = new Map<string, string>(); const members = (ok(m) as unknown as { user_id: string; held: number; profiles: { name: string } }[]).map((x) => { names.set(x.user_id, x.profiles.name); return { id: x.user_id, name: x.profiles.name, held: x.held, days: daysThisWeek((ok(week) as { user_id: string; at: string }[]).filter((c) => c.user_id === x.user_id).map((c) => Date.parse(c.at))) }; });
  return { group, members, checkins: (ok(last) as unknown as { id: string; user_id: string; kind: 'new' | 'review'; from_ayah: number; to_ayah: number; at: string; cheers: { user_id: string }[] }[]).map((c) => ({ id: c.id, who: c.user_id, name: names.get(c.user_id) ?? 'Someone', kind: c.kind, from: c.from_ayah, to: c.to_ayah, at: Date.parse(c.at), cheers: c.cheers.length, cheered: c.cheers.some((x) => x.user_id === me) })) };
}
export const createGroup = async (name: string, from: number, to: number, weekly: number) => ok(await db().rpc('create_group', { name, from_ayah: from, to_ayah: to, weekly })) as string;
export const joinGroup = async (code: string) => ok(await db().rpc('join_group', { code })) as string;
export async function checkIn(group: string, kind: 'new' | 'review', from: number, to: number) { const { error } = await db().from('checkins').insert({ group_id: group, user_id: useAccount.getState().me!.id, kind, from_ayah: from, to_ayah: to }); if (error) throw new Error(plain(error)); }
export async function cheer(id: string, on: boolean) { const user_id = useAccount.getState().me!.id; const { error } = on ? await db().from('cheers').insert({ checkin_id: id, user_id }) : await db().from('cheers').delete().eq('checkin_id', id).eq('user_id', user_id); if (error) throw new Error(plain(error)); }
export async function removeMember(group: string, user: string) { const { error } = await db().from('members').delete().eq('group_id', group).eq('user_id', user); if (error) throw new Error(plain(error)); }
export async function endGroup(id: string) { const { error } = await db().from('groups').delete().eq('id', id); if (error) throw new Error(plain(error)); }
export async function report(group: string, about: string | null, reason: 'name' | 'group_name' | 'other') { const { error } = await db().from('reports').insert({ reporter: useAccount.getState().me!.id, group_id: group, about, reason }); if (error) throw new Error(plain(error)); }
/** Invented people, to show what a group looks like before joining one. */
export function example(): Circle {
  const now = Date.now(); const h = 3600000; const group = { id: 'example', name: 'After Fajr', owner: 'a', from: 5241, to: 5270, weekly: 4, code: '' };
  return { group, members: [{ id: 'a', name: 'Example teacher', held: 30, days: 4 }, { id: 'b', name: 'Example reader 1', held: 18, days: 3 }, { id: 'c', name: 'Example reader 2', held: 11, days: 2 }], checkins: [{ id: '1', who: 'b', name: 'Example reader 1', kind: 'new', from: 5254, to: 5258, at: now - 2 * h, cheers: 2, cheered: false }, { id: '2', who: 'a', name: 'Example teacher', kind: 'review', from: 5241, to: 5270, at: now - 5 * h, cheers: 1, cheered: true }, { id: '3', who: 'c', name: 'Example reader 2', kind: 'new', from: 5249, to: 5251, at: now - 27 * h, cheers: 3, cheered: false }] };
}
