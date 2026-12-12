// One order, watched live: where the courier is, what state the order is in,
// and what was ordered. The map only draws points the database actually has —
// the shop's area and the courier's last reported position — and says so in
// words when there is nothing to draw yet.

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../../components/Icon';
import LiveMap from '../../components/LiveMap';
import { Loading, Txt } from '../../components/ui';
import ComplaintButton from '../../components/ComplaintButton';
import { cancelOrder, customerConfirmOrder, customerDisputeOrder, getCourierPublic, getDriverLocation, getOrderEta, getOrderFull } from '../../lib/api';
import { COLORS, ORDER_STATUS_LABEL, ORDER_STEPS, RADIUS, SPACE } from '../../lib/constants';
import { formatDateTime } from '../../lib/format';

const LINE = {
  placed: 'طلبك وصل للمحل، ومستني يقبله',
  accepted: 'المحل استلم طلبك وبيجهزه',
  preparing: 'بيتجهز دلوقتي',
  on_the_way: 'الطلب في الطريق إليك',
  delivered: 'الطلب وصل. بالهنا والشفا',
  confirmed: 'استلمت الطلب ودفعت كاش. الإيصال في طلباتي',
  cancelled: 'الطلب اتلغى',
};

export default function OrderScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [order, setOrder] = useState(null);
  const [courier, setCourier] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [disputeReason, setDisputeReason] = useState('');
  const [courierPoint, setCourierPoint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [eta, setEta] = useState(null);

  useEffect(() => {
    let alive = true;
    getOrderEta(id)
      .then((value) => {
        if (alive) setEta(value);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [id]);

  const load = useCallback(async () => {
    try {
      const row = await getOrderFull(id);
      setOrder(row || null);
      if (row?.courier_id) {
        const [person, location] = await Promise.all([
          getCourierPublic(row.courier_id),
          getDriverLocation(row.courier_id).catch(() => null),
        ]);
        setCourier(person || null);
        if (location?.lat && location?.lng) setCourierPoint({ lat: location.lat, lng: location.lng });
      }
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 7000);
    return () => clearInterval(timer);
  }, [load]);

  const shopPoint = useMemo(() => {
    const area = order?.areas;
    return area?.lat && area?.lng ? { lat: area.lat, lng: area.lng } : null;
  }, [order?.areas]);

  const markers = useMemo(() => {
    const list = [];
    if (shopPoint) list.push({ id: 'shop', lat: shopPoint.lat, lng: shopPoint.lng, type: 'pickup', label: order?.providers?.name });
    if (courierPoint) list.push({ id: 'courier', lat: courierPoint.lat, lng: courierPoint.lng, type: 'driver', label: courier?.name || 'الطيار' });
    return list;
  }, [shopPoint, courierPoint, order?.providers?.name, courier?.name]);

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
        <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
          <Pressable onPress={() => router.replace('/orders')} hitSlop={12}>
            <Icon name="chevron-forward" size={22} color={COLORS.ink} />
          </Pressable>
          <Txt size={19} weight="bold">
            الطلب
          </Txt>
        </View>
        <Txt size={13} color={COLORS.muted} align="center" style={{ marginTop: SPACE.xl }}>
          {error || 'الطلب مش موجود'}
        </Txt>
      </View>
    );
  }

  // 'confirmed' is past the last step, not off the scale: the stepper has no
  // confirmed row, so findIndex answered -1 and every dot came out empty on a
  // finished order.
  const stepIndex = ORDER_STEPS.findIndex((step) => step.status === order.status);
  const lastStep = ORDER_STEPS.length - 1;
  const progress = order.status === 'confirmed' ? lastStep : stepIndex;
  const active = ['placed', 'accepted', 'preparing', 'on_the_way'].includes(order.status);

  return (
    <View style={styles.root}>
      <ComplaintButton />
      <ScrollView contentContainerStyle={{ paddingBottom: SPACE.xxl }} showsVerticalScrollIndicator={false}>
        <View style={{ height: 300, backgroundColor: COLORS.mapBg }}>
          {markers.length ? (
            <LiveMap
              height={300}
              markers={markers}
              fit={markers}
              center={courierPoint || shopPoint || { lat: 31.2049412, lng: 30.5487811 }}
              zoom={15}
              interactive={false}
              style={styles.map}
            />
          ) : (
            <View style={styles.mapEmpty}>
              <Icon name="map-outline" size={26} color={COLORS.faint} />
              <Txt size={12} color={COLORS.muted} align="center" style={{ marginTop: 8 }}>
                الخريطة هتظهر لما الطيار ياخد الطلب ويبعت موقعه
              </Txt>
            </View>
          )}

          <Pressable onPress={() => router.replace('/orders')} style={[styles.back, { top: insets.top + SPACE.sm }]}>
            <Icon name="chevron-forward" size={20} color={COLORS.ink} />
          </Pressable>

          <View style={styles.statePill}>
            <View style={[styles.dotLive, { backgroundColor: active ? COLORS.ok : COLORS.faint }]} />
            <Txt size={12} weight="semi">
              {ORDER_STATUS_LABEL[order.status] || order.status}
            </Txt>
          </View>
        </View>

        <View style={{ padding: SPACE.lg, gap: SPACE.md }}>
          <View>
            <Txt size={19} weight="bold">
              {LINE[order.status] || ''}
            </Txt>
            <Txt size={12} color={COLORS.muted} style={{ marginTop: 4 }}>
              {order.providers?.name} · {formatDateTime(order.created_at)}
            </Txt>
            {eta ? (
              <Txt size={12} weight="semi" color={COLORS.ok} style={{ marginTop: 4 }} testID="order-eta">
                {eta.min}–{eta.max} دقيقة · {eta.km} كم
              </Txt>
            ) : null}
          </View>

          <View style={styles.card}>
            {ORDER_STEPS.map((step, index) => {
              const passed = progress >= index && order.status !== 'cancelled';
              const current = index === progress && order.status !== 'cancelled';
              return (
                <View key={step.status} style={styles.stepRow}>
                  {/* The connector lives inside the dot's own column, so it can
                      only ever sit under the dot. Absolutely positioned, it
                      floated to the side of the card instead. */}
                  <View style={styles.stepGutter}>
                    <View style={[styles.stepDot, passed && styles.stepDotDone, current && styles.stepDotCurrent]}>
                      {passed && !current ? <Icon name="checkmark" size={11} color={COLORS.bg} /> : null}
                      {current ? <View style={styles.stepDotLive} /> : null}
                    </View>
                    {index < ORDER_STEPS.length - 1 ? (
                      <View style={[styles.stepLine, progress > index && styles.stepLineDone]} />
                    ) : null}
                  </View>
                  <Txt
                    size={current ? 14 : 13}
                    weight={current ? 'bold' : passed ? 'semi' : 'regular'}
                    color={current ? COLORS.orange : passed ? COLORS.ink : COLORS.faint}
                    style={styles.stepLabel}
                  >
                    {step.label}
                  </Txt>
                </View>
              );
            })}
          </View>

          {courier ? (
            <View style={styles.card}>
              <View style={styles.courierRow}>
                <View style={styles.courierAvatar}>
                  <Icon name="bicycle" size={18} color={COLORS.bg} />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt size={14} weight="semi">
                    {courier.name}
                  </Txt>
                  <Txt size={11} color={COLORS.muted} style={{ marginTop: 2 }}>
                    طيار التوصيل
                  </Txt>
                </View>
                {courier.phone ? (
                  <Pressable
                    onPress={() => Linking.openURL(`tel:${courier.phone}`).catch(() => {})}
                    style={styles.callBtn}
                  >
                    <Icon name="call" size={16} color={COLORS.bg} />
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}

          <View style={styles.card}>
            <Txt size={14} weight="semi">
              الطلب
            </Txt>
            <View style={{ marginTop: SPACE.sm, gap: SPACE.sm }}>
              {(order.order_items || []).map((item, index) => (
                <View key={`${item.title}-${index}`} style={styles.itemRow}>
                  <Txt size={13} color={COLORS.muted}>
                    {item.qty} × {item.title}
                  </Txt>
                  <Txt size={13} weight="semi">
                    {Number(item.price) * item.qty} ج
                  </Txt>
                </View>
              ))}
            </View>
            <View style={styles.divider} />
            <View style={styles.itemRow}>
              <Txt size={12} color={COLORS.muted}>
                توصيل
              </Txt>
              <Txt size={12} weight="semi">
                {Number(order.delivery_fee)} ج
              </Txt>
            </View>
            <View style={[styles.itemRow, { marginTop: SPACE.sm }]}>
              <Txt size={15} weight="bold">
                الإجمالي كاش
              </Txt>
              <Txt size={16} weight="bold" color={COLORS.orange}>
                {Number(order.total)} ج
              </Txt>
            </View>
            {order.address_note ? (
              <Txt size={12} color={COLORS.muted} style={{ marginTop: SPACE.md }}>
                العنوان: {order.address_note}
              </Txt>
            ) : null}
          </View>

          <Pressable
            onPress={() => router.push(`/conversation/${order.provider_id}?orderId=${order.id}`)}
            testID="order-chat"
            style={styles.problemLink}
          >
            <Icon name="chat-outline" size={14} color={COLORS.orange} />
            <Txt size={12} color={COLORS.orange}>
              كلّم المحل
            </Txt>
          </Pressable>

          <Pressable
            onPress={() => router.push(`/complaints?screen=${encodeURIComponent(`/order/${order.id}`)}`)}
            testID="order-complaint"
            style={styles.problemLink}
          >
            <Icon name="warning-outline" size={14} color={COLORS.danger} />
            <Txt size={12} color={COLORS.danger}>
              مشكلة في الطلب؟
            </Txt>
          </Pressable>

          {/* The customer's answer to the courier's "delivered": the only thing
              that closes the order now. */}
          {order.status === 'awaiting_confirmation' ? (
            <View style={styles.confirmBox}>
              <Txt size={15} weight="bold">
                استلمت الطلب؟
              </Txt>
              <Txt size={11} color={COLORS.muted} style={{ marginTop: 2 }}>
                الطيار قال إنه سلّم. أكّد لو وصل، أو ارفض لو فيه مشكلة واكتب السبب.
              </Txt>
              <View style={styles.confirmRow}>
                <Pressable
                  onPress={async () => {
                    try {
                      await customerConfirmOrder(order.id);
                    } catch (caught) {
                      setError(caught.message);
                    }
                    load();
                  }}
                  style={[styles.confirmBtn, { backgroundColor: COLORS.ok }]}
                >
                  <Txt size={13} weight="bold" color={COLORS.bg}>
                    أيوه وصل
                  </Txt>
                </Pressable>
                <Pressable
                  onPress={async () => {
                    try {
                      await customerDisputeOrder(order.id, disputeReason.trim());
                    } catch (caught) {
                      setError(caught.message);
                    }
                    load();
                  }}
                  style={[styles.confirmBtn, { backgroundColor: COLORS.dangerSoft }]}
                >
                  <Txt size={13} weight="bold" color={COLORS.danger}>
                    ماجاش / فيه مشكلة
                  </Txt>
                </Pressable>
              </View>
              <TextInput
                value={disputeReason}
                onChangeText={setDisputeReason}
                placeholder="اكتب المشكلة (اختياري)"
                placeholderTextColor={COLORS.faint}
                style={styles.reasonInput}
                textAlign="right"
              />
            </View>
          ) : null}

          {/* Cancelling is allowed only before a courier takes the order; the
              database refuses after that, and the screen says why. */}
          {['placed', 'accepted'].includes(order.status) && !order.courier_id ? (
            <Pressable
              onPress={async () => {
                try {
                  await cancelOrder(order.id, cancelReason.trim());
                } catch (caught) {
                  setError(caught.message);
                }
                load();
              }}
              style={styles.cancel}
            >
              <Txt size={13} weight="semi" color={COLORS.danger}>
                إلغاء الطلب
              </Txt>
            </Pressable>
          ) : null}

          {order.courier_id && ['placed', 'accepted', 'on_the_way'].includes(order.status) ? (
            <Txt size={11} color={COLORS.muted} align="center" style={{ marginTop: SPACE.md }}>
              الطيار استلم الطلب — الإلغاء مقفول بعد كده. لو فيه مشكلة كلّم الدعم.
            </Txt>
          ) : null}

          {['delivered', 'confirmed'].includes(order.status) ? (
            <>
              <Pressable onPress={() => router.push(`/review/${order.id}`)} style={styles.reviewBtn}>
                <Icon name="star" size={16} color={COLORS.bg} />
                <Txt size={13} weight="bold" color={COLORS.bg}>
                  قيّم الطلب
                </Txt>
              </Pressable>
              {/* The paper stays reachable: a customer comes back for it weeks
                  later without rating again. */}
              <Pressable
                onPress={() => router.push(`/receipt/${order.id}`)}
                style={styles.receiptBtn}
                testID="open-receipt"
              >
                <Icon name="receipt-outline" size={15} color={COLORS.orange} />
                <Txt size={12} weight="semi" color={COLORS.orange}>
                  الفاتورة
                </Txt>
              </Pressable>
            </>
          ) : null}

          {order.status === 'disputed' ? (
            <Txt size={12} color={COLORS.warn} align="center" style={{ marginTop: SPACE.md }}>
              الطلب في مراجعة مع فريق فلاش
            </Txt>
          ) : null}

          {error ? (
            <Txt size={12} color={COLORS.danger} align="center" style={{ marginTop: SPACE.sm }}>
              {error}
            </Txt>
          ) : null}
        </View>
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
  map: { width: '100%', height: '100%' },
  mapEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: SPACE.xxl },
  back: {
    position: 'absolute',
    right: SPACE.lg,
    width: 38,
    height: 38,
    borderRadius: 999,
    backgroundColor: 'rgba(10,10,11,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statePill: {
    position: 'absolute',
    left: SPACE.lg,
    bottom: SPACE.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(10,10,11,0.82)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACE.md,
    paddingVertical: 7,
  },
  dotLive: { width: 7, height: 7, borderRadius: 4 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.lg,
  },
  problemLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.dangerSoft,
  },
  stepRow: { flexDirection: 'row', alignItems: 'stretch', gap: SPACE.md, minHeight: 40 },
  stepGutter: { width: 22, alignItems: 'center' },
  stepLabel: { flex: 1, paddingVertical: 10 },
  stepDot: {
    width: 18,
    height: 18,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotDone: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  stepDotCurrent: { backgroundColor: COLORS.orangeSoft, borderColor: COLORS.orange, borderWidth: 2 },
  stepDotLive: { width: 7, height: 7, borderRadius: 999, backgroundColor: COLORS.orange },
  stepLine: { width: 2, flex: 1, minHeight: 14, backgroundColor: COLORS.line },
  stepLineDone: { backgroundColor: COLORS.orange },
  courierRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md },
  courierAvatar: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callBtn: {
    width: 36,
    height: 36,
    borderRadius: 999,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  divider: { height: 1, backgroundColor: COLORS.line, marginVertical: SPACE.md },
  confirmBox: {
    marginTop: SPACE.md,
    padding: SPACE.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.raised,
    borderWidth: 1,
    borderColor: COLORS.line,
    gap: SPACE.sm,
  },
  confirmRow: { flexDirection: 'row', gap: SPACE.sm, marginTop: SPACE.sm },
  confirmBtn: { flex: 1, height: 44, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
  reasonInput: {
    marginTop: SPACE.sm,
    height: 40,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.bg,
    color: COLORS.ink,
    fontFamily: 'Rubik-Regular',
    fontSize: 12,
    paddingHorizontal: SPACE.sm,
  },
  receiptBtn: {
    marginTop: SPACE.sm,
    height: 42,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  reviewBtn: {
    marginTop: SPACE.md,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.sm,
  },
  cancel: { alignItems: 'center', paddingVertical: SPACE.md },
});
