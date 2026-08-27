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
import type { TransportPickup, PickupStatus } from '../../../src/types';

const STATUS_COLORS: Record<PickupStatus, string> = {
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

export default function PickupsScreen() {
  const router = useRouter();
  const [pickups, setPickups] = useState<TransportPickup[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const data = await transportService.driverPickups();
    setPickups(data);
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

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString([], {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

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
      data={pickups}
      keyExtractor={(item) => item.id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      ListHeaderComponent={
        <Text style={styles.header}>Assigned Pickups</Text>
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No assigned pickups</Text>
          <Text style={styles.emptyText}>
            When you're assigned a pickup, it will show up here.
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <Pressable
          style={styles.card}
          onPress={() => router.push(`/pickups/${item.id}`)}
        >
          <View style={styles.cardHeader}>
            <Text style={styles.farmName}>{item.farm.name}</Text>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: STATUS_COLORS[item.status] },
              ]}
            >
              <Text style={styles.statusText}>{item.status.replace(/_/g, ' ')}</Text>
            </View>
          </View>
          <Text style={styles.location}>{item.farm.location ?? 'Location not set'}</Text>
          <View style={styles.row}>
            <Text style={styles.meta}>To: {item.destination}</Text>
            <Text style={styles.meta}>{item.expectedKg.toLocaleString()} kg</Text>
          </View>
          <Text style={styles.meta}>Pickup: {formatDate(item.pickupDate)}</Text>
          {item.vehicle ? (
            <Text style={styles.meta}>Lorry: {item.vehicle.registration}</Text>
          ) : null}
        </Pressable>
      )}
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
  farmName: { fontSize: 17, fontWeight: '700', color: '#111827', flex: 1, marginRight: 8 },
  statusBadge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { color: '#fff', fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  location: { fontSize: 14, color: '#6b7280', marginTop: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  meta: { fontSize: 13, color: '#374151', marginTop: 2 },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#111827' },
  emptyText: { fontSize: 14, color: '#6b7280', textAlign: 'center', marginTop: 8 },
});
