import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { transportService } from '../../../src/api/transport';
import type { TransportRoute, RouteStatus } from '../../../src/types';

const STATUS_COLORS: Record<RouteStatus, string> = {
  PENDING: '#6b7280',
  ASSIGNED: '#d97706',
  ACCEPTED: '#d97706',
  IN_PROGRESS: '#2563eb',
  COMPLETED: '#16a34a',
  CANCELLED: '#dc2626',
};

export default function RoutesScreen() {
  const router = useRouter();
  const [routes, setRoutes] = useState<TransportRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const data = await transportService.driverRoutes();
    setRoutes(data);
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

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#15803d" />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={routes}
      keyExtractor={(item) => item.id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      ListHeaderComponent={<Text style={styles.header}>My Routes</Text>}
      ListEmptyComponent={
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No assigned routes</Text>
          <Text style={styles.emptyText}>
            Routes group several farmer pickups so you can walk them in order.
          </Text>
        </View>
      }
      renderItem={({ item }) => {
        const pct = item.capacityKg ? Math.min(100, Math.round((item.loadedKg / item.capacityKg) * 100)) : 0;
        return (
          <Pressable
            style={styles.card}
            onPress={() => router.push(`/routes/${item.id}`)}
          >
            <View style={styles.cardHeader}>
              <Text style={styles.routeName}>{item.name}</Text>
              <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.status] }]}>
                <Text style={styles.statusText}>{item.status.replace(/_/g, ' ')}</Text>
              </View>
            </View>
            <Text style={styles.location}>To: {item.destination}</Text>
            <Text style={styles.meta}>
              {item.stopsCount} stops · {item.doneStops} done · {new Date(item.routeDate).toLocaleDateString()}
            </Text>

            <View style={styles.capacityBlock}>
              <View style={styles.capacityRow}>
                <Text style={styles.capacityLabel}>
                  {item.loadedKg.toLocaleString()} / {item.capacityKg?.toLocaleString() ?? '—'} kg
                </Text>
                <Text style={[styles.capacityPct, item.full && styles.fullText]}>
                  {item.full ? 'Lorry Full' : `${item.remainingKg?.toLocaleString() ?? '—'} kg left`}
                </Text>
              </View>
              <View style={styles.bar}>
                <View
                  style={[styles.barFill, { width: `${pct}%`, backgroundColor: item.full ? '#dc2626' : '#15803d' }]}
                />
              </View>
            </View>

            {item.vehicle ? (
              <Text style={styles.meta}>Lorry: {item.vehicle.registration}</Text>
            ) : null}
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  content: { padding: 16, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f3f4f6' },
  header: { fontSize: 22, fontWeight: '700', color: '#111827', marginBottom: 16 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  routeName: { fontSize: 17, fontWeight: '700', color: '#111827', flex: 1, marginRight: 8 },
  statusBadge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { color: '#fff', fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  location: { fontSize: 14, color: '#6b7280', marginTop: 4 },
  meta: { fontSize: 13, color: '#374151', marginTop: 4 },
  capacityBlock: { marginTop: 12 },
  capacityRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  capacityLabel: { fontSize: 13, fontWeight: '600', color: '#111827' },
  capacityPct: { fontSize: 12, color: '#15803d', fontWeight: '600' },
  fullText: { color: '#dc2626' },
  bar: { height: 8, borderRadius: 4, backgroundColor: '#e5e7eb', overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#111827' },
  emptyText: { fontSize: 14, color: '#6b7280', textAlign: 'center', marginTop: 8 },
});
