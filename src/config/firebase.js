// src/config/firebase.js
import auth from '@react-native-firebase/auth';
import database from '@react-native-firebase/database';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

// EXACT same RTDB URL jo tumhare project ka hai
export const RTDB_BASE_URL =
  'https://react-getting-started-3bd53-default-rtdb.firebaseio.com/';

// yahi se sab child paths banenge (users, tasks, etc)
export const dbRoot = () => database().refFromURL(RTDB_BASE_URL);

export function initGoogleSignin(WEB_CLIENT_ID) {
  GoogleSignin.configure({
    webClientId: WEB_CLIENT_ID,
    scopes: ['profile', 'email'],
    offlineAccess: true,
  });
}

export { auth };
export const dbRootDefault = () => database().ref();
export { database };
