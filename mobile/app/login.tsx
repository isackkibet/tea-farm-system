import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/context/auth-context';

const ACCENT = '#1DD8A6';
const ACCENT_DARK = '#0fb386';
const INK = '#0d1b16';
const LABEL = '#6b7a72';
const MUTED = '#9aa6a0';
const LINE = '#e3e9e6';
const ERROR = '#dc2626';

export default function LoginScreen() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password) {
      setError('Enter your email and password');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      router.replace('/');
    } catch (err: any) {
      setError(err?.message ?? 'Login failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Logo + wordmark */}
        <View style={styles.brand}>
          <View style={styles.logoMark}>
            <Text style={styles.logoLetter}>P</Text>
          </View>
          <Text style={styles.wordmark}>tealink</Text>
        </View>

        <Text style={styles.title}>Login</Text>
        <Text style={styles.subtitle}>Welcome back! Sign in to continue.</Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {/* Email */}
        <Text style={styles.fieldLabel}>Email</Text>
        <View style={styles.inputWrap}>
          <Ionicons name="mail-outline" size={18} color={MUTED} />
          <TextInput
            style={styles.input}
            placeholder="Enter your email"
            placeholderTextColor={MUTED}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
        </View>

        {/* Password */}
        <Text style={styles.fieldLabel}>Password</Text>
        <View style={styles.inputWrap}>
          <Ionicons name="lock-closed-outline" size={18} color={MUTED} />
          <TextInput
            style={styles.input}
            placeholder="Enter your password"
            placeholderTextColor={MUTED}
            secureTextEntry={!showPass}
            value={password}
            onChangeText={setPassword}
          />
          <Pressable onPress={() => setShowPass((v) => !v)} hitSlop={10}>
            <Ionicons
              name={showPass ? 'eye-off-outline' : 'eye-outline'}
              size={18}
              color={MUTED}
            />
          </Pressable>
        </View>

        {/* Remember + forgot */}
        <View style={styles.metaRow}>
          <Pressable style={styles.checkboxRow} onPress={() => setRemember((v) => !v)} hitSlop={8}>
            <View style={[styles.checkbox, remember && styles.checkboxOn]}>
              {remember ? <Ionicons name="checkmark" size={13} color="#fff" /> : null}
            </View>
            <Text style={styles.checkboxLabel}>Remember me</Text>
          </Pressable>
          <Pressable onPress={() => Alert.alert('Forgot password', 'Password reset is coming soon.')} hitSlop={8}>
            <Text style={styles.link}>Forgot password?</Text>
          </Pressable>
        </View>

        {/* Primary button */}
        <Pressable
          style={[styles.primaryBtn, submitting && styles.btnDisabled]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryBtnText}>Sign In</Text>
          )}
        </Pressable>

        <View style={styles.dividerRow}>
          <View style={styles.divider} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.divider} />
        </View>

        {/* Google button */}
        <Pressable style={styles.googleBtn} onPress={() => Alert.alert('Google', 'Google sign-in is coming soon.')}>
          <Ionicons name="logo-google" size={18} color={INK} />
          <Text style={styles.googleText}>Sign in with Google</Text>
        </Pressable>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <Pressable onPress={() => Alert.alert('Register', 'Registration is coming soon.')} hitSlop={8}>
            <Text style={styles.link}>Register</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#ffffff' },
  container: { flex: 1, backgroundColor: '#ffffff' },
  content: { paddingHorizontal: 24, paddingVertical: 56 },
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 40 },
  logoMark: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLetter: { color: '#fff', fontSize: 22, fontWeight: '800' },
  wordmark: { fontSize: 26, fontWeight: '700', color: ACCENT, letterSpacing: -0.5 },
  title: { fontSize: 28, fontWeight: '800', color: INK, marginBottom: 6 },
  subtitle: { fontSize: 15, color: LABEL, marginBottom: 28 },
  error: { color: ERROR, fontSize: 13, marginBottom: 14 },
  fieldLabel: { fontSize: 14, fontWeight: '600', color: INK, marginBottom: 8 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 50,
    paddingHorizontal: 16,
    marginBottom: 16,
    height: 52,
    gap: 10,
  },
  input: { flex: 1, fontSize: 15, color: INK, paddingVertical: 0 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: LINE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: ACCENT, borderColor: ACCENT },
  checkboxLabel: { fontSize: 14, color: LABEL },
  link: { fontSize: 14, fontWeight: '600', color: ACCENT },
  primaryBtn: {
    backgroundColor: ACCENT,
    borderRadius: 50,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: { opacity: 0.6 },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 24 },
  divider: { flex: 1, height: 1, backgroundColor: LINE },
  dividerText: { fontSize: 13, color: MUTED },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 50,
    height: 52,
    backgroundColor: '#fff',
  },
  googleText: { fontSize: 15, fontWeight: '600', color: INK },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 28 },
  footerText: { fontSize: 14, color: LABEL },
});
