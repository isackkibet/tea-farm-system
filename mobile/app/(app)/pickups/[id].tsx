import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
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

const VALID_TRANSITIONS: Record<PickupStatus, PickupStatus[]> = {
  ASSIGNED: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['ON_THE_WAY', 'CANCELLED'],
  ON_THE_WAY: ['ARRIVED', 'CANCELLED'],
  ARRIVED: ['LOADING', 'CANCELLED'],
  LOADING: ['LOADED'],
  LOADED: ['IN_TRANSIT'],
  IN_TRANSIT: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

const STATUS_LABELS: Record<PickupStatus, string> = {
  ASSIGNED: 'Assigned',
  ACCEPTED: 'Accepted',
  ON_THE_WAY: 'On the Way',
  ARRIVED: 'Arrived at Farm',
  LOADING: 'Loading Tea',
  LOADED: 'Tea Loaded',
  IN_TRANSIT: 'In Transit',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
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

function StatusButton({ status, onPress, disabled }: { status: PickupStatus; onPress: () => void; disabled?: boolean }) {
  const color = STATUS_COLORS[status];
  return (
    <Pressable style={[styles.actionButton, { backgroundColor: color, opacity: disabled ? 0.6 : 1 }]} onPress={onPress} disabled={disabled}>
      <Text style={styles.actionButtonText}>{STATUS_LABELS[status]}</Text>
    </Pressable>
  );
}

export default function PickupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [pickup, setPickup] = useState<TransportPickupDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);
  const [weightModalVisible, setWeightModalVisible] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const [loadingNotes, setLoadingNotes] = useState('');
  const [locationPermission, setLocationPermission] = useState<'granted' | 'denied' | 'undetermined'>('undetermined');
  const [isTracking, setIsTracking] = useState(false);
  const [lastLocation, setLastLocation] = useState<{ latitude: number; longitude: number; speed: number | null } | null>(null);
  
  const watchIdRef = useRef<Location.LocationObject | null>(null);
  const trackingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Statuses that require GPS tracking
  const TRACKING_STATUSES: PickupStatus[] = ['ON_THE_WAY', 'ARRIVED', 'IN_TRANSIT'];
  const STOP_TRACKING_STATUSES: PickupStatus[] = ['DELIVERED', 'CANCELLED'];

  const loadPickup = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await transportService.driverPickupDetail(String(id));
      setPickup(data);
    } catch (err) {
      setError('Failed to load pickup. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadPickup();
  }, [loadPickup]);

  // Request location permission
  const requestLocationPermission = async (): Promise<boolean> => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    setLocationPermission(status);
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Location access is needed to track your delivery progress.');
      return false;
    }
    return true;
  };

  // Send location to API
  const sendLocation = async (location: Location.LocationObject) => {
    if (!pickup) return;
    const stationary = pickup.status === 'ARRIVED' || pickup.status === 'LOADING' || pickup.status === 'LOADED';
    try {
      await transportService.updateLocation(
        pickup.id,
        location.coords.latitude,
        location.coords.longitude,
        location.coords.speed ?? undefined,
        stationary ? 'STATIONARY' : 'DRIVING'
      );
      setLastLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        speed: location.coords.speed,
      });
    } catch (error) {
      console.warn('Failed to send location:', error);
    }
  };

  // Start GPS tracking
  const startTracking = async () => {
    if (isTracking) return;
    
    const hasPermission = locationPermission === 'granted' || await requestLocationPermission();
    if (!hasPermission) return;

    setIsTracking(true);
    
    // Watch position continuously
    const subscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        distanceInterval: 50,
        timeInterval: 15000,
      },
      (location) => {
        sendLocation(location);
      }
    );
    watchIdRef.current = subscription as any;

    // Also send periodic updates as backup
    trackingIntervalRef.current = setInterval(async () => {
      const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      sendLocation(location);
    }, 30000);
  };

  // Stop GPS tracking
  const stopTracking = async () => {
    if (!isTracking) return;
    
    setIsTracking(false);
    
    if (watchIdRef.current && typeof watchIdRef.current === 'object' && 'remove' in watchIdRef.current) {
      (watchIdRef.current as { remove: () => void }).remove();
      watchIdRef.current = null;
    }
    if (trackingIntervalRef.current) {
      clearInterval(trackingIntervalRef.current);
      trackingIntervalRef.current = null;
    }
  };

  // Manage tracking based on pickup status
  useEffect(() => {
    if (!pickup) return;

    const shouldTrack = TRACKING_STATUSES.includes(pickup.status);
    const shouldStop = STOP_TRACKING_STATUSES.includes(pickup.status);

    if (shouldTrack) {
      startTracking();
    } else if (shouldStop) {
      stopTracking();
    }

    return () => {
      stopTracking();
    };
  }, [pickup?.status]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTracking();
    };
  }, []);

  const handleStatusChange = async (newStatus: PickupStatus, actualKg?: number) => {
    if (!pickup) return;
    setUpdating(newStatus);
    try {
      // Auto-record loading milestones in the loading record
      if (newStatus === 'ARRIVED') {
        await transportService.updateLoadingRecord(pickup.id, {
          arrivalTime: new Date().toISOString(),
        }).catch(() => {});
      } else if (newStatus === 'LOADING') {
        await transportService.updateLoadingRecord(pickup.id, {
          loadingStartedAt: new Date().toISOString(),
        }).catch(() => {});
      }
      if (newStatus === 'LOADED' && actualKg != null) {
        await transportService.updateLoadingRecord(pickup.id, {
          actualKg,
          loadingFinishedAt: new Date().toISOString(),
          departureTime: new Date().toISOString(),
          notes: loadingNotes.trim() || undefined,
        }).catch(() => {});
      }
      const updated = await transportService.updatePickupStatus(pickup.id, newStatus, undefined, actualKg);
      setPickup(updated);
    } catch (error) {
      Alert.alert('Error', 'Failed to update status. Check your connection and try again.');
    } finally {
      setUpdating(null);
    }
  };

  const handleLoadTea = () => {
    setWeightInput(pickup?.loadingRecord?.actualKg != null ? String(pickup.loadingRecord.actualKg) : '');
    setLoadingNotes(pickup?.loadingRecord?.notes ?? '');
    setWeightModalVisible(true);
  };

  const confirmLoaded = () => {
    const kg = Number(weightInput);
    setWeightModalVisible(false);
    if (!Number.isFinite(kg) || kg <= 0) {
      Alert.alert('Invalid weight', 'Please enter a valid weight in kg.');
      return;
    }
    handleStatusChange('LOADED', kg);
  };

  const confirmCancel = () => {
    Alert.alert(
      'Cancel Pickup',
      'Are you sure you want to cancel this pickup?',
      [
        { text: 'No', style: 'cancel' },
        { text: 'Yes, Cancel', style: 'destructive', onPress: () => handleStatusChange('CANCELLED') },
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

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={48} color="#dc2626" />
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.retryButton} onPress={loadPickup}>
          <Text style={styles.retryButtonText}>Try Again</Text>
        </Pressable>
      </View>
    );
  }

  if (!pickup) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="information-circle-outline" size={48} color="#2563eb" />
        <Text style={styles.errorText}>Pickup not found</Text>
      </View>
    );
  }

  const nextStatuses = VALID_TRANSITIONS[pickup.status];
  const showActions = nextStatuses.length > 0;
  const isTrackingActive = TRACKING_STATUSES.includes(pickup.status);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} refreshControl={
      <RefreshControl refreshing={loading} onRefresh={loadPickup} tintColor="#15803d" />
    }>
      <View style={[styles.statusBanner, { backgroundColor: STATUS_COLORS[pickup.status] }]}>
        <Text style={styles.statusText}>{pickup.status.replace(/_/g, ' ')}</Text>
      </View>

      {isTrackingActive && (
        <View style={styles.trackingBanner}>
          <View style={styles.trackingIndicator}>
            <View style={[styles.trackingDot, { backgroundColor: isTracking ? '#16a34a' : '#f59e0b' }]} />
            <Text style={styles.trackingText}>
              {isTracking ? 'Tracking Active' : 'Starting GPS...'}
            </Text>
          </View>
          {lastLocation && (
            <Text style={styles.trackingCoords}>
              {lastLocation.latitude.toFixed(6)}, {lastLocation.longitude.toFixed(6)}
              {lastLocation.speed != null ? ` · ${(lastLocation.speed * 3.6).toFixed(1)} km/h` : ''}
            </Text>
          )}
        </View>
      )}

      {showActions && (
        <View style={styles.actionsContainer}>
          <Text style={styles.actionsTitle}>Actions</Text>
          <View style={styles.actionsRow}>
            {nextStatuses.map((status) => (
              <StatusButton
                key={status}
                status={status}
                onPress={status === 'CANCELLED' ? confirmCancel : status === 'LOADED' ? handleLoadTea : () => handleStatusChange(status)}
                disabled={updating === status}
              />
            ))}
          </View>
        </View>
      )}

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
          <Row label="Expected weight" value={`${pickup.loadingRecord.expectedKg.toLocaleString()} kg`} />
          <Row
            label="Actual weight"
            value={
              pickup.loadingRecord.actualKg != null
                ? `${pickup.loadingRecord.actualKg.toLocaleString()} kg`
                : undefined
            }
          />
          {pickup.loadingRecord.actualKg != null &&
            pickup.loadingRecord.expectedKg != null && (() => {
              const diff = Number(pickup.loadingRecord.actualKg) - Number(pickup.loadingRecord.expectedKg);
              const color = diff < 0 ? '#dc2626' : diff > 0 ? '#16a34a' : '#6b7280';
              return (
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Difference</Text>
                  <Text style={[styles.rowValue, { color }]}>
                    {diff > 0 ? '+' : ''}{diff.toLocaleString()} kg
                  </Text>
                </View>
              );
            })()}
          <Row label="Arrived" value={formatDateTime(pickup.loadingRecord.arrivalTime)} />
          <Row label="Loading started" value={formatDateTime(pickup.loadingRecord.loadingStartedAt)} />
          <Row label="Loading finished" value={formatDateTime(pickup.loadingRecord.loadingFinishedAt)} />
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

      <Modal
        visible={weightModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setWeightModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Enter Actual Weight</Text>
            <Text style={styles.modalSubtitle}>
              Weight measured when the tea was loaded on the lorry.
            </Text>
            <TextInput
              style={styles.weightInput}
              keyboardType="numeric"
              placeholder="Weight in kg"
              value={weightInput}
              onChangeText={setWeightInput}
              autoFocus
            />
            <TextInput
              style={[styles.notesInput, { marginTop: 12 }]}
              placeholder="Loading notes (optional)"
              placeholderTextColor="#9ca3af"
              value={loadingNotes}
              onChangeText={setLoadingNotes}
              multiline
            />
            <View style={styles.modalActions}>
              <Pressable style={[styles.modalButton, styles.modalCancel]} onPress={() => setWeightModalVisible(false)}>
                <Text style={styles.modalButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalButton, styles.modalConfirm, { backgroundColor: STATUS_COLORS.LOADED }]}
                onPress={confirmLoaded}
              >
                <Text style={styles.modalButtonText}>Confirm Loaded</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  actionsContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  actionsTitle: { fontSize: 14, fontWeight: '700', color: '#15803d', marginBottom: 10 },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    minWidth: 120,
    alignItems: 'center',
  },
  actionButtonText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  trackingBanner: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  trackingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  trackingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  trackingText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  trackingCoords: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 6,
    fontFamily: 'monospace',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorText: {
    fontSize: 16,
    color: '#dc2626',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#15803d',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 4,
    marginBottom: 16,
  },
  weightInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: '#111827',
  },
  notesInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
    minHeight: 60,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalCancel: {
    backgroundColor: '#f3f4f6',
  },
  modalConfirm: {
    backgroundColor: '#0891b2',
  },
  modalButtonText: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '600',
  },
});
