// What a courier sees before he says yes to an order: the shop, every line the
// customer ordered, the cash he has to collect, where it goes, and the road
// between the two places from a real router. Accept or refuse happens here, not
// on a one-line card.

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../../../components/Icon';
import LiveMap from '../../../components/LiveMap';
import { Loading, Txt } from '../../../components/ui';
import { acceptOrderAsCourier, getCourierOrderDetail, getMyProvider } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { COLORS, RADIUS, SPACE } from '../../../lib/constants';
import { formatDateTime } from '../../../lib/format';
import { fetchRoadRoute, straightLineKm } from '../../../lib/routing';

export default function CourierOfferScreen() {
  const { orderId } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();

  const [order, setOrder] = useState(null);
  const [courier, setCourier] = useState(null);
  const [route, setRoute] = useState(null);
  const [fallbackKm, setFallbackKm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [detail, mine] = await Promise.all([
        getCourierOrderDetail(orderId),
        profile?.id ? getMyProvider(profile.id) : Promise.resolve(null),
      ]);
      setOrder(detail);
      setCourier(mine);
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
    }
  }, [orderId, profile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const shopPoint =
    order?.providers?.lat && order?.providers?.lng
      ? { lat: Number(order.providers.lat), lng: Number(order.providers.lng) }
      : null;
  const dropPoint =
    order?.areas?.lat && order?.areas?.lng
      ? { lat: Number(order.areas.lat), lng: Number(order.areas.lng) }
      : null;

  useEffect(() => {
    if (!shopPoint || !dropPoint) return;
    let alive = true;
    // The straight line is only ever the fallback, and it is labelled as one.
    setFallbackKm(straightLineKm(shopPoint, dropPoint));
    fetchRoadRoute(shopPoint, dropPoint).then((value) => {
      if (alive) setRoute(value);
    });
    return () => {
      alive = false;
    };
  }, [shopPoint?.lat, shopPoint?.lng, dropPoint?.lat, dropPoint?.lng]);

  const accept = async () => {
    if (!courier?.id) {
      setError('حسابك كطيار لسه مش مفعّل');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await acceptOrderAsCourier(order.id, courier.id);
      router.replace('/courier');
    } catch (caught) {
      setError(String(caught?.message || 'مش عارفين نستلم الطلب'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.root}>
        <Loading />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.root}>
        <View style={{ padding: SPACE.xl }}>
          <Txt size={14} weight="semi">
            الطلب مش موجود
          </Txt>
          <Txt size={12} color={COLORS.muted} style={{ marginTop: SPACE.xs }}>
            يمكن حد تاني استلمه.
          </Txt>
        </View>
      </View>
    );
  }

  const items = order.order_items || [];
  const markers = [
    shopPoint ? { id: 'shop', lat: shopPoint.lat, lng: shopPoint.lng, type: 'pickup' } : null,
    dropPoint ? { id: 'drop', lat: dropPoint.lat, lng: dropPoint.lng, type: 'drop' } : null,
  ].filter(Boolean);

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Icon name="chevron-forward" size={22} color={COLORS.ink} />
        </Pressable>
        <Txt size={18} weight="bold" style={{ flex: 1 }}>
          تفاصيل الطلب
        </Txt>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}>
        {shopPoint && dropPoint ? (
          <View style={styles.mapWrap}>
            <LiveMap
              markers={markers}
              route={route?.points || []}
              routeEnds={false}
              fit={markers}
              height={210}
              interactive={false}
            />
            <View style={styles.routeChip}>
              <Icon name="navigate-outline" size={13} color={COLORS.bg} />
              <Txt size={11} weight="semi" color={COLORS.bg}>
                {route
                  ? `${route.km} كم على الطريق · ${route.minutes} دقيقة`
                  : fallbackKm != null
                    ? `مسافة مباشرة ${fallbackKm.toFixed(1)} كم`
                    : 'بنحسب المسافة...'}
              </Txt>
            </View>
          </View>
        ) : (
          <View style={styles.noMap}>
            <Icon name="location-outline" size={16} color={COLORS.faint} />
            <Txt size={11} color={COLORS.muted} style={{ flex: 1 }}>
              المحل أو المنطقة مش متسجل لهم موقع، فمفيش خريطة للطلب ده.
            </Txt>
          </View>
        )}

        <View style={styles.body}>
          <View style={styles.card}>
            <View style={styles.rowTop}>
              <View style={{ flex: 1 }}>
                <Txt size={16} weight="bold" numberOfLines={1}>
                  {order.providers?.name || 'المحل'}
                </Txt>
                <Txt size={11} color={COLORS.muted} style={{ marginTop: 2 }}>
                  {order.providers?.areas?.name || ''} · {formatDateTime(order.created_at)}
                </Txt>
              </View>
              <View style={styles.cashPill}>
                <Txt size={13} weight="bold" color={COLORS.bg}>
                  {Number(order.total)} ج
                </Txt>
              </View>
            </View>

            <Txt size={11} color={COLORS.muted} style={{ marginTop: SPACE.sm }}>
              المبلغ اللي هتحصّله كاش من العميل
            </Txt>
          </View>

          <View style={styles.card}>
            <Txt size={13} weight="bold" style={{ marginBottom: SPACE.sm }}>
              الطلب
            </Txt>
            {items.length === 0 ? (
              <Txt size={12} color={COLORS.muted}>
                مفيش أصناف مسجلة على الطلب
              </Txt>
            ) : (
              items.map((item) => (
                <View key={item.id} style={styles.itemRow}>
                  <Txt size={13} style={{ flex: 1 }} numberOfLines={2}>
                    {item.title}
                  </Txt>
                  <Txt size={12} color={COLORS.muted}>
                    ×{item.qty}
                  </Txt>
                  <Txt size={13} weight="semi" style={{ minWidth: 56, textAlign: 'left' }}>
                    {Number(item.price) * item.qty} ج
                  </Txt>
                </View>
              ))
            )}
            <View style={styles.totalRow}>
              <Txt size={12} color={COLORS.muted}>
                توصيل
              </Txt>
              <Txt size={12}>{Number(order.delivery_fee)} ج</Txt>
            </View>
          </View>

          <View style={styles.card}>
            <Txt size={13} weight="bold" style={{ marginBottom: SPACE.sm }}>
              التوصيل
            </Txt>
            <View style={styles.destRow}>
              <Icon name="location-sharp" size={15} color={COLORS.orange} />
              <View style={{ flex: 1 }}>
                <Txt size={13} weight="semi">
                  {order.areas?.name || 'المنطقة'}
                </Txt>
                <Txt size={12} color={COLORS.muted} style={{ marginTop: 2 }}>
                  {order.address_note || 'مفيش تفاصيل عنوان'}
                </Txt>
              </View>
            </View>
            <View style={[styles.destRow, { marginTop: SPACE.sm }]}>
              <Icon name="call" size={15} color={COLORS.muted} />
              <Txt size={12} color={COLORS.muted} style={{ flex: 1 }} dir="ltr">
                {order.providers?.phone || 'رقم المحل مش متسجل'}
              </Txt>
            </View>
          </View>

          {error ? (
            <Txt size={12} color={COLORS.danger} align="center">
              {error}
            </Txt>
          ) : null}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + SPACE.md }]}>
        <Pressable onPress={() => router.back()} style={styles.refuseBtn} testID="refuse-order">
          <Txt size={14} weight="semi" color={COLORS.muted}>
            رفض
          </Txt>
        </Pressable>
        <Pressable
          onPress={accept}
          disabled={busy}
          style={[styles.acceptBtn, busy && { opacity: 0.6 }]}
          testID="accept-order"
        >
          <Txt size={15} weight="bold" color={COLORS.bg}>
            {busy ? 'بنستلم...' : 'استلم الطلب'}
          </Txt>
        </Pressable>
      </View>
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
  mapWrap: { height: 210 },
  routeChip: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.orange,
  },
  noMap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    margin: SPACE.lg,
    padding: SPACE.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  body: { padding: SPACE.lg, gap: SPACE.md },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.lg,
  },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md },
  cashPill: {
    backgroundColor: COLORS.orange,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    paddingVertical: 5,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACE.sm,
  },
  destRow: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACE.sm },
  footer: {
    flexDirection: 'row',
    gap: SPACE.sm,
    paddingHorizontal: SPACE.lg,
    paddingTop: SPACE.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    backgroundColor: COLORS.bg,
  },
  refuseBtn: {
    width: 96,
    height: 52,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptBtn: {
    flex: 1,
    height: 52,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
