import React, { useEffect } from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';

export default function SplashScreen({ navigation }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      navigation.replace('Login');
    }, 1200);

    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.container}>
      {/* Decorative background blobs */}
      <View style={styles.blobTop} />
      <View style={styles.blobBottom} />

      {/* Logo mark */}
      <View style={styles.logoWrapper}>
        <View style={styles.logoBadge}>
          <Text style={styles.logoLetter}>T</Text>
        </View>
        <Text style={styles.logoText}>Taskify</Text>
        <Text style={styles.subText}>Organize your day like a pro</Text>
      </View>

      {/* Loader + small hint */}
      <View style={styles.footer}>
        <ActivityIndicator size="small" color="#111" />
        <Text style={styles.loadingText}>Getting things ready...</Text>
      </View>
    </View>
  );
}

const PRIMARY = '#111';
const BG = '#f5f5f5';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Soft background accents
  blobTop: {
    position: 'absolute',
    top: -80,
    right: -60,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: '#e0e0ff',
    opacity: 0.4,
  },
  blobBottom: {
    position: 'absolute',
    bottom: -100,
    left: -60,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: '#ffe0e0',
    opacity: 0.35,
  },

  logoWrapper: {
    alignItems: 'center',
  },
  logoBadge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: PRIMARY,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 18,
    elevation: 6,
  },
  logoLetter: {
    color: '#fff',
    fontSize: 34,
    fontWeight: '800',
  },
  logoText: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 1,
    color: PRIMARY,
  },
  subText: {
    marginTop: 6,
    fontSize: 14,
    color: '#666',
  },

  footer: {
    position: 'absolute',
    bottom: 60,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 8,
    fontSize: 12,
    color: '#777',
  },
});
