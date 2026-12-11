// The shop's customers: everyone who has ordered from him, built from the
// orders themselves, with a way into the thread with each of them.

import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../../components/Icon';
import { Empty, Loading, Txt } from '../../components/ui';
import { getMyProvider, getSellerCustomers } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { COLORS, RADIUS, SPACE } from '../../lib/constants';
import { formatDateTime } from '../../lib/format';

export default function SellerCustomersScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile } = useAuth();

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!profile?.id) return;
    try {
      const provider = await getMyProvider(profile.id);
      if (provider) setCustomers(await getSellerCustomers(provider.id));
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
            عملاء المحل
          </Txt>
          <Txt size={11} color={COLORS.muted}>
            {customers.length} عميل طلبوا منك
          </Txt>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: SPACE.lg, paddingBottom: insets.bottom + 96, gap: SPACE.sm }}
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

        {customers.length === 0 ? (
          <Empty title="لسه مفيش عملاء" hint="أول ما حد يطلب من المحل هيظهر هنا بطلباته" />
        ) : null}

        {customers.map((customer) => (
          <Pressable
            key={customer.customerId}
            onPress={() => router.push(`/seller/customer/${customer.customerId}`)}
            style={styles.row}
            testID={`customer-${customer.customerId}`}
          >
            <View style={styles.avatar}>
              <Txt size={15} weight="bold" color={COLORS.bg}>
                {(customer.name || 'ع').slice(0, 1)}
              </Txt>
            </View>
            <View style={{ flex: 1 }}>
              <Txt size={14} weight="semi" numberOfLines={1}>
                {customer.name}
              </Txt>
              <Txt size={11} color={COLORS.muted} dir="ltr">
                {customer.phone}
              </Txt>
              <Txt size={11} color={COLORS.muted} style={{ marginTop: 2 }}>
                {customer.orders} طلب · {customer.spent} ج · آخر طلب {formatDateTime(customer.lastOrder)}
              </Txt>
            </View>
            <Icon name="chevron-back" size={15} color={COLORS.faint} />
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
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
