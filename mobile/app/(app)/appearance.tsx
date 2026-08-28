import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { getTheme, setTheme, AppTheme } from '../../src/utils/app-preferences';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

const ACCENT = '#15803d';
const INK = '#0b1f13';
const MUTED = '#7a8890';
const BG = '#f4f7f5';
const CARD = '#ffffff';
const LINE = '#e6ebe8';

const OPTIONS: { value: AppTheme; label: string; icon: IoniconName }[] = [
  { value: 'light', label: 'Light', icon: 'sunny-outline' },
  { value: 'dark', label: 'Dark', icon: 'moon-outline' },
  { value: 'system', label: 'System default', icon: 'phone-portrait-outline' },
];

const OPTION_DESC: Record<AppTheme, string> = {
  light: 'Always use the light theme',
  dark: 'Always use the dark theme',
  system: 'Follow your device setting',
};

export default function AppearanceScreen() {
  const [selected, setSelected] = useState<AppTheme>('light');
  const [saving, setSaving] = useState(true);

  useEffect(() => {
    getTheme().then((t) => {
      setSelected(t);
      setSaving(false);
    });
  }, []);

  const choose = async (t: AppTheme) => {
    setSelected(t);
    setSaving(true);
    await setTheme(t);
    setSaving(false);
  };

  return (
    <View style={styles.container}>
      {OPTIONS.map((o) => {
        const on = selected === o.value;
        return (
          <Pressable key={o.value} style={[styles.row, on && styles.rowOn]} onPress={() => choose(o.value)}>
            <View style={[styles.icon, on && styles.iconOn]}>
              <Ionicons name={o.icon} size={20} color={on ? '#fff' : ACCENT} />
            </View>
            <View style={styles.body}>
              <Text style={styles.label}>{o.label}</Text>
              <Text style={styles.desc}>{OPTION_DESC[o.value]}</Text>
            </View>
            {on ? <Ionicons name="checkmark-circle" size={22} color={ACCENT} /> : null}
          </Pressable>
        );
      })}
      {saving ? (
        <View style={styles.savingRow}>
          <ActivityIndicator color={ACCENT} />
          <Text style={styles.savingText}>Applying…</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG, padding: 20 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: LINE,
    padding: 16,
    marginBottom: 12,
  },
  rowOn: { borderColor: '#bfdecb', backgroundColor: '#f7fbf8' },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#eaf6ef',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  iconOn: { backgroundColor: ACCENT },
  body: { flex: 1 },
  label: { fontSize: 16, fontWeight: '600', color: INK },
  desc: { fontSize: 13, color: MUTED, marginTop: 2 },
  savingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, justifyContent: 'center' },
  savingText: { color: MUTED, fontSize: 13 },
});
