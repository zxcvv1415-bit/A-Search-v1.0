import { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, Link } from 'expo-router';
import { forgotPassword } from '../src/services/api';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = async () => {
    if (!email) return Alert.alert('Please enter your email');
    setLoading(true);
    try {
      await forgotPassword(email.trim().toLowerCase());
      setSent(true);
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'Try again');
    } finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={styles.container} testID="forgot-screen">
      <View style={styles.inner}>
        <Text style={styles.title}>Forgot password</Text>
        <Text style={styles.subtitle}>Enter your email and we'll send a reset code.</Text>
        <TextInput testID="forgot-email-input" style={styles.input} placeholder="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <TouchableOpacity testID="forgot-submit-button" style={styles.primaryBtn} onPress={onSubmit} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Send reset code</Text>}
        </TouchableOpacity>
        {sent && <Text testID="forgot-success" style={styles.success}>If your email exists in our system, you will receive a reset code shortly.</Text>}
        <Link href="/login" testID="back-to-login" style={styles.link}>Back to login</Link>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  inner: { flex: 1, padding: 24, justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '800', color: '#0b0b0b', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 28 },
  input: { borderWidth: 1, borderColor: '#e1e1e1', borderRadius: 12, padding: 14, fontSize: 16, marginBottom: 12, backgroundColor: '#fafafa', minHeight: 48 },
  primaryBtn: { backgroundColor: '#0b0b0b', borderRadius: 12, padding: 16, alignItems: 'center', minHeight: 48 },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  success: { color: '#1a7a30', marginTop: 16, textAlign: 'center' },
  link: { color: '#0066cc', fontSize: 14, marginTop: 24, textAlign: 'center' },
});
