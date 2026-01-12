import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
  Image,
  ScrollView,
  TextInput,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import auth from '@react-native-firebase/auth';
import { dbRoot } from '../config/firebase';
import {
  clearStoredUser,
  getStoredUser,
  setStoredUser,
} from '../utils/userStore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  launchCamera,
  launchImageLibrary,
} from 'react-native-image-picker';

const ASYNC_USER_ID_KEY = 'TASKAPP_USER_ID';

// Same rule as signup: min 6, at least 1 number
const passwordIsValid = (val) => {
  if (!val) return false;
  if (val.length < 6) return false;
  if (!/\d/.test(val)) return false;
  return true;
};

export default function ProfileScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    completed: 0,
    pending: 0,
  });

  const [localUser, setLocalUser] = useState(null);

  // Edit modal state
  const [editVisible, setEditVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [avatarUri, setAvatarUri] = useState('');
  const [saving, setSaving] = useState(false);

  const [nameError, setNameError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Logout confirm modal
  const [logoutVisible, setLogoutVisible] = useState(false);

  useEffect(() => {
    getStoredUser().then(setLocalUser);

    const uid = auth().currentUser?.uid;
    if (!uid) return;

    const profileRef = dbRoot().child(`users/${uid}/profile`);
    profileRef.once('value').then((snap) => {
      const data = snap.val() || null;
      setProfile(data);
      if (data?.image) {
        setAvatarUri(data.image);
      }
    });

    const tasksRef = dbRoot().child(`tasks/${uid}`);
    const listener = tasksRef.on('value', (snap) => {
      const data = snap.val() || {};
      const arr = Object.keys(data).map((id) => data[id]);
      const total = arr.length;
      const completed = arr.filter(
        (t) => t.status === 'completed'
      ).length;
      const pending = total - completed;
      setStats({ total, completed, pending });
    });

    return () => tasksRef.off('value', listener);
  }, []);

  const name =
    profile?.name || localUser?.name || 'User';
  const email =
    profile?.email ||
    localUser?.email ||
    auth().currentUser?.email ||
    '';

  // ----------------------------
  //      LOGOUT LOGIC
  // ----------------------------
  const handleLogoutConfirm = async () => {
    try {
      await auth().signOut();
      await AsyncStorage.removeItem(ASYNC_USER_ID_KEY);
      await clearStoredUser();
    } catch (e) {
      console.warn('Logout error', e);
      Alert.alert(
        'Logout failed',
        e?.message || 'Please try again'
      );
    } finally {
      setLogoutVisible(false);
    }
  };

  // ----------------------------
  //      EDIT MODAL LOGIC
  // ----------------------------
  const openEdit = () => {
    setEditName(name);
    setEditPassword('');
    setNameError('');
    setPasswordError('');
    if (profile?.image) {
      setAvatarUri(profile.image);
    }
    setEditVisible(true);
  };

  const handlePickImage = () => {
    Alert.alert('Profile photo', 'Choose an option', [
      {
        text: 'Camera',
        onPress: openCamera,
      },
      {
        text: 'Gallery',
        onPress: openGallery,
      },
      {
        text: 'Cancel',
        style: 'cancel',
      },
    ]);
  };

  const openCamera = () => {
    launchCamera(
      {
        mediaType: 'photo',
        quality: 0.7,
      },
      (res) => {
        if (res.didCancel) return;
        if (res.errorCode) {
          console.warn('Camera error', res.errorMessage);
          Alert.alert(
            'Camera error',
            res.errorMessage || 'Try again'
          );
          return;
        }
        const uri = res.assets?.[0]?.uri;
        if (uri) setAvatarUri(uri);
      }
    );
  };

  const openGallery = () => {
    launchImageLibrary(
      {
        mediaType: 'photo',
        quality: 0.7,
      },
      (res) => {
        if (res.didCancel) return;
        if (res.errorCode) {
          console.warn('Gallery error', res.errorMessage);
          Alert.alert(
            'Gallery error',
            res.errorMessage || 'Try again'
          );
          return;
        }
        const uri = res.assets?.[0]?.uri;
        if (uri) setAvatarUri(uri);
      }
    );
  };

  const handleSaveProfile = async () => {
    const trimmedName = editName.trim();
    let hasError = false;

    // Name validation
    if (!trimmedName) {
      setNameError('Name is required');
      hasError = true;
    } else if (trimmedName.length < 3) {
      setNameError('Name must be at least 3 characters');
      hasError = true;
    } else if (trimmedName.length > 30) {
      setNameError('Name cannot exceed 30 characters');
      hasError = true;
    } else {
      setNameError('');
    }

    // Password validation (optional)
    const wantsPasswordChange = editPassword.length > 0;
    if (wantsPasswordChange) {
      if (!passwordIsValid(editPassword)) {
        setPasswordError(
          'Password must be at least 6 characters and contain at least one number'
        );
        hasError = true;
      } else {
        setPasswordError('');
      }
    } else {
      setPasswordError('');
    }

    if (hasError) return;

    const uid = auth().currentUser?.uid;
    if (!uid) return;

    try {
      setSaving(true);

      const updates = {
        name: trimmedName,
        email: email,
        image: avatarUri || '',
      };

      // Update Realtime Database
      await dbRoot()
        .child(`users/${uid}/profile`)
        .update(updates);

      const currentUser = auth().currentUser;

      // Update display name + photo in Auth
      if (currentUser) {
        await currentUser.updateProfile({
          displayName: trimmedName,
          photoURL: avatarUri || null,
        });

        // If password change requested:
        if (wantsPasswordChange) {
          try {
            await currentUser.updatePassword(editPassword);
            Alert.alert(
              'Success',
              'Password updated successfully'
            );
          } catch (err) {
            console.warn('Password update error', err);
            Alert.alert(
              'Password update failed',
              err?.message ||
                'You may need to log in again before changing password.'
            );
          }
        }
      }

      // Update local store
      await setStoredUser({
        uid,
        name: trimmedName,
        email,
      });

      // Refresh local profile state
      setProfile((prev) => ({
        ...(prev || {}),
        ...updates,
      }));

      setEditVisible(false);
    } catch (err) {
      console.warn('Profile update error', err);
      Alert.alert(
        'Update failed',
        err?.message || 'Please try again'
      );
    } finally {
      setSaving(false);
    }
  };

  // ----------------------------
  //   NAVIGATION FROM STATS
  // ----------------------------
  const goToMyTasks = (filter) => {
    // Assume tumne navigator me screen ka name "MyTasks" rakha hua hai
    navigation?.navigate('MyTasks', { filter });
  };

  return (
    <View style={styles.container}>
      {/* Header row */}
      <View style={styles.headerRow}>
        <Text style={styles.title}>Profile</Text>
        <TouchableOpacity
          style={styles.editIconBtn}
          onPress={openEdit}
        >
          <Icon name="create-outline" size={18} color="#111" />
          <Text style={styles.editText}>Edit</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile card */}
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.avatar}
            activeOpacity={0.8}
            onPress={openEdit}
          >
            {avatarUri ? (
              <Image
                source={{ uri: avatarUri }}
                style={styles.avatarImage}
              />
            ) : (
              <Text style={styles.avatarText}>
                {name ? name.charAt(0).toUpperCase() : 'U'}
              </Text>
            )}
            <View style={styles.avatarBadge}>
              <Icon
                name="camera-outline"
                size={14}
                color="#fff"
              />
            </View>
          </TouchableOpacity>

          <Text style={styles.name}>{name}</Text>
          <Text style={styles.email}>{email}</Text>
        </View>

        {/* Stats – now clickable */}
        <View style={styles.statsRow}>
          {/* TOTAL */}
          <TouchableOpacity
            style={styles.statCard}
            activeOpacity={0.8}
            onPress={() => goToMyTasks('all')}
          >
            <Text style={styles.statNumber}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total Tasks</Text>
          </TouchableOpacity>

          {/* COMPLETED */}
          <TouchableOpacity
            style={styles.statCard}
            activeOpacity={0.8}
            onPress={() => goToMyTasks('completed')}
          >
            <Text style={styles.statNumber}>
              {stats.completed}
            </Text>
            <Text style={styles.statLabel}>Completed</Text>
          </TouchableOpacity>

          {/* PENDING */}
          <TouchableOpacity
            style={styles.statCard}
            activeOpacity={0.8}
            onPress={() => goToMyTasks('pending')}
          >
            <Text style={styles.statNumber}>
              {stats.pending}
            </Text>
            <Text style={styles.statLabel}>Pending</Text>
          </TouchableOpacity>
        </View>

        {/* Logout with confirm modal */}
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => setLogoutVisible(true)}
        >
          <Icon
            name="log-out-outline"
            size={20}
            color="#e53935"
          />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* EDIT PROFILE MODAL */}
      <Modal
        visible={editVisible}
        animationType="slide"
        transparent={true}
        statusBarTranslucent={true}
        onRequestClose={() => setEditVisible(false)}
      >
        <View style={styles.modalRoot}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />

            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <TouchableOpacity
                onPress={() => setEditVisible(false)}
              >
                <Icon
                  name="close-outline"
                  size={24}
                  color="#111"
                />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={{ paddingBottom: 20 }}
              showsVerticalScrollIndicator={false}
            >
              {/* Avatar picker */}
              <View style={styles.modalAvatarBlock}>
                <TouchableOpacity
                  style={styles.modalAvatar}
                  onPress={handlePickImage}
                  activeOpacity={0.9}
                >
                  {avatarUri ? (
                    <Image
                      source={{ uri: avatarUri }}
                      style={styles.modalAvatarImage}
                    />
                  ) : (
                    <Text style={styles.modalAvatarText}>
                      {name
                        ? name.charAt(0).toUpperCase()
                        : 'U'}
                    </Text>
                  )}
                  <View style={styles.modalAvatarBadge}>
                    <Icon
                      name="camera-outline"
                      size={14}
                      color="#fff"
                    />
                  </View>
                </TouchableOpacity>
                <Text style={styles.modalAvatarHint}>
                  Tap to change photo
                </Text>
              </View>

              {/* Name */}
              <View style={styles.fieldBlock}>
                <Text style={styles.fieldLabel}>
                  Name <Text style={{ color: '#e53935' }}>*</Text>
                </Text>
                <View style={styles.fieldRow}>
                  <Icon
                    name="person-outline"
                    size={18}
                    color="#999"
                    style={{ marginRight: 6 }}
                  />
                  <TextInput
                    value={editName}
                    onChangeText={(text) => {
                      setEditName(text);
                      if (nameError) setNameError('');
                    }}
                    placeholder="Your name"
                    style={styles.textInputLike}
                    placeholderTextColor="#aaa"
                  />
                </View>
                {nameError ? (
                  <Text style={styles.errorText}>{nameError}</Text>
                ) : null}
              </View>

              {/* Email (read-only) */}
              <View style={styles.fieldBlock}>
                <Text style={styles.fieldLabel}>Email</Text>
                <View
                  style={[
                    styles.fieldRow,
                    { backgroundColor: '#f3f3f3' },
                  ]}
                >
                  <Icon
                    name="mail-outline"
                    size={18}
                    color="#999"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.readonlyText}>
                    {email}
                  </Text>
                </View>
              </View>

              {/* Password (optional) */}
              <View style={styles.fieldBlock}>
                <Text style={styles.fieldLabel}>
                  Password (optional)
                </Text>
                <View style={styles.fieldRow}>
                  <Icon
                    name="lock-closed-outline"
                    size={18}
                    color="#999"
                    style={{ marginRight: 6 }}
                  />
                  <TextInput
                    value={editPassword}
                    onChangeText={(text) => {
                      setEditPassword(text);
                      if (passwordError)
                        setPasswordError('');
                    }}
                    placeholder="Enter new password"
                    placeholderTextColor="#aaa"
                    secureTextEntry
                    style={styles.textInputLike}
                  />
                </View>
                {passwordError ? (
                  <Text style={styles.errorText}>
                    {passwordError}
                  </Text>
                ) : null}
                <Text style={styles.passwordHint}>
                  Leave blank if you don&apos;t want to change your
                  password. It must be at least 6 characters and
                  contain at least one number.
                </Text>
              </View>

              {/* Save button */}
              <TouchableOpacity
                style={[
                  styles.saveProfileBtn,
                  saving && { opacity: 0.5 },
                ]}
                onPress={handleSaveProfile}
                disabled={saving}
              >
                <Text style={styles.saveProfileText}>
                  {saving ? 'Saving...' : 'Save changes'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* LOGOUT CONFIRM MODAL */}
      <Modal
        transparent
        visible={logoutVisible}
        animationType="fade"
        onRequestClose={() => setLogoutVisible(false)}
      >
        <View style={styles.logoutBackdrop}>
          <View style={styles.logoutCard}>
            <View style={styles.logoutIconWrapper}>
              <Icon
                name="log-out-outline"
                size={26}
                color="#e53935"
              />
            </View>
            <Text style={styles.logoutTitle}>
              Logout?
            </Text>
            <Text style={styles.logoutMessage}>
              You will be signed out from this device.
            </Text>

            <View style={styles.logoutButtonsRow}>
              <TouchableOpacity
                style={styles.logoutCancelBtn}
                onPress={() => setLogoutVisible(false)}
              >
                <Text style={styles.logoutCancelText}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.logoutConfirmBtn}
                onPress={handleLogoutConfirm}
              >
                <Text style={styles.logoutConfirmText}>
                  Logout
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 50,
    backgroundColor: '#f5f5f5',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    flex: 1,
    fontSize: 24,
    fontWeight: '800',
    color: '#111',
  },
  editIconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#fff',
  },
  editText: {
    marginLeft: 4,
    fontSize: 12,
    fontWeight: '600',
    color: '#111',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 3,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#111',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    position: 'relative',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '800',
  },
  avatarBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
  },
  email: {
    marginTop: 2,
    fontSize: 13,
    color: '#777',
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: 18,
    justifyContent: 'space-between',
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 10,
    alignItems: 'center',
    marginHorizontal: 4,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
    elevation: 2,
  },
  statNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111',
  },
  statLabel: {
    marginTop: 4,
    fontSize: 11,
    color: '#777',
    textTransform: 'uppercase',
  },
  logoutBtn: {
    marginTop: 30,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#ffe5e5',
  },
  logoutText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: '700',
    color: '#e53935',
  },

  // Edit modal root – darker, hides tabs behind
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  modalSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
    maxHeight: '90%',
  },
  modalHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#ddd',
    marginBottom: 8,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
  },
  modalAvatarBlock: {
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 12,
  },
  modalAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#111',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  modalAvatarImage: {
    width: '100%',
    height: '100%',
  },
  modalAvatarText: {
    color: '#fff',
    fontSize: 30,
    fontWeight: '800',
  },
  modalAvatarBadge: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalAvatarHint: {
    marginTop: 6,
    fontSize: 11,
    color: '#888',
  },
  fieldBlock: {
    marginTop: 10,
  },
  fieldLabel: {
    fontSize: 12,
    color: '#777',
    marginBottom: 6,
    fontWeight: '500',
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f7f7f9',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  textInputLike: {
    flex: 1,
    fontSize: 14,
    color: '#111',
  },
  readonlyText: {
    flex: 1,
    fontSize: 14,
    color: '#777',
  },
  errorText: {
    marginTop: 4,
    fontSize: 11,
    color: '#e53935',
  },
  passwordHint: {
    marginTop: 6,
    fontSize: 11,
    color: '#999',
  },
  saveProfileBtn: {
    marginTop: 16,
    backgroundColor: '#111',
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveProfileText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },

  // Logout confirm modal
  logoutBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutCard: {
    width: '80%',
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
    elevation: 6,
  },
  logoutIconWrapper: {
    alignSelf: 'center',
    marginBottom: 6,
  },
  logoutTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
    textAlign: 'center',
    marginBottom: 4,
  },
  logoutMessage: {
    fontSize: 13,
    color: '#555',
    textAlign: 'center',
    marginBottom: 14,
  },
  logoutButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  logoutCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#f3f3f3',
    marginRight: 8,
  },
  logoutCancelText: {
    fontSize: 13,
    color: '#555',
    fontWeight: '500',
  },
  logoutConfirmBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#e53935',
  },
  logoutConfirmText: {
    fontSize: 13,
    color: '#fff',
    fontWeight: '600',
  },
});
