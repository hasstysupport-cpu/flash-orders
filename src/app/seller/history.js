// The seller's own history and money: every order he finished, what the customer
// paid in cash, and what Flash took as commission.

import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../../components/Icon';
import { Empty, Loading, Txt } from '../../components/ui';
import { getEarnings, getMyProvider, getProviderOrders } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { COLORS, ORDER_STATUS_LABEL, RADIUS, SPACE } from '../../lib/constants';

export default function SellerHistory() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [shop, setShop] = useState(null);
  const [orders, setOrders] = useState([]);
  const [earnings, setEarnings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user?.id) return;
    try {
      const provider = await getMyProvider(user.id);
      setShop(provider);
      if (provider?.id) {
        const [orderRows, earningRows] = await Promise.all([
          getProviderOrders(provider.id),
          getEarnings(provider.id),
        ]);
        setOrders(orderRows || []);
        setEarnings(earningRows || []);
      }
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const done = orders.filter((row) => ['delivered', 'confirmed'].includes(row.status));
  const cash = done.reduce((sum, row) => sum + Number(row.collected_total ?? row.total ?? 0), 0);
  const commission = done.reduce((sum, row) => sum + Number(row.commission_amount ?? 0), 0);
  const net = cash - commission;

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
        <Txt size={17} weight="bold">
          حسابي مع فلاش
        </Txt>
        <View style={{ width: 22 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: SPACE.lg, paddingBottom: insets.bottom + SPACE.xxl, gap: SPACE.md }}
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
        <View style={styles.card}>
          <Txt size={12} color={COLORS.muted}>
            من {done.length} طلب مكتمل
          </Txt>
          <View style={styles.moneyRow}>
            <View style={styles.moneyCell}>
              <Txt size={17} weight="bold">
                {Math.round(cash)} ج
              </Txt>
              <Txt size={10} color={COLORS.muted}>
                كاش قبضته
              </Txt>
            </View>
            <View style={styles.moneyCell}>
              <Txt size={17} weight="bold" color={COLORS.danger}>
                {Math.round(commission)} ج
              </Txt>
              <Txt size={10} color={COLORS.muted}>
                عمولة فلاش
              </Txt>
            </View>
            <View style={styles.moneyCell}>
              <Txt size={17} weight="bold" color={COLORS.ok}>
                {Math.round(net)} ج
              </Txt>
              <Txt size={10} color={COLORS.muted}>
                صافي ليك
              </Txt>
            </View>
          </View>
          <Txt size={10} color={COLORS.faint}>
            الحساب من الطلبات المسلّمة، والعمولة هي اللي اتخصمت وقت الطلب.
          </Txt>
        </View>

        <Txt size={15} weight="bold">
          الطلبات اللي خلصتها
        </Txt>

        {done.length === 0 ? (
          <Empty title="مفيش طلبات خلصت لسه" hint="أول طلب تسلّمه هتلاقيه هنا" />
        ) : (
          done.map((row) => (
            <View key={row.id} style={styles.row}>
              <View style={{ flex: 1 }}>
                <Txt size={13} weight="semi">
                  #{String(row.id).slice(0, 6).toUpperCase()} · {row.areas?.name || 'فوه'}
                </Txt>
                <Txt size={11} color={COLORS.muted}>
                  {ORDER_STATUS_LABEL[row.status] || row.status} · {new Date(row.created_at).toLocaleDateString('ar-EG')}
                </Txt>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Txt size={13} weight="bold" color={COLORS.orange}>
                  {Number(row.total || 0)} ج
                </Txt>
                {row.commission_amount ? (
                  <Txt size={10} color={COLORS.danger}>
                    عمولة {Number(row.commission_amount)} ج
                  </Txt>
                ) : null}
              </View>
            </View>
          ))
        )}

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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
    paddingBottom: SPACE.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  card: { backgroundColor: COLORS.card, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.line, padding: SPACE.md, gap: SPACE.sm },
  moneyRow: { flexDirection: 'row', justifyContent: 'space-between' },
  moneyCell: { alignItems: 'center', flex: 1, gap: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.md,
  },
});
