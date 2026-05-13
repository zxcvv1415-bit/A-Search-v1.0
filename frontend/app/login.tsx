import { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity, Alert,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, Link } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!email || !password) return Alert.alert('Please fill all fields');
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
      router.replace('/city-select');
    } catch (e: any) {
      Alert.alert('Login failed', e?.response?.data?.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} testID="login-screen">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={styles.inner}>
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>Sign in to continue</Text>

          <TextInput
            testID="login-email-input"
            style={styles.input} placeholder="Email" placeholderTextColor="#999"
            value={email} onChangeText={setEmail}
            autoCapitalize="none" autoComplete="email" keyboardType="email-address"
          />
          <TextInput
            testID="login-password-input"
            style={styles.input} placeholder="Password" placeholderTextColor="#999"
            value={password} onChangeText={setPassword} secureTextEntry
          />

          <TouchableOpacity testID="login-submit-button" style={styles.primaryBtn} onPress={onSubmit} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Sign in</Text>}
          </TouchableOpacity>

          <View style={styles.row}>
            <Link href="/forgot-password" testID="forgot-link" style={styles.link}>Forgot password?</Link>
            <Link href="/register"        testID="register-link" style={styles.link}>Create account</Link>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  inner: { flex: 1, padding: 24, justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '800', color: '#0b0b0b', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 28 },
  input: { borderWidth: 1, borderColor: '#e1e1e1', borderRadius: 12, padding: 14, fontSize: 16, marginBottom: 12, backgroundColor: '#fafafa', minHeight: 48 },
  primaryBtn: { backgroundColor: '#0b0b0b', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 8, minHeight: 48 },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  link: { color: '#0066cc', fontSize: 14 },
});
