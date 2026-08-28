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
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { authService } from '../../src/api/auth';
import { useAuth } from '../../src/context/auth-context';

const ACCENT = '#15803d';
const INK = '#0b1f13';
const MUTED = '#7a8890';
const BG = '#f4f7f5';
const CARD = '#ffffff';
const LINE = '#e6ebe8';
const DANGER = '#dc2626';

export default function SecurityScreen() {
  const { logout } = useAuth();
  const router = useRouter();

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChangePassword = async () => {
    if (!current) {
      Alert.alert('Current password required', 'Enter your current password.');
      return;
    }
    if (next.length < 8) {
      Alert.alert('Weak password', 'New password must be at least 8 characters.');
      return;
    }
    if (next !== confirm) {
      Alert.alert('Passwords do not match', 'The new passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      await authService.changePassword(current, next);
      Alert.alert('Password changed', 'Your password has been updated.');
      setCurrent('');
      setNext('');
      setConfirm('');
    } catch (err: any) {
      Alert.alert('Change failed', err?.message ?? 'Could not change password.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/login');
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.sectionLabel}>Change Password</Text>
        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Current password</Text>
          <TextInput
            style={styles.input}
            secureTextEntry
            value={current}
            onChangeText={setCurrent}
            placeholder="Current password"
            placeholderTextColor="#aab4bb"
          />
          <Text style={styles.fieldLabel}>New password</Text>
          <TextInput
            style={styles.input}
            secureTextEntry
            value={next}
            onChangeText={setNext}
            placeholder="At least 8 characters"
            placeholderTextColor="#aab4bb"
          />
          <Text style={styles.fieldLabel}>Confirm new password</Text>
          <TextInput
            style={styles.input}
            secureTextEntry
            value={confirm}
            onChangeText={setConfirm}
            placeholder="Re-enter new password"
            placeholderTextColor="#aab4bb"
          />
          <Pressable
            style={[styles.button, saving && styles.buttonDisabled]}
            onPress={handleChangePassword}
            disabled={saving}
          >
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Update Password</Text>}
          </Pressable>
        </View>

        <Text style={styles.sectionLabel}>Session</Text>
        <Pressable style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={18} color={DANGER} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </Pressable>

        <Text style={styles.version}>TeaLink Driver · v1.0.0</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: BG },
  container: { flex: 1, backgroundColor: BG },
  content: { padding: 20, paddingBottom: 40 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: MUTED,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  card: { backgroundColor: CARD, borderRadius: 16, borderWidth: 1, borderColor: LINE, padding: 16, marginBottom: 22 },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: INK, marginBottom: 8, marginTop: 12 },
  input: {
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: INK,
    backgroundColor: '#fff',
  },
  button: { backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 16 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingVertical: 15,
    borderWidth: 1,
    borderColor: '#fee2e2',
  },
  logoutText: { color: DANGER, fontSize: 15, fontWeight: '600' },
  version: { textAlign: 'center', fontSize: 12, color: MUTED, marginTop: 18 },
});
