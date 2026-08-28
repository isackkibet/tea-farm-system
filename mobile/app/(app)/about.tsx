import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const ACCENT = '#15803d';
const INK = '#0b1f13';
const MUTED = '#7a8890';
const BG = '#f4f7f5';
const CARD = '#ffffff';
const LINE = '#e6ebe8';

export default function AboutScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.logoWrap}>
        <View style={styles.logo}>
          <Ionicons name="leaf" size={40} color="#fff" />
        </View>
        <Text style={styles.appName}>TeaLink</Text>
        <Text style={styles.tagline}>Tea farming, connected.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>About</Text>
        <Text style={styles.paragraph}>
          TeaLink is a tea-farm management and marketplace platform connecting farmers, tea
          buyers, pluckers, and transport drivers. This is the driver companion app used to
          manage assigned pickups, track delivery progress, and report loads in real time.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Version</Text>
        <Text style={styles.value}>TeaLink Driver · v1.0.0</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Support</Text>
        <Text style={styles.value}>support@tealink.co.ke</Text>
        <Text style={styles.muted}>Available Mon–Sat, 8am–6pm EAT</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  content: { padding: 20, paddingBottom: 40 },
  logoWrap: { alignItems: 'center', marginVertical: 28 },
  logo: {
    width: 76,
    height: 76,
    borderRadius: 20,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appName: { fontSize: 22, fontWeight: '800', color: INK, marginTop: 14 },
  tagline: { fontSize: 14, color: MUTED, marginTop: 4 },
  card: {
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: LINE,
    padding: 18,
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: MUTED,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  paragraph: { fontSize: 14, color: INK, lineHeight: 21 },
  value: { fontSize: 15, color: INK, fontWeight: '500' },
  muted: { fontSize: 13, color: MUTED, marginTop: 4 },
});
