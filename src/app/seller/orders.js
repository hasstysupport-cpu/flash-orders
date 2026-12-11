// The shop's orders: everything the shop has been asked for, with a filter for
// what is running and what is finished. The live order at the top is the one he
// has to act on.

import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../../components/Icon';
import { Empty, Loading, Txt } from '../../components/ui';
import { getMyProvider, getSellerOrders } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { COLORS, ORDER_STATUS_LABEL, RADIUS, SPACE } from '../../lib/constants';
import { formatDateTime } from '../../lib/format';

const FILTERS = [
  { key: 'live', label: 'شغال' },
  { key: 'done', label: 'خلص' },
  { key: 'cancelled', label: 'ملغي' },
  { key: 'all', label: 'الكل' },
];

const LIVE = ['placed', 'accepted', 'preparing', 'picked_up', 'on_the_way', 'awaiting_confirmation'];
const DONE = ['delivered', 'confirmed'];

export default function SellerOrdersScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile } = useAuth();

  const [shop, setShop] = useState(null);
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('live');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!profile?.id) return;
    try {
      const provider = await getMyProvider(profile.id);
      setShop(provider || null);
      if (provider) setOrders((await getSellerOrders(provider.id)) || []);
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile?.id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const counts = useMemo(
    () => ({
      live: orders.filter((row) => LIVE.includes(row.status)).length,
      done: orders.filter((row) => DONE.includes(row.status)).length,
      cancelled: orders.filter((row) => row.status === 'cancelled').length,
      all: orders.length,
    }),
    [orders],
  );

  const shown = useMemo(() => {
    if (filter === 'live') return orders.filter((row) => LIVE.includes(row.status));
    if (filter === 'done') return orders.filter((row) => DONE.includes(row.status));
    if (filter === 'cancelled') return orders.filter((row) => row.status === 'cancelled');
    return orders;
  }, [orders, filter]);

  if (loading) {
    return (
      <View style={styles.root}>
        <Loading />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Icon name="chevron-forward" size={22} color={COLORS.ink} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Txt size={19} weight="bold">
            طلبات المحل
          </Txt>
          <Txt size={11} color={COLORS.muted}>
            {shop?.name || ''} · {orders.length} طلب
          </Txt>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
        style={{ flexGrow: 0 }}
      >
        {FILTERS.map((item) => {
          const active = filter === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setFilter(item.key)}
              style={[styles.filterChip, active && styles.filterChipActive]}
              testID={`filter-${item.key}`}
            >
              <Txt size={12} weight="semi" color={active ? COLORS.bg : COLORS.muted}>
                {item.label} ({counts[item.key]})
              </Txt>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView
        contentContainerStyle={{ padding: SPACE.lg, paddingBottom: insets.bottom + 96, gap: SPACE.md }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={COLORS.orange}
          />
        }
      >
        {error ? (
          <Txt size={12} color={COLORS.danger}>
            {error}
          </Txt>
        ) : null}

        {shown.length === 0 ? (
          <Empty title="مفيش طلبات في القسم ده" hint="جرّب فلتر تاني، أو اسحب لتحديث القائمة" />
        ) : null}

        {shown.map((order) => (
          <Pressable
            key={order.id}
            onPress={() => router.push(`/order/${order.id}`)}
            style={styles.card}
          >
            <View style={styles.rowTop}>
              <Txt size={14} weight="semi" style={{ flex: 1 }} numberOfLines={1}>
                {order.profiles?.full_name || 'عميل'}
              </Txt>
              <View style={styles.statusPill}>
                <Txt size={10} weight="semi" color={COLORS.orange}>
                  {ORDER_STATUS_LABEL[order.status] || order.status}
                </Txt>
              </View>
            </View>
            <Txt size={11} color={COLORS.muted} style={{ marginTop: 3 }}>
              {formatDateTime(order.created_at)} · {order.address_note || 'من غير ملاحظة'}
            </Txt>
            <View style={styles.itemsRow}>
              {(order.order_items || []).slice(0, 3).map((item, index) => (
                <Txt key={`${item.title}-${index}`} size={11} color={COLORS.muted} numberOfLines={1}>
                  {item.qty} × {item.title}
                  {index < Math.min(2, (order.order_items || []).length - 1) ? ' · ' : ''}
                </Txt>
              ))}
            </View>
            <View style={styles.rowTop}>
              <Txt size={13} weight="bold" color={COLORS.orange}>
                {Number(order.total)} ج
              </Txt>
              <View style={{ flex: 1 }} />
              <Icon name="chevron-back" size={15} color={COLORS.faint} />
            </View>
          </Pressable>
        ))}
      </ScrollView>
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
  filterRow: { paddingHorizontal: SPACE.lg, paddingVertical: SPACE.md, gap: SPACE.sm },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.card,
  },
  filterChipActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.lg,
    gap: 4,
  },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.orangeSoft,
  },
  itemsRow: { marginTop: 2, flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
});
