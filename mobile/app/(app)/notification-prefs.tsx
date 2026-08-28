import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import {
  notificationsService,
  NotificationPreferences,
} from '../../src/api/notifications';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

const ACCENT = '#15803d';
const INK = '#0b1f13';
const MUTED = '#7a8890';
const BG = '#f4f7f5';
const CARD = '#ffffff';
const LINE = '#e6ebe8';

interface ToggleDef {
  key: keyof Pick<NotificationPreferences, 'inAppEnabled' | 'emailEnabled' | 'smsEnabled' | 'pushEnabled'>;
  label: string;
  desc: string;
  icon: IoniconName;
}

const TOGGLES: ToggleDef[] = [
  { key: 'inAppEnabled', label: 'In-app', desc: 'Show notifications inside the app', icon: 'chatbubbles-outline' },
  { key: 'emailEnabled', label: 'Email', desc: 'Send notifications by email', icon: 'mail-outline' },
  { key: 'smsEnabled', label: 'SMS', desc: 'Send notifications by SMS', icon: 'chatbox-ellipses-outline' },
  { key: 'pushEnabled', label: 'Push', desc: 'Send push notifications', icon: 'notifications-outline' },
];

function fmtHour(h: number | null): string {
  if (h === null) return 'Off';
  const period = h < 12 ? 'AM' : 'PM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:00 ${period}`;
}

export default function NotificationPrefsScreen() {
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = await notificationsService.getPreferences();
      setPrefs(p);
    } catch {
      Alert.alert('Error', 'Could not load notification preferences.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const update = async (patch: Partial<NotificationPreferences>) => {
    if (!prefs) return;
    const next = { ...prefs, ...patch };
    setPrefs(next);
    setSaving(true);
    try {
      const saved = await notificationsService.updatePreferences(patch);
      setPrefs(saved);
    } catch {
      setPrefs(prefs);
      Alert.alert('Error', 'Could not save preferences.');
    } finally {
      setSaving(false);
    }
  };

  const cycleQuietHour = (start: boolean) => {
    if (!prefs) return;
    const field = start ? 'quietStartHour' : 'quietEndHour';
    const current = prefs[field];
    const nextHr = current === null ? 22 : current >= 23 ? null : current + 1;
    update({ [field]: nextHr } as Partial<NotificationPreferences>);
  };

  const toggleQuiet = () => {
    if (!prefs) return;
    if (prefs.quietStartHour !== null || prefs.quietEndHour !== null) {
      update({ quietStartHour: null, quietEndHour: null });
    } else {
      update({ quietStartHour: 22, quietEndHour: 6 });
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={ACCENT} />
      </View>
    );
  }

  if (!prefs) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Could not load preferences.</Text>
      </View>
    );
  }

  const quietOn = prefs.quietStartHour !== null || prefs.quietEndHour !== null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.sectionLabel}>Channels</Text>
      <View style={styles.group}>
        {TOGGLES.map((t) => (
          <View key={t.key} style={styles.row}>
            <View style={styles.rowIcon}>
              <Ionicons name={t.icon} size={19} color={ACCENT} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowLabel}>{t.label}</Text>
              <Text style={styles.rowDesc}>{t.desc}</Text>
            </View>
            <Switch
              value={prefs[t.key]}
              onValueChange={(v) => update({ [t.key]: v } as Partial<NotificationPreferences>)}
              trackColor={{ true: '#bfdecb' }}
              thumbColor={prefs[t.key] ? ACCENT : '#f4f4f4'}
              disabled={saving}
            />
          </View>
        ))}
      </View>

      <Text style={styles.sectionLabel}>Quiet Hours</Text>
      <View style={styles.group}>
        <View style={styles.row}>
          <View style={styles.rowIcon}>
            <Ionicons name="moon-outline" size={19} color={ACCENT} />
          </View>
          <View style={styles.rowBody}>
            <Text style={styles.rowLabel}>Do Not Disturb</Text>
            <Text style={styles.rowDesc}>Pause notifications during set hours</Text>
          </View>
          <Switch
            value={quietOn}
            onValueChange={toggleQuiet}
            trackColor={{ true: '#bfdecb' }}
            thumbColor={quietOn ? ACCENT : '#f4f4f4'}
            disabled={saving}
          />
        </View>

        {quietOn ? (
          <>
            <View style={styles.quietRow}>
              <Text style={styles.quietLabel}>Starts</Text>
              <Pressable style={styles.quietPicker} onPress={() => cycleQuietHour(true)} disabled={saving}>
                <Text style={styles.quietValue}>{fmtHour(prefs.quietStartHour)}</Text>
                <Ionicons name="chevron-up" size={16} color={ACCENT} />
              </Pressable>
            </View>
            <View style={styles.quietRow}>
              <Text style={styles.quietLabel}>Ends</Text>
              <Pressable style={styles.quietPicker} onPress={() => cycleQuietHour(false)} disabled={saving}>
                <Text style={styles.quietValue}>{fmtHour(prefs.quietEndHour)}</Text>
                <Ionicons name="chevron-down" size={16} color={ACCENT} />
              </Pressable>
            </View>
          </>
        ) : null}
      </View>

      {saving ? (
        <View style={styles.savingRow}>
          <ActivityIndicator color={ACCENT} />
          <Text style={styles.savingText}>Saving…</Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  content: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: BG },
  errorText: { color: MUTED, fontSize: 15 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: MUTED,
    marginTop: 8,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  group: { backgroundColor: CARD, borderRadius: 16, borderWidth: 1, borderColor: LINE, overflow: 'hidden', marginBottom: 18 },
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
    backgroundColor: '#eaf6ef',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowBody: { flex: 1 },
  rowLabel: { fontSize: 15, color: INK, fontWeight: '500' },
  rowDesc: { fontSize: 12, color: MUTED, marginTop: 2 },
  quietRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, paddingHorizontal: 14 },
  quietLabel: { fontSize: 14, color: MUTED },
  quietPicker: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: LINE, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  quietValue: { fontSize: 14, fontWeight: '600', color: INK },
  savingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center', marginTop: 4 },
  savingText: { color: MUTED, fontSize: 13 },
});
