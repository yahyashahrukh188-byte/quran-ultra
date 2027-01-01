import { ask } from '../data/net';
import { useEffect } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { storage } from '../state/storage';
import { ACCOUNT_KEY, ACCOUNT_URL, accountsOn } from './config';
import { keepUp } from './backup';
import { db, useAccount } from './session';
/** Set to true only once the stores or the website can really take a payment. Until then no button here can charge anyone. */
export const CAN_PAY = false;
export interface Plan { locked: boolean; monthly: string; yearly: string; note: string }
interface S { plan: Plan; /** When this person's Premium ends, if they have it. */ until: string | null; at: number }
export const usePlan = create<S>()(persist(() => ({ plan: { locked: false, monthly: '', yearly: '', note: '' }, until: null, at: 0 }) as S, { name: 'premium', version: 1, storage }));
/** Asks what the owner has set in the studio, and whether this account has Premium. */
export async function refreshPremium() {
  if (!accountsOn) return;
  try { const r = await ask(`${ACCOUNT_URL}/rest/v1/premium_plan?select=locked,monthly,yearly,note`, { headers: { apikey: ACCOUNT_KEY } }); if (r.ok) { const [plan] = (await r.json()) as Plan[]; if (plan) usePlan.setState({ plan, at: Date.now() }); } } catch { /* offline: keep what we knew */ }
  if (!useAccount.getState().me) { if (useAccount.getState().ready) usePlan.setState({ until: null }); return; }
  try { const { data, error } = await db().from('premium').select('until').maybeSingle(); if (!error) usePlan.setState({ until: (data?.until as string) ?? null }); } catch { /* offline */ }
}
export function useRefreshPremium() { const me = useAccount((s) => s.me?.id); const ready = useAccount((s) => s.ready); useEffect(() => { if (ready) void refreshPremium(); }, [me, ready]); useEffect(() => { if (!me) return; const go = setTimeout(() => void keepUp(), 20000); return () => clearTimeout(go); }, [me]); }
export const useMember = () => usePlan((s) => !!s.until && Date.parse(s.until) > Date.now());
/** Whether the extras are open to this person. They are open to everyone until the owner closes them. */
export const usePremium = () => { const m = useMember(); return usePlan((s) => !s.plan.locked) || m; };
