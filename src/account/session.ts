import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { ask } from '../data/net';
import { create } from 'zustand';
import { useSettings } from '../state/settings';
import { ACCOUNT_KEY, ACCOUNT_URL, NOT_YET, accountsOn, sharedAddress } from './config';
import { vault } from './vault';

interface Me { id: string; email: string; name: string }
export const useAccount = create<{ me: Me | null; ready: boolean; /** Arrived from a link to choose a new password. */ recovering: boolean }>()(() => ({ me: null, ready: !accountsOn, recovering: false }));
let client: SupabaseClient | null = null;
export function db(): SupabaseClient { if (!accountsOn) throw new Error(NOT_YET); return (client ??= createClient(ACCOUNT_URL, ACCOUNT_KEY, { global: { fetch: (u: RequestInfo | URL, o?: RequestInit) => (typeof u === 'string' && !o?.signal ? ask(u, o, 1, 20000) : fetch(u, o)) }, auth: { ...(vault ? { storage: vault } : {}), persistSession: !sharedAddress, autoRefreshToken: true, detectSessionInUrl: !vault } })); }
export async function token(): Promise<string | null> { if (!accountsOn) return null; try { return (await db().auth.getSession()).data.session?.access_token ?? null; } catch { return null; } }
/** Turns the server's wording into something a person can act on. */
export function plain(e: unknown): string {
  const m = (e as { message?: string })?.message ?? ''; const code = (e as { code?: string })?.code ?? '';
  if (/invalid login/i.test(m)) return 'That email and password do not match.'; if (/not confirmed/i.test(m)) return 'Open the link in the email we sent you first, then sign in.'; if (/already registered/i.test(m)) return 'There is already an account with that email. Sign in instead.';
  if (code === 'email_address_not_authorized' || /not authorized/i.test(m)) return 'Sign-up is not open to everyone yet, so an email could not be sent to that address.'; if (code === 'weak_password' || /password should/i.test(m)) return 'Choose a longer password, at least 8 characters.'; if (/rate limit|too many/i.test(m)) return 'Too many tries. Wait a few minutes and try again.'; if (/fetch|network/i.test(m)) return 'No connection. Check your internet and try again.'; if (/validate email|invalid.*email/i.test(m)) return 'Check the email address.';
  return m || 'Something went wrong. Try again.';
}
async function load(user: { id: string; email?: string; user_metadata?: { name?: string } } | null) {
  if (!user) { useAccount.setState({ me: null, ready: true }); return; }
  const { data, error } = await db().from('profiles').select('name').eq('id', user.id).maybeSingle(); let name = data?.name as string | undefined;
  if (!name) { name = (user.user_metadata?.name || useSettings.getState().name || 'Reader').trim().slice(0, 30); if (!error) await db().from('profiles').insert({ id: user.id, name }); }
  if (!useSettings.getState().name && name !== 'Reader') useSettings.getState().set({ name }); useAccount.setState({ me: { id: user.id, email: user.email ?? '', name }, ready: true });
}
let started = false;
export function startAccount() {
  if (!accountsOn || started) return; started = true;
  // The library holds a lock while it reports a change, so our own requests wait until it has finished.
  db().auth.onAuthStateChange((event, s) => { if (event === 'TOKEN_REFRESHED') return; if (event === 'PASSWORD_RECOVERY') useAccount.setState({ recovering: true }); setTimeout(() => void load(s?.user ?? null).catch(() => useAccount.setState({ ready: true })), 0); });
}
/** Where the link in an email should lead back to. */
const home = () => (typeof location !== 'undefined' && location.origin ? `${location.origin}${process.env.EXPO_BASE_URL ?? ''}/index.html` : undefined);
/** Returns true when an email has to be confirmed before signing in. */
export async function signUp(name: string, email: string, password: string): Promise<boolean> {
  const { data, error } = await db().auth.signUp({ email: email.trim(), password, options: { data: { name: name.trim().slice(0, 30) }, emailRedirectTo: home() } }); if (error) throw new Error(plain(error));
  // The server hides that an email is taken, and sends nothing. An account without identities is how it says so.
  if (data.user && !data.user.identities?.length) throw new Error('There is already an account with that email. Sign in instead, with the password you chose the first time.'); return !data.session;
}
export async function signIn(email: string, password: string) { const { error } = await db().auth.signInWithPassword({ email: email.trim(), password }); if (error) throw new Error(plain(error)); }
export async function forgot(email: string) { const { error } = await db().auth.resetPasswordForEmail(email.trim(), { redirectTo: home() }); if (error) throw new Error(plain(error)); }
export async function newPassword(password: string) { const { error } = await db().auth.updateUser({ password }); if (error) throw new Error(plain(error)); useAccount.setState({ recovering: false }); }
export async function signOut() { await db().auth.signOut({ scope: 'local' }); useAccount.setState({ me: null }); }
export async function rename(name: string) { const me = useAccount.getState().me; if (!me) return; const n = name.trim().slice(0, 30); if (!n) return; const { error } = await db().from('profiles').update({ name: n }).eq('id', me.id); if (error) throw new Error(plain(error)); useAccount.setState({ me: { ...me, name: n } }); }
export async function deleteAccount() { const { error } = await db().rpc('delete_account'); if (error) throw new Error(plain(error)); await signOut(); }
