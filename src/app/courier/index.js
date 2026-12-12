// لوحة الطيار — the courier's whole job on one screen: go online, take an
// order from the board, and move it to delivered.
//
// Going online writes the courier's real position to driver_locations, which is
// the same table the customer's tracking screen reads, so the dot on the
// customer's map is this phone's GPS, not a guess.

import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../../components/Icon';
import LiveMap from '../../components/LiveMap';
import { Empty, Loading, Txt } from '../../components/ui';
import ComplaintButton from '../../components/ComplaintButton';
import {
  acceptOrderAsCourier,
  collectAndDeliver,
  getCourierActiveOrder,
  getCourierDelivered,
  getMyProvider,
  getOpenOrdersForCourier,
  putDriverLocation,
  setOrderStatus,
} from '../../lib/api';
import { useDrawer } from '../../components/DrawerProvider';
import { useAuth } from '../../lib/auth';
import { COLORS, FUWWAH, ORDER_STATUS_LABEL, RADIUS, SPACE } from '../../lib/constants';

export default function CourierDashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { openDrawer } = useDrawer();

  const [courier, setCourier] = useState(null);
  const [online, setOnline] = useState(false);
  const [board, setBoard] = useState([]);
  const [active, setActive] = useState(null);
  const [done, setDone] = useState([]);
  const [point, setPoint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [collected, setCollected] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user?.id) return;
    try {
      const provider = await getMyProvider(user.id);
      if (!provider || provider.type !== 'driver') {
        router.replace('/courier/join');
        return;
      }
      setCourier(provider);

      const since = new Date();
      since.setHours(0, 0, 0, 0);

      const [boardRows, activeRow, doneRows] = await Promise.all([
        getOpenOrdersForCourier(),
        getCourierActiveOrder(provider.id),
        getCourierDelivered(provider.id, since.toISOString()),
      ]);
      setBoard(boardRows || []);
      setActive(activeRow || null);
      setDone(doneRows || []);
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id, router]);

  useEffect(() => {
    load();
  }, [load]);

  const goOnline = async () => {
    if (!courier) return;
    setBusy(true);
    setError('');
    try {
      if (online) {
        await putDriverLocation(courier.id, { lat: point?.lat ?? FUWWAH.lat, lng: point?.lng ?? FUWWAH.lng, online: false });
        setOnline(false);
      } else {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (permission.status !== 'granted') {
          setError('محتاجين إذن الموقع علشان الطلبات توصلك');
          return;
        }
        // On a cold emulator (or a phone with no fix) this call can hang forever,
        // and the button just sat there. Ten seconds, then say so.
        const position = await Promise.race([
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
          new Promise((_, reject) => setTimeout(() => reject(new Error('مفيش إشارة موقع — جرّب تاني بعد شوية')), 10000)),
        ]);
        const next = { lat: position.coords.latitude, lng: position.coords.longitude };
        setPoint(next);
        await putDriverLocation(courier.id, { lat: next.lat, lng: next.lng, online: true });
        setOnline(true);
      }
      await load();
    } catch (caught) {
      setError(caught.message);
    } finally {
      setBusy(false);
    }
  };

  const take = async (order) => {
    setBusy(true);
    try {
      await acceptOrderAsCourier(order.id, courier.id);
      await load();
    } finally {
      setBusy(false);
    }
  };

  // Two taps for the whole handoff: one to take it from the shop, one to hand it
  // over. The amount is prefilled from the order and only changed when the cash
  // differed, so he never types a number he does not have to.
  const pickUp = async () => {
    if (!active) return;
    setBusy(true);
    try {
      await setOrderStatus(active.id, 'picked_up');
      await load();
    } finally {
      setBusy(false);
    }
  };

  const deliver = async () => {
    if (!active) return;
    setBusy(true);
    setError('');
    try {
      await collectAndDeliver(active.id, {
        collectedTotal: Number(collected || active.total),
        deliveryFee: Number(active.delivery_fee || 0),
      });
      await load();
    } catch (caught) {
      setError(caught.message);
    } finally {
      setBusy(false);
    }
  };

  const markers = useMemo(() => {
    const list = [];
    if (point) list.push({ id: 'me', lat: point.lat, lng: point.lng, type: 'driver', label: 'إنت' });
    return list;
  }, [point]);

  if (loading) {
    return (
      <View style={styles.root}>
        <Loading />
      </View>
    );
  }

  const todayTotal = done.reduce((sum, row) => sum + Number(row.delivery_fee || 0), 0);

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
        <View style={{ flex: 1 }}>
          <Txt size={12} color={COLORS.muted}>
            طيار دليفري
          </Txt>
          <Txt size={19} weight="bold">
            {courier?.name || ''}
          </Txt>
        </View>
        <Pressable
          onPress={goOnline}
          disabled={busy}
          accessibilityRole="button"
          testID="go-online"
          style={[styles.onlineBtn, online && styles.onlineOn]}
        >
          <View style={[styles.dot, { backgroundColor: online ? COLORS.bg : COLORS.faint }]} />
          <Txt size={12} weight="bold" color={online ? COLORS.bg : COLORS.ink}>
            {online ? 'شغّال' : 'ابدأ الشغل'}
          </Txt>
        </Pressable>
        <ComplaintButton />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: SPACE.lg, paddingBottom: SPACE.xxl, gap: SPACE.md }}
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
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Txt size={20} weight="bold" color={COLORS.ok}>
              {done.length}
            </Txt>
            <Txt size={11} color={COLORS.muted}>
              توصيلات خلصتها
            </Txt>
          </View>
          <View style={styles.stat}>
            <Txt size={20} weight="bold" color={COLORS.orange}>
              {todayTotal} ج
            </Txt>
            <Txt size={11} color={COLORS.muted}>
              أرباحك النهاردة
            </Txt>
          </View>
        </View>

        {active ? (
          <View style={styles.activeCard}>
            <View style={styles.activeTop}>
              <View>
                <Txt size={12} color={COLORS.muted}>
                  طلبك الحالي
                </Txt>
                <Txt size={16} weight="bold" style={{ marginTop: 2 }}>
                  {active.providers?.name}
                </Txt>
              </View>
              <View style={styles.statusPill}>
                <Txt size={11} weight="semi" color={COLORS.warn}>
                  {ORDER_STATUS_LABEL[active.status]}
                </Txt>
              </View>
            </View>
            <Txt size={12} color={COLORS.muted} style={{ marginTop: SPACE.sm }}>
              {active.areas?.name || 'فوه'} · {active.address_note || 'من غير ملاحظة'}
            </Txt>
            <View style={styles.activeFoot}>
              <Txt size={14} weight="bold" color={COLORS.orange}>
                {Number(active.total)} ج كاش
              </Txt>
              {['placed', 'accepted', 'preparing'].includes(active.status) ? (
                <Pressable onPress={pickUp} disabled={busy} testID="pick-up" style={styles.primaryBtn}>
                  <Txt size={13} weight="bold" color={COLORS.bg}>
                    تم استلام الطلب من المحل
                  </Txt>
                </Pressable>
              ) : active.status === 'picked_up' || active.status === 'on_the_way' ? (
                <View style={{ gap: SPACE.sm }}>
                  <View style={styles.collectRow}>
                    <Txt size={11} color={COLORS.muted}>
                      المبلغ المحصّل
                    </Txt>
                    <TextInput
                      value={collected}
                      onChangeText={setCollected}
                      keyboardType="numeric"
                      placeholder={String(Number(active.total))}
                      placeholderTextColor={COLORS.faint}
                      style={styles.collectInput}
                      textAlign="center"
                    />
                  </View>
                  <Pressable onPress={deliver} disabled={busy} testID="deliver-order" style={styles.primaryBtn}>
                    <Txt size={13} weight="bold" color={COLORS.bg}>
                      تم التسليم للزبون
                    </Txt>
                  </Pressable>
                </View>
              ) : (
                <Txt size={11} color={COLORS.muted} align="center">
                  استنى تعليمات المحل على الطلب
                </Txt>
              )}
            </View>
          </View>
        ) : null}

        <View style={styles.mapCard}>
          {markers.length ? (
            <LiveMap
              height={190}
              markers={markers}
              center={point || FUWWAH}
              zoom={14.5}
              interactive={false}
              style={styles.map}
            />
          ) : (
            <View style={styles.mapEmpty}>
              <Icon name="navigate-outline" size={22} color={COLORS.faint} />
              <Txt size={12} color={COLORS.muted} align="center" style={{ marginTop: 6 }}>
                ابدأ الشغل علشان نعرف مكانك
              </Txt>
              <Pressable onPress={goOnline} disabled={busy} testID="go-online-empty" style={styles.startBig}>
                <Txt size={13} weight="bold" color={COLORS.bg}>
                  ابدأ الشغل
                </Txt>
              </Pressable>
            </View>
          )}
        </View>

        <View style={styles.sectionHead}>
          <Txt size={16} weight="bold">
            طلبات متاحة
          </Txt>
          <Txt size={11} color={COLORS.muted}>
            {board.length} طلب
          </Txt>
        </View>

        {board.length === 0 ? <Empty title="مفيش طلبات متاحة دلوقتي" hint="كل ما ييجي طلب هيظهر هنا" /> : null}

        {board.map((order) => (
          <View key={order.id} style={styles.orderCard}>
            <View style={styles.orderTop}>
              <Txt size={14} weight="semi" style={{ flex: 1 }} numberOfLines={1}>
                {order.providers?.name || 'محل'}
              </Txt>
              <Txt size={13} weight="bold" color={COLORS.orange}>
                {Number(order.delivery_fee)} ج توصيل
              </Txt>
            </View>
            <Txt size={11} color={COLORS.muted} style={{ marginTop: 4 }}>
              {order.areas?.name || 'فوه'} · إجمالي الطلب {Number(order.total)} ج
            </Txt>
            <Pressable
              onPress={() => router.push(`/courier/offer/${order.id}`)}
              disabled={busy}
              testID="take-order"
              style={[styles.primaryBtn, { marginTop: SPACE.md }]}
            >
              <Txt size={13} weight="bold" color={COLORS.bg}>
                شوف التفاصيل واستلم
              </Txt>
            </Pressable>
          </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    paddingHorizontal: SPACE.lg,
    paddingBottom: SPACE.md,
  },
  onlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACE.lg,
    paddingVertical: 9,
  },
  onlineOn: { backgroundColor: COLORS.ok, borderColor: COLORS.ok },
  dot: { width: 7, height: 7, borderRadius: 4 },
  statsRow: { flexDirection: 'row', gap: SPACE.sm },
  stat: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.md,
    alignItems: 'center',
  },
  activeCard: {
    backgroundColor: COLORS.raised,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.warnSoft,
    padding: SPACE.lg,
  },
  activeTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: SPACE.md },
  activeFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACE.lg,
    gap: SPACE.md,
  },
  statusPill: { backgroundColor: COLORS.warnSoft, borderRadius: RADIUS.pill, paddingHorizontal: SPACE.md, paddingVertical: 4 },
  collectRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACE.sm },
  collectInput: { width: 90, height: 38, borderRadius: RADIUS.sm, borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.bg, color: COLORS.ink, fontFamily: 'Rubik-Regular', fontSize: 13 },
  primaryBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACE.lg,
    paddingVertical: 10,
    alignItems: 'center',
  },
  mapCard: {
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.line,
    height: 190,
    backgroundColor: COLORS.mapBg,
  },
  map: { width: '100%', height: '100%' },
  startBig: {
    marginTop: SPACE.md,
    backgroundColor: COLORS.orange,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACE.xl,
    paddingVertical: 12,
  },
  mapEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: SPACE.sm },
  orderCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.lg,
  },
  orderTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACE.sm },
});
