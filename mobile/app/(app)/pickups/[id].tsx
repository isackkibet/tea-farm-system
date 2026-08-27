import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { transportService } from '../../../src/api/transport';
import type { TransportPickupDetail, PickupStatus } from '../../../src/types';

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

function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function Row({ label, value }: { label: string; value?: string | number | null }) {
  if (value === undefined || value === null || value === '') return null;
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export default function PickupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [pickup, setPickup] = useState<TransportPickupDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      if (!id) return;
      const data = await transportService.driverPickupDetail(String(id));
      setPickup(data);
      setLoading(false);
    })();
  }, [id]);

  if (loading || !pickup) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#15803d" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={[styles.statusBanner, { backgroundColor: STATUS_COLORS[pickup.status] }]}>
        <Text style={styles.statusText}>{pickup.status.replace(/_/g, ' ')}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Farm</Text>
        <Text style={styles.farmName}>{pickup.farm.name}</Text>
        <Text style={styles.muted}>{pickup.farm.location ?? 'Location not set'}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Pickup Details</Text>
        <Row label="Destination" value={pickup.destination} />
        <Row label="Expected weight" value={`${pickup.expectedKg.toLocaleString()} kg`} />
        <Row label="Pickup time" value={formatDateTime(pickup.pickupDate)} />
        <Row label="Notes" value={pickup.notes} />
      </View>

      {pickup.vehicle ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Lorry</Text>
          <Row label="Registration" value={pickup.vehicle.registration} />
          <Row label="Type" value={pickup.vehicle.vehicleType} />
          <Row label="Capacity" value={`${pickup.vehicle.capacityKg.toLocaleString()} kg`} />
        </View>
      ) : null}

      {pickup.loadingRecord ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Loading</Text>
          <Row
            label="Actual weight"
            value={
              pickup.loadingRecord.actualKg != null
                ? `${pickup.loadingRecord.actualKg.toLocaleString()} kg`
                : undefined
            }
          />
          <Row label="Arrived" value={formatDateTime(pickup.loadingRecord.arrivalTime)} />
          <Row label="Departed" value={formatDateTime(pickup.loadingRecord.departureTime)} />
          <Row label="Delivered" value={formatDateTime(pickup.loadingRecord.deliveredAt)} />
          <Row label="Notes" value={pickup.loadingRecord.notes} />
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Status Timeline</Text>
        {pickup.statusLogs && pickup.statusLogs.length > 0 ? (
          pickup.statusLogs.map((log) => (
            <View key={log.id} style={styles.timelineItem}>
              <View style={[styles.dot, { backgroundColor: STATUS_COLORS[log.status] }]} />
              <View style={styles.timelineBody}>
                <Text style={styles.timelineStatus}>
                  {log.status.replace(/_/g, ' ')}
                </Text>
                {log.note ? <Text style={styles.muted}>{log.note}</Text> : null}
                <Text style={styles.timelineTime}>{formatDateTime(log.timestamp)}</Text>
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.muted}>No status updates yet.</Text>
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
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#15803d', marginBottom: 10 },
  farmName: { fontSize: 18, fontWeight: '700', color: '#111827' },
  muted: { fontSize: 14, color: '#6b7280', marginTop: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  rowLabel: { fontSize: 14, color: '#6b7280' },
  rowValue: { fontSize: 14, color: '#111827', fontWeight: '500', flexShrink: 1, textAlign: 'right', marginLeft: 12 },
  timelineItem: { flexDirection: 'row', marginBottom: 12 },
  dot: { width: 12, height: 12, borderRadius: 6, marginTop: 4, marginRight: 10 },
  timelineBody: { flex: 1 },
  timelineStatus: { fontSize: 15, fontWeight: '600', color: '#111827', textTransform: 'capitalize' },
  timelineTime: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
});
