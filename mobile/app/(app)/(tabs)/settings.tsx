import { Alert, ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import type { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../../src/context/auth-context';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

const ACCENT = '#15803d';
const INK = '#0b1f13';
const MUTED = '#7a8890';
const BG = '#f4f7f5';
const CARD = '#ffffff';
const LINE = '#e6ebe8';
const DANGER = '#dc2626';

interface Row {
  icon: IoniconName;
  label: string;
  tint: string;
  onPress?: () => void;
}

function RowItem({ icon, label, tint, onPress }: Row) {
  return (
    <Pressable style={styles.row} onPress={onPress} disabled={!onPress}>
      <View style={[styles.rowIcon, { backgroundColor: tint }]}>
        <Ionicons name={icon} size={19} color={ACCENT} />
      </View>
      <Text style={styles.rowLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color="#c3cdc6" />
    </Pressable>
  );
}

function SectionLabel({ children }: { children: string }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

export default function SettingsScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const initial = (user?.name?.trim() || 'D').charAt(0).toUpperCase();
  const role = user?.role ?? 'MANAGER';

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Profile card */}
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <View style={styles.profileInfo}>
          <Text style={styles.profileName}>{user?.name ?? 'Driver'}</Text>
          <Text style={styles.profileSub}>{user?.email ?? ''}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>{role}</Text>
          </View>
        </View>
      </View>

      {/* Account */}
      <SectionLabel>Account</SectionLabel>
      <View style={styles.group}>
        <RowItem icon="person-outline" label="Profile" tint="#eaf6ef" onPress={() => router.push('/edit-profile')} />
        <RowItem icon="notifications-outline" label="Notifications" tint="#eef2ff" onPress={() => router.push('/notifications')} />
        <RowItem icon="lock-closed-outline" label="Security" tint="#fdecec" onPress={() => router.push('/security')} />
      </View>

      {/* Preferences */}
      <SectionLabel>Preferences</SectionLabel>
      <View style={styles.group}>
        <RowItem icon="sunny-outline" label="Appearance" tint="#fff4e0" onPress={() => router.push('/appearance')} />
        <RowItem icon="language-outline" label="Language" tint="#e6f6e9" onPress={() => router.push('/language')} />
        <RowItem icon="notifications-circle-outline" label="Notification Settings" tint="#eef2ff" onPress={() => router.push('/notification-prefs')} />
      </View>

      {/* Support */}
      <SectionLabel>Support</SectionLabel>
      <View style={styles.group}>
        <RowItem icon="help-circle-outline" label="Help Centre" tint="#e6f6e9" onPress={() => Alert.alert('Help Centre', 'Email support@tealink.co.ke for assistance.')} />
        <RowItem icon="shield-checkmark-outline" label="Terms & Privacy" tint="#eef2ff" onPress={() => Alert.alert('Terms & Privacy', 'Terms and privacy policy coming soon.')} />
        <RowItem icon="information-circle-outline" label="About TeaLink" tint="#eaf6ef" onPress={() => router.push('/about')} />
      </View>

      {/* Sign out */}
      <Pressable style={styles.logoutBtn} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={18} color={DANGER} />
        <Text style={styles.logoutText}>Sign Out</Text>
      </Pressable>

      <Text style={styles.version}>TeaLink Driver · v1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  content: { padding: 20, paddingBottom: 40 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: LINE,
    marginBottom: 8,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontSize: 24, fontWeight: '700' },
  profileInfo: { marginLeft: 16, flex: 1 },
  profileName: { fontSize: 18, fontWeight: '700', color: INK },
  profileSub: { fontSize: 13, color: MUTED, marginTop: 2 },
  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#eaf6ef',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginTop: 8,
  },
  roleText: { fontSize: 11, fontWeight: '700', color: ACCENT, letterSpacing: 0.4 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: MUTED,
    marginTop: 22,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  group: {
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: LINE,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f4f1',
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowLabel: { flex: 1, fontSize: 15, color: INK, fontWeight: '500' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingVertical: 15,
    marginTop: 26,
    borderWidth: 1,
    borderColor: '#fee2e2',
  },
  logoutText: { color: DANGER, fontSize: 15, fontWeight: '600' },
  version: { textAlign: 'center', fontSize: 12, color: MUTED, marginTop: 18 },
});
