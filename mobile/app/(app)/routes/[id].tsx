import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { transportService } from '../../../src/api/transport';
import type { TransportRoute, RouteStatus, PickupStatus } from '../../../src/types';

const STATUS_COLORS: Record<RouteStatus, string> = {
  PENDING: '#6b7280',
  ASSIGNED: '#d97706',
  ACCEPTED: '#d97706',
  IN_PROGRESS: '#2563eb',
  COMPLETED: '#16a34a',
  CANCELLED: '#dc2626',
};

const STOP_COLORS: Record<PickupStatus, string> = {
  ASSIGNED: '#d97706',
  ACCEPTED: '#d97706',
  ON_THE_WAY: '#2563eb',
  ARRIVED: '#7c3aed',
  LOADING: '#0d9488',
  LOADED: '#0891b2',
  IN_TRANSIT: '#2563eb',
  DELIVERED: '#16a34a',
  CANCELLED: '#dc2626',
};

function Row({ label, value }: { label: string; value?: string | number | null }) {
  if (value === undefined || value === null || value === '') return null;
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export default function RouteDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [route, setRoute] = useState<TransportRoute | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [accepting, setAccepting] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await transportService.driverRoutes();
      const found = data.find((r) => r.id === String(id));
      if (!found) throw new Error('not found');
      setRoute(found);
    } catch {
      setError('Failed to load route. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAccept = () => {
    if (!route) return;
    Alert.alert(
      'Accept Route',
      `Start "${route.name}" with ${route.stopsCount} stops? You can now record actual weight at each farm.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Accept & Start',
          onPress: async () => {
            setAccepting(true);
            try {
              const updated = await transportService.driverAcceptRoute(route.id);
              setRoute(updated);
            } catch {
              Alert.alert('Error', 'Failed to accept route. Try again.');
            } finally {
              setAccepting(false);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#15803d" />
      </View>
    );
  }

  if (error || !route) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={48} color="#dc2626" />
        <Text style={styles.errorText}>{error ?? 'Route not found'}</Text>
        <Pressable style={styles.retryButton} onPress={load}>
          <Text style={styles.retryButtonText}>Try Again</Text>
        </Pressable>
      </View>
    );
  }

  const pct = route.capacityKg ? Math.min(100, Math.round((route.loadedKg / route.capacityKg) * 100)) : 0;
  const canAccept = route.status === 'ASSIGNED' || route.status === 'PENDING';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor="#15803d" />}
    >
      <View style={[styles.statusBanner, { backgroundColor: STATUS_COLORS[route.status] }]}>
        <Text style={styles.statusText}>{route.status.replace(/_/g, ' ')}</Text>
      </View>

      {canAccept && (
        <Pressable
          style={[styles.acceptButton, accepting && styles.disabled]}
          onPress={handleAccept}
          disabled={accepting}
        >
          <Ionicons name="checkmark-circle" size={20} color="#fff" />
          <Text style={styles.acceptButtonText}>
            {accepting ? 'Accepting…' : 'Accept & Start Route'}
          </Text>
        </Pressable>
      )}

      {route.full && route.status !== 'COMPLETED' && (
        <View style={styles.fullBanner}>
          <Ionicons name="warning" size={18} color="#fff" />
          <Text style={styles.fullBannerText}>
            Lorry full ({route.loadedKg.toLocaleString()} kg). Report to the manager to reassign remaining stops.
          </Text>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Route</Text>
        <Row label="Destination" value={route.destination} />
        <Row label="Date" value={new Date(route.routeDate).toLocaleDateString()} />
        <Row label="Stops" value={`${route.stopsCount} (${route.doneStops} done)`} />
        <Row label="Expected total" value={`${route.expectedKg.toLocaleString()} kg`} />
        {route.vehicle ? <Row label="Lorry" value={route.vehicle.registration} /> : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Load Progress</Text>
        <View style={styles.capacityRow}>
          <Text style={styles.capacityLabel}>
            {route.loadedKg.toLocaleString()} / {route.capacityKg?.toLocaleString() ?? '—'} kg
          </Text>
          <Text style={[styles.capacityRemain, route.full && styles.fullText]}>
            {route.full ? 'Full' : `${route.remainingKg?.toLocaleString() ?? '—'} kg left`}
          </Text>
        </View>
        <View style={styles.bar}>
          <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: route.full ? '#dc2626' : '#15803d' }]} />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Stops</Text>
        {route.pickups && route.pickups.length > 0 ? (
          route.pickups.map((p, i) => (
            <Pressable
              key={p.id}
              style={styles.stopCard}
              onPress={() => router.push(`/pickups/${p.id}`)}
            >
              <View style={styles.stopTop}>
                <Text style={styles.stopIndex}>{i + 1}</Text>
                <Text style={styles.stopName}>{p.farm.name}</Text>
                <View style={[styles.stopBadge, { backgroundColor: STOP_COLORS[p.status] }]}>
                  <Text style={styles.stopBadgeText}>{p.status.replace(/_/g, ' ')}</Text>
                </View>
              </View>
              <Text style={styles.stopMeta}>{p.farm.location ?? 'Location not set'}</Text>
              <View style={styles.stopBottom}>
                <Text style={styles.stopMeta}>To: {p.destination}</Text>
                <Text style={styles.stopMeta}>
                  {p.loadingRecord?.actualKg != null
                    ? `${p.loadingRecord.actualKg.toLocaleString()} kg loaded`
                    : `${p.expectedKg.toLocaleString()} kg expected`}
                </Text>
              </View>
            </Pressable>
          ))
        ) : (
          <Text style={styles.muted}>No stops in this route.</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  content: { padding: 16, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f3f4f6' },
  statusBanner: { borderRadius: 12, paddingVertical: 18, alignItems: 'center', marginBottom: 16 },
  statusText: { color: '#fff', fontSize: 20, fontWeight: '700', textTransform: 'uppercase' },
  acceptButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#15803d',
    borderRadius: 10,
    paddingVertical: 14,
    marginBottom: 12,
  },
  acceptButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  disabled: { opacity: 0.6 },
  fullBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#dc2626',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
  },
  fullBannerText: { color: '#fff', fontSize: 13, fontWeight: '600', flex: 1 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12 },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#15803d', marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  rowLabel: { fontSize: 14, color: '#6b7280' },
  rowValue: { fontSize: 14, color: '#111827', fontWeight: '500', flexShrink: 1, textAlign: 'right', marginLeft: 12 },
  muted: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  capacityRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  capacityLabel: { fontSize: 15, fontWeight: '700', color: '#111827' },
  capacityRemain: { fontSize: 13, fontWeight: '600', color: '#15803d' },
  fullText: { color: '#dc2626' },
  bar: { height: 10, borderRadius: 5, backgroundColor: '#e5e7eb', overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 5 },
  stopCard: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    backgroundColor: '#fafafa',
  },
  stopTop: { flexDirection: 'row', alignItems: 'center' },
  stopIndex: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#15803d',
    color: '#fff',
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '700',
    fontSize: 12,
    marginRight: 8,
  },
  stopName: { fontSize: 15, fontWeight: '700', color: '#111827', flex: 1, marginRight: 8 },
  stopBadge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  stopBadgeText: { color: '#fff', fontSize: 10, fontWeight: '600', textTransform: 'capitalize' },
  stopMeta: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  stopBottom: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  errorContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  errorText: { fontSize: 16, color: '#dc2626', textAlign: 'center', marginTop: 12, marginBottom: 16 },
  retryButton: { backgroundColor: '#15803d', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  retryButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
