/** Where accounts live. Both values are public by design: the database's own rules decide who may see what. Set them when building. */
export const ACCOUNT_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const ACCOUNT_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '';
export const accountsOn = !!ACCOUNT_URL && !!ACCOUNT_KEY;
export const NOT_YET = 'Accounts are not switched on in this test version. Everything else works without one.';
