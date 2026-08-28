import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../../src/context/auth-context';
import { transportService } from '../../../src/api/transport';
import type { TransportPickup } from '../../../src/types';

const ACCENT = '#15803d';
const INK = '#0b1f13';
const MUTED = '#7a8890';
const CARD = '#ffffff';
const BG = '#f4f7f5';
const LINE = '#e6ebe8';

type Tab = 'Active' | 'Completed';

const activeStatuses = new Set([
  'ASSIGNED',
  'ACCEPTED',
  'ON_THE_WAY',
  'ARRIVED',
  'LOADING',
  'LOADED',
  'IN_TRANSIT',
]);

export default function HomeScreen() {
  const { user } = useAuth();
  const router = useRouter();

  const [pickups, setPickups] = useState<TransportPickup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<Tab>('Active');
  const [query, setQuery] = useState('');

  const firstName = user?.name?.split(' ')[0] ?? 'Driver';

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await transportService.driverPickups();
      setPickups(data);
    } catch (err) {
      setError('Failed to load pickups. Check your connection and try again.');
    }
  }, []);

  useEffect(() => {
    (async () => {
      await load();
      setLoading(false);
    })();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const active = useMemo(() => pickups.filter((p) => activeStatuses.has(p.status)), [pickups]);
  const delivered = useMemo(
    () => pickups.filter((p) => p.status === 'DELIVERED'),
    [pickups],
  );
  const todayKg = useMemo(
    () => active.reduce((s, p) => s + Number(p.expectedKg || 0), 0),
    [active],
  );

  const visible = useMemo(() => {
    const base = tab === 'Active' ? active : delivered;
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (p) =>
        p.farm.name.toLowerCase().includes(q) ||
        p.destination.toLowerCase().includes(q) ||
        (p.farm.location ?? '').toLowerCase().includes(q),
    );
  }, [tab, active, delivered, query]);

  const stats = [
    { label: 'Pickups', value: String(pickups.length), icon: 'cube-outline', tint: '#eaf6ef' },
    { label: "Kg today", value: `${todayKg}`, icon: 'leaf-outline', tint: '#e3f4ec' },
    { label: 'Active', value: String(active.length), icon: 'sync-outline', tint: '#eef2ff' },
    { label: 'Delivered', value: String(delivered.length), icon: 'checkmark-circle-outline', tint: '#e6f6e9' },
    { label: 'Vehicles', value: String(new Set(pickups.map((p) => p.vehicle?.id).filter(Boolean)).size), icon: 'car-sport-outline', tint: '#fff4e0' },
    { label: 'Routed', value: `${Math.round((active.length / (pickups.length || 1)) * 100)}%`, icon: 'navigate-outline', tint: '#fdecec' },
  ];

  const shortDate = () =>
    new Date().toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={ACCENT} />
      }
    >
      {/* Top app bar: avatar | brand | notification */}
      <View style={styles.topBar}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{firstName.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.brandBlock}>
          <Text style={styles.brandName}>TeaLink Driver</Text>
          <Text style={styles.brandSub}>{shortDate()}</Text>
        </View>
        <Pressable style={styles.iconBtn} hitSlop={10} onPress={() => router.push('/notifications')}>
          <Ionicons name="notifications-outline" size={22} color={MUTED} />
        </Pressable>
      </View>

      <Text style={styles.greeting}>Hello, {firstName}</Text>
      <Text style={styles.greetingSub}>Here is your day at a glance.</Text>

      {/* Search bar */}
      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color={MUTED} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search farms or destination"
          placeholderTextColor="#aab4bb"
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
        />
        {query ? (
          <Pressable onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={18} color={MUTED} />
          </Pressable>
        ) : null}
      </View>

      {/* Filter pills */}
      <View style={styles.pillRow}>
        {(['Active', 'Completed'] as Tab[]).map((t) => {
          const on = tab === t;
          return (
            <Pressable
              key={t}
              style={[styles.pill, on && styles.pillOn]}
              onPress={() => setTab(t)}
            >
              <Text style={[styles.pillText, on && styles.pillTextOn]}>{t}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Section label */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>STATS OVERVIEW</Text>
        <View style={styles.badge}><Text style={styles.badgeText}>TODAY</Text></View>
      </View>

      {/* Stat grid */}
      <View style={styles.grid}>
        {stats.map((s) => (
          <View key={s.label} style={styles.card}>
            <View style={[styles.cardIcon, { backgroundColor: s.tint }]}>
              <Ionicons name={s.icon as any} size={20} color={ACCENT} />
            </View>
            <Text style={styles.cardValue}>{s.value}</Text>
            <Text style={styles.cardLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* Section label for list */}
      <View style={[styles.sectionRow, styles.sectionSpaced]}>
        <Text style={styles.sectionTitle}>{tab === 'Active' ? 'ONGOING' : 'DELIVERED'}</Text>
        <Pressable onPress={() => router.navigate('/pickups')} hitSlop={10}>
          <View style={styles.seeAll}>
            <Text style={styles.seeAllText}>See all</Text>
            <Ionicons name="chevron-forward" size={14} color={ACCENT} />
          </View>
        </Pressable>
      </View>

      {/* Error state */}
      {error && !loading && (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={48} color="#dc2626" />
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.retryButton} onPress={load}>
            <Text style={styles.retryButtonText}>Try Again</Text>
          </Pressable>
        </View>
      )}

      {/* List / empty state */}
      {loading ? (
        <ActivityIndicator style={styles.listLoading} size="large" color={ACCENT} />
      ) : error ? null : visible.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Ionicons name="calendar-outline" size={40} color="#9db2a5" />
          </View>
          <Text style={styles.emptyTitle}>No {tab.toLowerCase()} pickups</Text>
          <Text style={styles.emptySub}>
            {tab === 'Active'
              ? 'Pull to refresh or check your assigned route.'
              : 'Completed pickups will appear here.'}
          </Text>
        </View>
      ) : (
        visible.slice(0, 4).map((p) => (
          <Pressable
            key={p.id}
            style={styles.pickupRow}
            onPress={() => router.push(`/pickups/${p.id}`)}
          >
            <View style={styles.pickupColor} />
            <View style={styles.pickupBody}>
              <Text style={styles.pickupFarm}>{p.farm.name}</Text>
              <Text style={styles.pickupDest}>{p.destination}</Text>
              <Text style={styles.pickupMeta}>
                {new Date(p.pickupDate).toLocaleDateString([], {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}{' '}
                · {p.expectedKg} kg
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#c3cdc6" />
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  content: { padding: 20, paddingBottom: 40 },
  topBar: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  brandBlock: { flex: 1, alignItems: 'center' },
  brandName: { fontSize: 16, fontWeight: '800', color: INK, letterSpacing: 0.2 },
  brandSub: { fontSize: 12, color: MUTED, marginTop: 2 },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: CARD,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: LINE,
  },
  greeting: { fontSize: 24, fontWeight: '800', color: INK, marginTop: 20 },
  greetingSub: { fontSize: 14, color: MUTED, marginTop: 4 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    marginTop: 18,
    borderWidth: 1,
    borderColor: LINE,
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 15, color: INK },
  pillRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  pill: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#eaf0ec',
  },
  pillOn: { backgroundColor: ACCENT },
  pillText: { fontSize: 14, fontWeight: '600', color: MUTED },
  pillTextOn: { color: '#fff' },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: MUTED,
  },
  badge: {
    backgroundColor: '#e8f3ec',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: ACCENT, letterSpacing: 0.4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  card: {
    width: '31.5%',
    backgroundColor: CARD,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: LINE,
  },
  cardIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardValue: { fontSize: 20, fontWeight: '800', color: INK, marginTop: 10 },
  cardLabel: { fontSize: 12, color: MUTED, marginTop: 2 },
  sectionSpaced: { marginTop: 8 },
  seeAll: { flexDirection: 'row', alignItems: 'center' },
  seeAllText: { fontSize: 13, fontWeight: '600', color: ACCENT, marginRight: 2 },
  pickupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: LINE,
  },
  pickupColor: {
    width: 5,
    height: 44,
    borderRadius: 3,
    backgroundColor: ACCENT,
    marginRight: 12,
  },
  pickupBody: { flex: 1 },
  pickupFarm: { fontSize: 15, fontWeight: '700', color: INK },
  pickupDest: { fontSize: 13, color: MUTED, marginTop: 1 },
  pickupMeta: { fontSize: 12, color: '#9aa7a0', marginTop: 5 },
  listLoading: { marginVertical: 40 },
  empty: { alignItems: 'center', paddingVertical: 30 },
  emptyIcon: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: '#eef3f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: INK },
  emptySub: { fontSize: 13, color: MUTED, marginTop: 4, textAlign: 'center' },
  errorContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  errorText: {
    fontSize: 16,
    color: '#dc2626',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: ACCENT,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
