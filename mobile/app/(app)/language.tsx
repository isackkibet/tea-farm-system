import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getLanguage, setLanguage, AppLanguage } from '../../src/utils/app-preferences';

const ACCENT = '#15803d';
const INK = '#0b1f13';
const MUTED = '#7a8890';
const BG = '#f4f7f5';
const CARD = '#ffffff';
const LINE = '#e6ebe8';

const OPTIONS: { value: AppLanguage; label: string; native: string }[] = [
  { value: 'en', label: 'English', native: 'English' },
  { value: 'sw', label: 'Swahili', native: 'Kiswahili' },
];

export default function LanguageScreen() {
  const [selected, setSelected] = useState<AppLanguage>('en');
  const [saving, setSaving] = useState(true);

  useEffect(() => {
    getLanguage().then((l) => {
      setSelected(l);
      setSaving(false);
    });
  }, []);

  const choose = async (l: AppLanguage) => {
    setSelected(l);
    setSaving(true);
    await setLanguage(l);
    setSaving(false);
  };

  return (
    <View style={styles.container}>
      {OPTIONS.map((o) => {
        const on = selected === o.value;
        return (
          <Pressable key={o.value} style={[styles.row, on && styles.rowOn]} onPress={() => choose(o.value)}>
            <View style={[styles.flag, on && styles.flagOn]}>
              <Ionicons name="language-outline" size={20} color={on ? '#fff' : ACCENT} />
            </View>
            <View style={styles.body}>
              <Text style={styles.label}>{o.label}</Text>
              <Text style={styles.desc}>{o.native}</Text>
            </View>
            {on ? <Ionicons name="checkmark-circle" size={22} color={ACCENT} /> : null}
          </Pressable>
        );
      })}
      {saving ? (
        <View style={styles.savingRow}>
          <ActivityIndicator color={ACCENT} />
          <Text style={styles.savingText}>Setting language…</Text>
        </View>
      ) : null}
      <Text style={styles.note}>Swahili translation is coming soon.</Text>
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
  flag: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#eaf6ef',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  flagOn: { backgroundColor: ACCENT },
  body: { flex: 1 },
  label: { fontSize: 16, fontWeight: '600', color: INK },
  desc: { fontSize: 13, color: MUTED, marginTop: 2 },
  savingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, justifyContent: 'center' },
  savingText: { color: MUTED, fontSize: 13 },
  note: { textAlign: 'center', color: MUTED, fontSize: 13, marginTop: 18 },
});
