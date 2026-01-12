// src/screens/LoginScreen.js
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import { Formik } from 'formik';
import * as Yup from 'yup';
import Icon from 'react-native-vector-icons/Ionicons';

import auth from '@react-native-firebase/auth';
import { dbRoot } from '../config/firebase';
import { setStoredUser } from '../utils/userStore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

const ASYNC_USER_ID_KEY = 'TASKAPP_USER_ID';

// ✅ Same password rules as signup
const LoginSchema = Yup.object().shape({
  email: Yup.string()
    .email('Please enter a valid email')
    .required('Email is required'),
  password: Yup.string()
    .min(6, 'Password must be at least 6 characters')
    .matches(/\d/, 'Password must contain at least one number')
    .matches(/[A-Za-z]/, 'Password must contain at least one letter')
    .required('Password is required'),
});

export default function LoginScreen({ navigation }) {
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // ---------------- EMAIL / PASSWORD LOGIN ----------------
  const handleLogin = async (values, { setSubmitting }) => {
    try {
      const res = await auth().signInWithEmailAndPassword(
        values.email.trim(),
        values.password
      );

      const fbUser = res.user;
      const uid = fbUser.uid;

      await AsyncStorage.setItem(ASYNC_USER_ID_KEY, uid);

      const profileRef = dbRoot().child(`users/${uid}/profile`);
      const snap = await profileRef.once('value');
      if (!snap.exists()) {
        await profileRef.set({
          name: fbUser.displayName || '',
          email: fbUser.email || values.email.trim(),
          image: '',
          createdAt: Date.now(),
        });
      }

      await setStoredUser({
        uid,
        name: fbUser.displayName || '',
        email: fbUser.email || values.email.trim(),
      });
    } catch (e) {
      console.warn('Email login error', e);
      Alert.alert('Login failed', e?.message || 'Please try again');
    } finally {
      setSubmitting(false);
    }
  };

  // ---------------- GOOGLE LOGIN ----------------
  const handleGoogleSignIn = async () => {
    try {
      setLoadingGoogle(true);

      // 1️⃣ Play Services check
      await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });

      // 2️⃣ Sign-out first so account picker har baar aaye
      await GoogleSignin.signOut();

      // 3️⃣ New sign-in → account picker (agar multiple accounts hain)
      const signInResult = await GoogleSignin.signIn();

      // 4️⃣ ID token extract (new / old structures)
      let idToken = signInResult?.data?.idToken;
      if (!idToken) {
        idToken = signInResult?.idToken;
      }
      if (!idToken) {
        throw new Error('No ID token found from Google Sign-In');
      }

      // 5️⃣ Firebase credential + sign in
      const googleCredential = auth.GoogleAuthProvider.credential(idToken);
      const res = await auth().signInWithCredential(googleCredential);
      const fbUser = res.user;
      const uid = fbUser.uid;

      // 6️⃣ Profile create/update
      const profileRef = dbRoot().child(`users/${uid}/profile`);
      const snap = await profileRef.once('value');
      if (!snap.exists()) {
        await profileRef.set({
          name: fbUser.displayName || '',
          email: fbUser.email || '',
          image: fbUser.photoURL || '',
          createdAt: Date.now(),
        });
      }

      await AsyncStorage.setItem(ASYNC_USER_ID_KEY, uid);
      await setStoredUser({
        uid,
        name: fbUser.displayName || '',
        email: fbUser.email || '',
      });
    } catch (e) {
      console.log(
        'Google sign-in error (full):',
        JSON.stringify(e, null, 2)
      );
      Alert.alert(
        'Google Sign-In failed',
        e?.message || 'Please try again'
      );
    } finally {
      setLoadingGoogle(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#fff' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.container}>
          <Text style={styles.title}>Welcome Back 👋</Text>
          <Text style={styles.subtitle}>Login to manage your tasks</Text>

          <Formik
            initialValues={{ email: '', password: '' }}
            validationSchema={LoginSchema}
            onSubmit={handleLogin}
            validateOnChange={true}
            validateOnBlur={true}
          >
            {({
              handleChange,
              handleBlur,
              handleSubmit,
              values,
              errors,
              touched,
              isSubmitting,
              isValid,
              setFieldTouched,
            }) => (
              <>
                {/* Email */}
                <View style={styles.inputWrapper}>
                  <Text style={styles.label}>Email</Text>
                  <View
                    style={[
                      styles.inputRow,
                      touched.email && errors.email && styles.inputRowError,
                    ]}
                  >
                    <Icon
                      name="mail-outline"
                      size={20}
                      color="#999"
                      style={{ marginRight: 8 }}
                    />
                    <TextInput
                      placeholder="you@example.com"
                      style={styles.input}
                      autoCapitalize="none"
                      keyboardType="email-address"
                      value={values.email}
                      onChangeText={(text) => {
                        handleChange('email')(text);
                        setFieldTouched('email', true, false);
                      }}
                      onBlur={handleBlur('email')}
                    />
                  </View>
                  {touched.email && errors.email && (
                    <Text style={styles.error}>{errors.email}</Text>
                  )}
                </View>

                {/* Password */}
                <View style={styles.inputWrapper}>
                  <Text style={styles.label}>Password</Text>
                  <View
                    style={[
                      styles.inputRow,
                      touched.password &&
                        errors.password &&
                        styles.inputRowError,
                    ]}
                  >
                    <Icon
                      name="lock-closed-outline"
                      size={20}
                      color="#999"
                      style={{ marginRight: 8 }}
                    />
                    <TextInput
                      placeholder="••••••••"
                      style={styles.input}
                      secureTextEntry={!showPassword}
                      value={values.password}
                      onChangeText={(text) => {
                        handleChange('password')(text);
                        setFieldTouched('password', true, false);
                      }}
                      onBlur={handleBlur('password')}
                    />
                    <TouchableOpacity
                      onPress={() => setShowPassword((prev) => !prev)}
                    >
                      <Icon
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={20}
                        color="#999"
                      />
                    </TouchableOpacity>
                  </View>
                  {touched.password && errors.password && (
                    <Text style={styles.error}>{errors.password}</Text>
                  )}
                </View>

                <TouchableOpacity
                  style={[
                    styles.primaryBtn,
                    (!isValid || isSubmitting) && { opacity: 0.5 },
                  ]}
                  onPress={handleSubmit}
                  disabled={!isValid || isSubmitting}
                >
                  <Text style={styles.primaryBtnText}>
                    {isSubmitting ? 'Logging in...' : 'Login'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </Formik>

          <View className="dividerRow" style={styles.dividerRow}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.divider} />
          </View>

          <TouchableOpacity
            style={styles.googleBtn}
            onPress={handleGoogleSignIn}
            disabled={loadingGoogle}
          >
            <Icon name="logo-google" size={20} color="#111" />
            <Text style={styles.googleBtnText}>
              {loadingGoogle ? 'Please wait...' : 'Continue with Google'}
            </Text>
          </TouchableOpacity>

          <View style={styles.bottomRow}>
            <Text style={styles.bottomText}>Don&apos;t have an account?</Text>
            <TouchableOpacity onPress={() => navigation.navigate('SignUp')}>
              <Text style={[styles.bottomText, { fontWeight: '700' }]}>
                {' '}
                Sign up
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 80,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111',
  },
  subtitle: {
    fontSize: 14,
    color: '#777',
    marginTop: 4,
    marginBottom: 32,
  },
  inputWrapper: {
    marginBottom: 18,
  },
  label: {
    fontSize: 13,
    color: '#555',
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f7f7f7',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
  },
  inputRowError: {
    borderWidth: 1,
    borderColor: '#e53935',
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#111',
  },
  error: {
    marginTop: 4,
    color: '#e53935',
    fontSize: 12,
  },
  primaryBtn: {
    marginTop: 12,
    backgroundColor: '#111',
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#eee',
  },
  dividerText: {
    marginHorizontal: 10,
    color: '#999',
    fontSize: 12,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#eee',
    height: 50,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 3,
  },
  googleBtnText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '600',
    color: '#111',
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
  },
  bottomText: {
    fontSize: 13,
    color: '#555',
  },
});
