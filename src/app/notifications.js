// Everything that happened to his orders, written by the database, read here.
// Tapping a row marks it read and opens the order it belongs to.

import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../components/Icon';
import { Empty, Loading, Txt } from '../components/ui';
import ComplaintButton from '../components/ComplaintButton';
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../lib/api';
import { useAuth } from '../lib/auth';
import { COLORS, RADIUS, SPACE } from '../lib/constants';

const ICONS = {
  placed: 'receipt-outline',
  accepted: 'checkmark-circle',
  rejected: 'close-circle-outline',
  on_the_way: 'navigate-outline',
  awaiting_confirmation: 'information-circle-outline',
  confirmed: 'checkmark-circle',
  disputed: 'shield-checkmark-outline',
  cancelled: 'close-circle-outline',
  support: 'call',
};

export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!profile?.id) {
      setLoading(false);
      return;
    }
    try {
      const data = await getNotifications(profile.id);
      setRows(data || []);
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const open = async (row) => {
    if (!row.read_at) {
      markNotificationRead(row.id).catch(() => {});
      setRows((current) => current.map((item) => (item.id === row.id ? { ...item, read_at: new Date().toISOString() } : item)));
    }
    if (row.order_id) router.push(`/order/${row.order_id}`);
  };

  const unread = rows.filter((row) => !row.read_at).length;

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Icon name="chevron-forward" size={22} color={COLORS.ink} />
        </Pressable>
        <Txt size={19} weight="bold" style={{ flex: 1 }}>
          الإشعارات
        </Txt>
        {unread > 0 ? (
          <Pressable
            onPress={async () => {
              await markAllNotificationsRead(profile.id).catch(() => {});
              load();
            }}
            style={styles.readAll}
          >
            <Txt size={11} weight="semi" color={COLORS.orange}>
              علّم الكل مقروء
            </Txt>
          </Pressable>
        ) : null}
        <ComplaintButton />
      </View>

      {loading ? (
        <Loading />
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: SPACE.lg, gap: SPACE.sm, paddingBottom: SPACE.xxl }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                setRefreshing(true);
                await load();
                setRefreshing(false);
              }}
              tintColor={COLORS.orange}
            />
          }
        >
          {rows.length === 0 ? <Empty title="مفيش إشعارات لسه" hint="كل تغيير في طلبك هيظهر هنا" /> : null}

          {rows.map((row) => (
            <Pressable
              key={row.id}
              onPress={() => open(row)}
              style={({ pressed }) => [styles.row, !row.read_at && styles.rowUnread, pressed && { opacity: 0.9 }]}
            >
              <View style={[styles.iconBox, !row.read_at && { backgroundColor: COLORS.orangeSoft }]}>
                <Icon name={ICONS[row.kind] || 'information-circle-outline'} size={16} color={COLORS.orange} />
              </View>
              <View style={{ flex: 1 }}>
                <Txt size={14} weight={row.read_at ? 'regular' : 'bold'} numberOfLines={1}>
                  {row.title}
                </Txt>
                {row.body ? (
                  <Txt size={11} color={COLORS.muted} numberOfLines={1} style={{ marginTop: 2 }}>
                    {row.body}
                  </Txt>
                ) : null}
                <Txt size={10} color={COLORS.faint} style={{ marginTop: 3 }}>
                  {new Date(row.created_at).toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' })}
                </Txt>
              </View>
              {!row.read_at ? <View style={styles.dot} /> : null}
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    paddingHorizontal: SPACE.lg,
    paddingBottom: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  readAll: { paddingHorizontal: SPACE.sm, paddingVertical: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    padding: SPACE.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  rowUnread: { borderColor: COLORS.orangeSoft, backgroundColor: COLORS.raised },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.orange },
});
