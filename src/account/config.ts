import { PREVIEW } from '../data/quranCom';
/** Where accounts live. Both values are public by design: the database's own rules decide who may see what. */
export const ACCOUNT_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://jvgpohblrasidymeftkv.supabase.co';
export const ACCOUNT_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? 'sb_publishable_0c9GQEPW7mhSPSlCF7llGA_9BBNIq0o';
export const accountsOn = !PREVIEW && !!ACCOUNT_URL && !!ACCOUNT_KEY;
export const NOT_YET = 'This preview page cannot reach accounts. They work in the web app and the phone apps.';
/** The test address is shared with other people's pages, so a sign-in there is never written down. */
export const sharedAddress = typeof location !== 'undefined' && /(^|\.)githack\.com$/.test(location.hostname);
export const SHARED_NOTE = 'You are on a temporary test address. Use a password you have never used anywhere else. You will be signed out when you close or reload the page.';
