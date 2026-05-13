import { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../src/context/AuthContext';

export default function Index() {
  const router = useRouter();
  const { token, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (token) router.replace('/home');
    else router.replace('/login');
  }, [isLoading, token]);

  return (
    <SafeAreaView style={styles.container} testID="splash-screen">
      <Text style={styles.title}>Auto Search</Text>
      <Text style={styles.subtitle}>Pre-purchase car inspection marketplace</Text>
      <ActivityIndicator size="large" color="#1a1a1a" style={{ marginTop: 32 }} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#fff' },
  title: { fontSize: 32, fontWeight: '800', color: '#0b0b0b' },
  subtitle: { fontSize: 14, color: '#666', marginTop: 8, textAlign: 'center' },
});
