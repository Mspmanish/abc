import AsyncStorage from '@react-native-async-storage/async-storage';

export const STORAGE_USER_KEY = 'TASKAPP_USER';

export async function setStoredUser(user) {
  try {
    await AsyncStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user ?? null));
  } catch (e) {
    console.warn('setStoredUser error', e);
  }
}

export async function getStoredUser() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.warn('getStoredUser error', e);
    return null;
  }
}

export async function clearStoredUser() {
  try {
    await AsyncStorage.removeItem(STORAGE_USER_KEY);
  } catch (e) {
    console.warn('clearStoredUser error', e);
  }
}
