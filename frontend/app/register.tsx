import { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, Link } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'user' | 'provider'>('user');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!email || !password || !name) return Alert.alert('Please fill all fields');
    if (password.length < 6) return Alert.alert('Password must be at least 6 chars');
    setLoading(true);
    try {
      await register(email.trim().toLowerCase(), password, name, role);
      router.replace('/city-select');
    } catch (e: any) {
      Alert.alert('Registration failed', e?.response?.data?.message || 'Try again');
    } finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={styles.container} testID="register-screen">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={styles.inner}>
          <Text style={styles.title}>Create account</Text>
          <Text style={styles.subtitle}>Join the platform</Text>

          <TextInput testID="register-name-input" style={styles.input} placeholder="Full name" value={name} onChangeText={setName} />
          <TextInput testID="register-email-input" style={styles.input} placeholder="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          <TextInput testID="register-password-input" style={styles.input} placeholder="Password (min 6)" value={password} onChangeText={setPassword} secureTextEntry />

          <View style={styles.roleRow}>
            <TouchableOpacity testID="role-user-btn" style={[styles.roleBtn, role === 'user' && styles.roleBtnActive]} onPress={() => setRole('user')}>
              <Text style={[styles.roleText, role === 'user' && styles.roleTextActive]}>I'm a user</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="role-provider-btn" style={[styles.roleBtn, role === 'provider' && styles.roleBtnActive]} onPress={() => setRole('provider')}>
              <Text style={[styles.roleText, role === 'provider' && styles.roleTextActive]}>I'm a workshop</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity testID="register-submit-button" style={styles.primaryBtn} onPress={onSubmit} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Sign up</Text>}
          </TouchableOpacity>

          <Link href="/login" testID="back-to-login-link" style={styles.link}>Already have an account? Sign in</Link>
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
  roleRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  roleBtn: { flex: 1, borderWidth: 1, borderColor: '#e1e1e1', borderRadius: 12, padding: 14, alignItems: 'center', minHeight: 48 },
  roleBtnActive: { backgroundColor: '#0b0b0b', borderColor: '#0b0b0b' },
  roleText: { color: '#333', fontWeight: '600' },
  roleTextActive: { color: '#fff' },
  primaryBtn: { backgroundColor: '#0b0b0b', borderRadius: 12, padding: 16, alignItems: 'center', minHeight: 48 },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  link: { color: '#0066cc', fontSize: 14, marginTop: 16, textAlign: 'center' },
});
