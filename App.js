// App.js
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import auth from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import AsyncStorage from '@react-native-async-storage/async-storage';

import Navigation from './src/screens/navigation';
import { GOOGLE_WEB_CLIENT_ID } from './src/config/auth';
import { dbRoot } from './src/config/firebase';
import { setStoredUser } from './src/utils/userStore';

const PENDING_KEY = 'SIGNUP_PENDING';
const ASYNC_USER_ID_KEY = 'TASKAPP_USER_ID';

export default function App() {
  const [booting, setBooting] = useState(true);
  const [isAuthed, setIsAuthed] = useState(false);

  // Google Sign-In config
  useEffect(() => {
    GoogleSignin.configure({
      webClientId: GOOGLE_WEB_CLIENT_ID,
      scopes: ['profile', 'email'],
      offlineAccess: true,
    });
  }, []);

  // Firebase auth state listener
  useEffect(() => {
    const unsub = auth().onAuthStateChanged(async (fbUser) => {
      try {
        const pending = await AsyncStorage.getItem(PENDING_KEY);

        if (pending === '1') {
          setIsAuthed(false);
          setBooting(false);
          return;
        }

        if (fbUser) {
          const uid = fbUser.uid;
          const profileRef = dbRoot().child(`users/${uid}/profile`);
          const snap = await profileRef.once('value');

          if (!snap.exists()) {
            await profileRef.set({
              name: fbUser.displayName || '',
              email: fbUser.email || '',
              image: '',
              createdAt: Date.now(),
            });
          }

          await AsyncStorage.setItem(ASYNC_USER_ID_KEY, uid);
          await setStoredUser({
            uid,
            name: fbUser.displayName || '',
            email: fbUser.email || '',
          });

          setIsAuthed(true);
        } else {
          await AsyncStorage.removeItem(ASYNC_USER_ID_KEY);
          await setStoredUser(null);
          setIsAuthed(false);
        }
      } catch (e) {
        console.warn('Auth state error', e);
        setIsAuthed(!!fbUser);
      } finally {
        setBooting(false);
      }
    });

    return () => unsub();
  }, []);

  if (booting) {
    return (
      <SafeAreaProvider>
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#fff',
          }}
        >
          <ActivityIndicator size="large" />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Navigation isAuthed={isAuthed} />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
