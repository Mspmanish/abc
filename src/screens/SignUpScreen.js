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
  Modal,
} from 'react-native';
import { Formik } from 'formik';
import * as Yup from 'yup';
import Icon from 'react-native-vector-icons/Ionicons';
import auth from '@react-native-firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { dbRoot } from '../config/firebase';
import { setStoredUser } from '../utils/userStore';

const PENDING_KEY = 'SIGNUP_PENDING';
const ASYNC_USER_ID_KEY = 'TASKAPP_USER_ID';

// ✅ Validation schema
const SignUpSchema = Yup.object().shape({
  name: Yup.string()
    .trim("space not allowed")
    .min(3, 'Name must be at least 3 characters')
    .max(30, 'Name must be at most 30 characters')
    .required('Name is required'),
  email: Yup.string()
    .email('Please enter a valid email')
    .required('Email is required'),
  password: Yup.string()
    .trim()
    .min(6, 'Password must be at least 6 characters')
    .matches(/\d/, 'Password must contain at least one number')
    .matches(/[A-Za-z]/, 'Password must contain at least one letter')
    .required('Password is required'),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('password')], 'Passwords must match')
    .required('Confirm Password is required'),
});

export default function SignUpScreen({ navigation }) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [successVisible, setSuccessVisible] = useState(false);

  const handleSignUp = async (values, { setSubmitting, resetForm }) => {
    try {
      await AsyncStorage.setItem(PENDING_KEY, '1');

      const res = await auth().createUserWithEmailAndPassword(
        values.email.trim(),
        values.password
      );

      const fbUser = res.user;
      const uid = fbUser.uid;

      const profileRef = dbRoot().child(`users/${uid}/profile`);
      await profileRef.set({
        name: values.name.trim(),
        email: values.email.trim(),
        image: '',
        createdAt: Date.now(),
      });

      await AsyncStorage.setItem(ASYNC_USER_ID_KEY, uid);
      await setStoredUser({
        uid,
        name: values.name.trim(),
        email: values.email.trim(),
      });

      await AsyncStorage.removeItem(PENDING_KEY);

      // ✅ Clear form + show success modal
      resetForm();
      setSuccessVisible(true);
    } catch (e) {
      console.warn(e);
      Alert.alert('Sign up failed', e.message || 'Please try again');
      await AsyncStorage.removeItem(PENDING_KEY);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSuccessClose = () => {
    setSuccessVisible(false);
    navigation.goBack(); // go to Login screen
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#fff' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.container}>
          <Text style={styles.title}>Create Account ✨</Text>
          <Text style={styles.subtitle}>
            Sign up to start organizing your tasks
          </Text>

          <Formik
            initialValues={{
              name: '',
              email: '',
              password: '',
              confirmPassword: '',
            }}
            validationSchema={SignUpSchema}
            onSubmit={handleSignUp}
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
                {/* Name */}
                <View style={styles.inputWrapper}>
                  <Text style={styles.label}>Name</Text>
                  <View
                    style={[
                      styles.inputRow,
                      touched.name && errors.name && styles.inputRowError,
                    ]}
                  >
                    <Icon
                      name="person-outline"
                      size={20}
                      color="#999"
                      style={{ marginRight: 8 }}
                    />
                    <TextInput
                      placeholder="Your name"
                      style={styles.input}
                      autoCapitalize="words"
                      value={values.name}
                      onChangeText={(text) => {
                        handleChange('name')(text);
                        setFieldTouched('name', true, false);
                      }}
                      onBlur={handleBlur('name')}
                    />
                  </View>
                  {touched.name && errors.name && (
                    <Text style={styles.error}>{errors.name}</Text>
                  )}
                </View>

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

                {/* Confirm Password */}
                <View style={styles.inputWrapper}>
                  <Text style={styles.label}>Confirm Password</Text>
                  <View
                    style={[
                      styles.inputRow,
                      touched.confirmPassword &&
                        errors.confirmPassword &&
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
                      secureTextEntry={!showConfirmPassword}
                      value={values.confirmPassword}
                      onChangeText={(text) => {
                        handleChange('confirmPassword')(text);
                        setFieldTouched('confirmPassword', true, false);
                      }}
                      onBlur={handleBlur('confirmPassword')}
                    />
                    <TouchableOpacity
                      onPress={() =>
                        setShowConfirmPassword((prev) => !prev)
                      }
                    >
                      <Icon
                        name={
                          showConfirmPassword
                            ? 'eye-off-outline'
                            : 'eye-outline'
                        }
                        size={20}
                        color="#999"
                      />
                    </TouchableOpacity>
                  </View>
                  {touched.confirmPassword && errors.confirmPassword && (
                    <Text style={styles.error}>{errors.confirmPassword}</Text>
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
                    {isSubmitting ? 'Creating...' : 'Create account'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </Formik>

          <View style={styles.bottomRow}>
            <Text style={styles.bottomText}>Already have an account?</Text>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Text style={[styles.bottomText, { fontWeight: '700' }]}>
                {' '}
                Login
              </Text>
            </TouchableOpacity>
          </View>

          {/* ✅ Success Modal */}
          <Modal
            transparent
            visible={successVisible}
            animationType="fade"
            onRequestClose={() => setSuccessVisible(false)}
          >
            <View style={styles.modalBackdrop}>
              <View style={styles.modalCard}>
                <View style={styles.modalIconCircle}>
                  <Icon name="checkmark" size={36} color="#fff" />
                </View>
                <Text style={styles.modalTitle}>Account Created</Text>
                <Text style={styles.modalMessage}>
                  Your account has been created successfully. You can now log in
                  and start managing your tasks.
                </Text>
                <TouchableOpacity
                  style={styles.modalButton}
                  onPress={handleSuccessClose}
                >
                  <Text style={styles.modalButtonText}>Go to Login</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>
        </View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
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
    marginBottom: 16,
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
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
  },
  bottomText: {
    fontSize: 13,
    color: '#555',
  },

  // Modal styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    width: '80%',
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 20,
    elevation: 8,
  },
  modalIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#4caf50',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalMessage: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  modalButton: {
    backgroundColor: '#111',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 999,
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});
