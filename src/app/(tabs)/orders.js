// طلباتي — every order this customer placed, newest first, with the one piece
// of information that matters on the row: what state it is in right now.

import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import ComplaintButton from '../../components/ComplaintButton';
import Icon from '../../components/Icon';
import { Empty, Loading, Txt } from '../../components/ui';
import { getMyOrders } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { COLORS, ORDER_STATUS_LABEL, RADIUS, SPACE } from '../../lib/constants';
import { formatDateTime } from '../../lib/format';

const TONE = {
  placed: COLORS.warn,
  accepted: COLORS.orange,
  preparing: COLORS.orange,
  on_the_way: COLORS.orange,
  delivered: COLORS.ok,
  cancelled: COLORS.danger,
};

export default function MyOrdersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!profile?.id) return;
    setError('');
    try {
      const data = await getMyOrders(profile.id);
      setRows(data || []);
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
        <View style={{ flex: 1 }}>
          <Txt size={20} weight="bold">
            طلباتي
          </Txt>
          <Txt size={12} color={COLORS.muted} style={{ marginTop: 2 }}>
            كل اللي طلبته من فلاش
          </Txt>
        </View>
        <ComplaintButton />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: SPACE.lg, paddingBottom: SPACE.xxl + insets.bottom + 64, gap: SPACE.md }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={COLORS.accent}
          />
        }
      >
        {loading ? <Loading /> : null}
        {!loading && rows.length === 0 ? (
          <Empty
            title="مفيش طلبات لسه"
            hint="اطلب من أي محل في فوه وهتلاقي طلبك هنا"
            action={
              <Pressable onPress={() => router.push('/')} style={styles.emptyBtn}>
                <Txt size={13} weight="semi" color={COLORS.bg}>
                  اتفرج على المحلات
                </Txt>
              </Pressable>
            }
          />
        ) : null}

        {rows.map((row) => (
          <Pressable
            key={row.id}
            onPress={() => router.push(`/order/${row.id}`)}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}
          >
            <View style={styles.cardTop}>
              <Txt size={15} weight="semi" numberOfLines={1} style={{ flex: 1 }}>
                {row.providers?.name || 'طلب'}
              </Txt>
              <View style={[styles.statusPill, { backgroundColor: `${TONE[row.status] || COLORS.muted}22` }]}>
                <Txt size={11} weight="semi" color={TONE[row.status] || COLORS.muted}>
                  {ORDER_STATUS_LABEL[row.status] || row.status}
                </Txt>
              </View>
            </View>
            <Txt size={12} color={COLORS.muted} numberOfLines={1} style={{ marginTop: 4 }}>
              {(row.order_items || []).map((item) => `${item.qty} ${item.title}`).join('، ') || '—'}
            </Txt>
            <Txt size={10} color={COLORS.faint} style={{ marginTop: 2 }}>
              طلب #{String(row.id).slice(0, 6).toUpperCase()}
            </Txt>
            <View style={styles.cardBottom}>
              <Txt size={12} color={COLORS.muted}>
                {formatDateTime(row.created_at)}
              </Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Txt size={14} weight="bold" color={COLORS.orange}>
                  {Number(row.total || 0)} ج
                </Txt>
                <Icon name="chevron-back" size={15} color={COLORS.faint} />
              </View>
            </View>
          </Pressable>
        ))}

        {error ? (
          <Txt size={12} color={COLORS.danger} align="center">
            {error}
          </Txt>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  // A row, not a column: the complaint button sits beside the title, and a
  // flex child inside a column header collapses to nothing.
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACE.sm,
    paddingHorizontal: SPACE.lg,
    paddingBottom: SPACE.md,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.lg,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  statusPill: { paddingHorizontal: SPACE.md, paddingVertical: 4, borderRadius: RADIUS.pill },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACE.md,
  },
  emptyBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.sm,
  },
});
