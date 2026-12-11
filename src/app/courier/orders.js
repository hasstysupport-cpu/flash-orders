// Every delivery the courier took: the one he is on now, then what he finished,
// newest first, with the cash he collected on each.

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../../components/Icon';
import { Empty, Loading, Txt } from '../../components/ui';
import { getCourierActiveOrder, getCourierHistory, getMyProvider } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { COLORS, ORDER_STATUS_LABEL, RADIUS, SPACE } from '../../lib/constants';
import { formatDateTime } from '../../lib/format';
import { useDrawer } from '../../components/DrawerProvider';
import { Pressable } from 'react-native';

export default function CourierOrdersScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { openDrawer } = useDrawer();

  const [active, setActive] = useState(null);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user?.id) return;
    try {
      const courier = await getMyProvider(user.id);
      if (!courier) {
        setError('مفيش حساب طيار على الرقم ده');
        return;
      }
      const [current, history] = await Promise.all([
        getCourierActiveOrder(courier.id),
        getCourierHistory(courier.id),
      ]);
      setActive(current || null);
      setRows(history || []);
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (loading) {
    return (
      <View style={styles.root}>
        <Loading />
      </View>
    );
  }

  const finished = rows.filter((row) => ['delivered', 'confirmed'].includes(row.status));
  const total = finished.reduce((sum, row) => sum + Number(row.delivery_fee || 0), 0);

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
        <Pressable onPress={openDrawer} hitSlop={10} testID="courier-drawer">
          <Icon name="menu" size={22} color={COLORS.ink} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Txt size={19} weight="bold">
            طلباتي
          </Txt>
          <Txt size={11} color={COLORS.muted}>
            {finished.length} توصيلة خلصتها · {total} ج
          </Txt>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: SPACE.lg,
          paddingBottom: SPACE.xxl + insets.bottom + 64,
          gap: SPACE.md,
        }}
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

        {active ? (
          <View style={[styles.card, styles.cardActive]}>
            <View style={styles.rowTop}>
              <Txt size={14} weight="bold" style={{ flex: 1 }}>
                {active.providers?.name || 'طلب شغال'}
              </Txt>
              <View style={styles.statusPill}>
                <Txt size={11} weight="semi" color={COLORS.orange}>
                  {ORDER_STATUS_LABEL[active.status] || active.status}
                </Txt>
              </View>
            </View>
            <Txt size={11} color={COLORS.muted} style={{ marginTop: 4 }}>
              {active.areas?.name || ''} · {active.address_note || 'من غير ملاحظة'}
            </Txt>
            <Txt size={14} weight="bold" color={COLORS.orange} style={{ marginTop: SPACE.sm }}>
              {Number(active.total)} ج كاش
            </Txt>
          </View>
        ) : null}

        {finished.length === 0 && !active ? (
          <Empty title="لسه مفيش توصيلات" hint="الطلبات اللي تستلمها وتخلصها هتظهر هنا" />
        ) : null}

        {finished.map((row) => (
          <View key={row.id} style={styles.card}>
            <View style={styles.rowTop}>
              <Txt size={13} weight="semi" style={{ flex: 1 }} numberOfLines={1}>
                {row.providers?.name || 'طلب'}
              </Txt>
              <Txt size={13} weight="bold" color={COLORS.ok}>
                {Number(row.delivery_fee || 0)} ج
              </Txt>
            </View>
            <Txt size={11} color={COLORS.muted} style={{ marginTop: 3 }}>
              {formatDateTime(row.created_at)} · {row.areas?.name || ''}
            </Txt>
            <Txt size={11} color={COLORS.muted} style={{ marginTop: 2 }}>
              تحصيل {Number(row.collected_total ?? row.total ?? 0)} ج · {ORDER_STATUS_LABEL[row.status] || row.status}
            </Txt>
          </View>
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
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.lg,
  },
  cardActive: { borderColor: COLORS.orange },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.orangeSoft,
  },
});
