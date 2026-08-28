import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { ComponentProps } from 'react';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppNotification, notificationsService } from '../../src/api/notifications';

const ACCENT = '#15803d';
const INK = '#0b1f13';
const MUTED = '#7a8890';
const BG = '#f4f7f5';
const CARD = '#ffffff';
const LINE = '#e6ebe8';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

const TYPE_ICON: Record<string, IoniconName> = {
  TRANSPORT_STATUS: 'car-outline',
  TRANSPORT_PICKUP: 'car-outline',
  TRANSPORT_ASSIGNED: 'person-add-outline',
  TRANSPORT_LOCATION: 'location-outline',
  ATTENDANCE: 'calendar-outline',
  DEFAULT: 'notifications-outline',
};

function iconFor(type?: string | null): IoniconName {
  return (type && TYPE_ICON[type]) || TYPE_ICON.DEFAULT;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

export default function NotificationsScreen() {
  const router = useRouter();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    try {
      const { notifications } = await notificationsService.list();
      setItems(notifications);
    } catch {
      Alert.alert('Error', 'Failed to load notifications.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleOpen = async (item: AppNotification) => {
    if (!item.read) {
      try {
        await notificationsService.markRead(item.id);
        setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
      } catch {
        // ignore read-marking errors
      }
    }
  };

  const handleMarkAll = () => {
    Alert.alert('Mark all as read', 'Mark all notifications as read?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Mark All',
        onPress: async () => {
          try {
            await notificationsService.markAllRead();
            setItems((prev) => prev.map((n) => ({ ...n, read: true })));
          } catch {
            Alert.alert('Error', 'Could not update notifications.');
          }
        },
      },
    ]);
  };

  const handleDelete = (item: AppNotification) => {
    Alert.alert('Delete notification', 'Remove this notification?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await notificationsService.remove(item.id);
            setItems((prev) => prev.filter((n) => n.id !== item.id));
          } catch {
            Alert.alert('Error', 'Could not delete notification.');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={ACCENT} />}
        ListHeaderComponent={
          items.length > 0 ? (
            <Pressable style={styles.headerAction} onPress={handleMarkAll}>
              <Text style={styles.headerActionText}>Mark all as read</Text>
            </Pressable>
          ) : null
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator style={{ marginTop: 40 }} size="large" color={ACCENT} />
          ) : (
            <View style={styles.empty}>
              <Ionicons name="notifications-off-outline" size={44} color="#c3cdc6" />
              <Text style={styles.emptyText}>No notifications yet.</Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <Pressable
            style={[styles.card, !item.read && styles.cardUnread]}
            onPress={() => handleOpen(item)}
            onLongPress={() => handleDelete(item)}
          >
            <View style={[styles.icon, !item.read && styles.iconUnread]}>
              <Ionicons name={iconFor(item.type)} size={20} color="#fff" />
            </View>
            <View style={styles.body}>
              <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
              <Text style={styles.bodyText} numberOfLines={2}>{item.body}</Text>
              <Text style={styles.time}>{timeAgo(item.createdAt)}</Text>
            </View>
            {!item.read ? <View style={styles.unreadDot} /> : null}
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  listContent: { padding: 16, paddingBottom: 40 },
  headerAction: { alignSelf: 'flex-end', marginBottom: 12 },
  headerActionText: { color: ACCENT, fontSize: 13, fontWeight: '600' },
  empty: { alignItems: 'center', marginTop: 60 },
  emptyText: { color: MUTED, fontSize: 15, marginTop: 12 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    padding: 14,
    marginBottom: 10,
  },
  cardUnread: { borderColor: '#bbd8c8', backgroundColor: '#f7fbf8' },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#b3c6ba',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  iconUnread: { backgroundColor: ACCENT },
  body: { flex: 1 },
  title: { fontSize: 15, fontWeight: '700', color: INK },
  bodyText: { fontSize: 13, color: MUTED, marginTop: 2 },
  time: { fontSize: 12, color: '#a3b0a8', marginTop: 6 },
  unreadDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: ACCENT, marginLeft: 8 },
});
