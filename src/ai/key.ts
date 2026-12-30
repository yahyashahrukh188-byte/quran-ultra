import * as SecureStore from 'expo-secure-store';
/** The person's own API key, kept in the system keychain. It is sent to api.anthropic.com and nowhere else. */
const K = 'anthropic-key';
export const readKey = () => SecureStore.getItemAsync(K);
export const saveKey = (k: string) => SecureStore.setItemAsync(K, k.trim(), { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
export const clearKey = () => SecureStore.deleteItemAsync(K);
