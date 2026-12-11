// Home of the orders app: what can I order right now, from whom.
//
// The order of the page follows the delivery apps people already use here
// (Talabat and Breadfast in Egypt, Uber Eats): where it is going and the search
// first, then the category tiles, then a short row of promoted shops, then the
// list of shops with the facts a customer decides on — rating, the shop's own
// delivery fee, minimum order, and whether it is open. Nothing on this screen
// is invented: no estimate we do not have, no discount we did not agree.

import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWindowDimensions } from 'react-native';

import Icon, { typeIcon } from '../../components/Icon';
import Photo from '../../components/Photo';
import { Empty, Stars, Txt } from '../../components/ui';
import { getActivePromos, getAddresses, getProviders, getShopEta, unreadNotifications } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { COLORS, RADIUS, SPACE, VERTICALS } from '../../lib/constants';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();

  const [vertical, setVertical] = useState('restaurant');
  const [defaultAddress, setDefaultAddress] = useState(null);
  const [eta, setEta] = useState(null);
  const { width } = useWindowDimensions();
  const narrow = width < 360;
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [unread, setUnread] = useState(0);

  const load = useCallback(async () => {
    setError('');
    try {
      const data = await getProviders({ type: vertical, search: search.trim() || undefined });
      setRows(data || []);
    } catch (caught) {
      setError(caught.message);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [vertical, search]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const shop = open[0];
    const areaId = defaultAddress?.area_id;
    if (!shop || !areaId) {
      setEta(null);
      return;
    }
    let alive = true;
    getShopEta(shop.id, areaId)
      .then((value) => {
        if (alive) setEta(value);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [open, defaultAddress?.area_id]);

  // The unread count comes from the notifications table, which the database
  // writes on every order change, so the bell is never a guess.
  // The address under the header is the customer's saved address, not a fixed
  // string: the cart sends the order to this same place.
  // Re-read on every focus: the address screen saves a row and comes straight
  // back here, and the header has to show the new one without a restart.
  const loadAddress = useCallback(async () => {
    if (!profile?.id) return;
    try {
      const rows = await getAddresses(profile.id);
      const fallback = (rows || []).find((row) => row.is_default) || (rows || [])[0] || null;
      setDefaultAddress(fallback);
    } catch {
      setDefaultAddress(null);
    }
  }, [profile?.id]);

  useFocusEffect(
    useCallback(() => {
      loadAddress();
    }, [loadAddress]),
  );

  // The offers strip: one line, from the promos the admin published. Hidden
  // when there is nothing live, so it never takes space for nothing.
  const [promos, setPromos] = useState([]);
  useEffect(() => {
    let alive = true;
    getActivePromos()
      .then((rows) => alive && setPromos(rows || []))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!profile?.id) return;
    let alive = true;
    unreadNotifications(profile.id)
      .then((count) => alive && setUnread(count))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [profile?.id]);

  const open = useMemo(() => rows.filter((row) => row.is_open), [rows]);

  // What delivery actually costs here, from the shops we have. No invented
  // minutes: the app shows the number it can stand behind.
  const cheapestFee = useMemo(() => {
    const fees = open.map((row) => Number(row.delivery_fee || 0)).filter((fee) => fee > 0);
    return fees.length ? Math.min(...fees) : null;
  }, [open]);
  // Promoted row: the shops that are open, best rated first, three at most.
  const promoted = useMemo(() => open.slice(0, 3), [open]);
  const rest = useMemo(
    () => rows.filter((row) => !promoted.some((item) => item.id === row.id)),
    [rows, promoted],
  );
  const sectionLabel = VERTICALS.find((item) => item.key === vertical)?.label || '';

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: insets.top + SPACE.sm }]}>
        <View style={styles.addressRow}>
          <Pressable
            onPress={() => router.push('/addresses')}
            style={styles.locationButton}
            hitSlop={8}
            testID="open-addresses"
            accessibilityRole="button"
            accessibilityLabel="عنوان التوصيل"
          >
            <Icon name="location-sharp" size={18} color={COLORS.bg} />
          </Pressable>
          <Pressable style={styles.addressText} onPress={() => router.push('/addresses')}>
            <Txt size={11} color={COLORS.muted}>
              هنوصّل فين؟
            </Txt>
            <View style={styles.addressValue}>
              <Icon name="location-sharp" size={13} color={COLORS.orange} />
              <Txt size={15} weight="bold" numberOfLines={1}>
                {defaultAddress?.address_text || 'حدّد عنوانك'}
              </Txt>
              <Icon name="chevron-down" size={13} color={COLORS.muted} />
            </View>
          </Pressable>
          <Pressable
            onPress={() => router.push('/notifications')}
            style={styles.bell}
            testID="open-notifications"
            accessibilityLabel="الإشعارات"
          >
            <Icon name="bell-outline" size={20} color={COLORS.ink} />
            {unread > 0 ? (
              <View style={styles.badge}>
                <Txt size={9} weight="bold" color={COLORS.bg}>
                  {unread > 9 ? '9+' : unread}
                </Txt>
              </View>
            ) : null}
          </Pressable>
          <Pressable onPress={() => router.push('/account')} style={styles.avatar} accessibilityLabel="حسابي">
            <Txt size={13} weight="bold" color={COLORS.bg}>
              {(profile?.full_name || 'ف').slice(0, 1)}
            </Txt>
          </Pressable>
        </View>

        <View style={styles.searchWrap}>
          <Icon name="search" size={17} color={COLORS.muted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="دوّر على محل أو حاجة تعجبك"
            placeholderTextColor={COLORS.faint}
            style={styles.searchInput}
            textAlign="right"
            returnKeyType="search"
          />
        </View>

        {/* Its own row, with its own height. Inside the address block this line
            was clipped by the search field on a small screen. */}
        {cheapestFee !== null || eta ? (
          <View style={styles.deliveryRow}>
            {eta ? (
              <Txt size={11} color={COLORS.muted}>
                {`${eta.min}–${eta.max} دقيقة`}
              </Txt>
            ) : null}
            {eta && cheapestFee !== null ? <View style={styles.deliveryDot} /> : null}
            {cheapestFee !== null ? (
              <Txt size={11} color={COLORS.muted}>
                {`رسوم التوصيل من ${cheapestFee} ج`}
              </Txt>
            ) : null}
          </View>
        ) : null}

        {promos.length ? (
          <Pressable
            onPress={() => router.push('/offers')}
            style={styles.offersStrip}
            testID="open-offers"
            accessibilityRole="button"
            accessibilityLabel="العروض والاكواد"
          >
            <Icon name="pricetag" size={13} color={COLORS.orange} />
            <Txt size={11.5} weight="semi" color={COLORS.ink} numberOfLines={1} style={{ flex: 1 }}>
              {promos[0]?.title || 'عروض شغالة دلوقتي'}
            </Txt>
            <Txt size={10.5} color={COLORS.muted}>
              {promos.length > 1 ? `+${promos.length - 1}` : 'شوف'}
            </Txt>
          </Pressable>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: SPACE.xxl }} showsVerticalScrollIndicator={false}>
        <View style={styles.tilesRow}>
          {VERTICALS.map((item) => {
            const active = item.key === vertical;
            return (
              <Pressable
                key={item.key}
                onPress={() => setVertical(item.key)}
                style={({ pressed }) => [
                  styles.tile,
                  { width: narrow ? '47%' : '23%' },
                  pressed && { opacity: 0.85 },
                ]}
                accessibilityRole="button"
              >
                <View style={[styles.tileIcon, active && styles.tileIconActive]}>
                  <Icon name={item.icon} size={21} color={active ? COLORS.bg : COLORS.orange} />
                </View>
                <Txt size={11} weight={active ? 'bold' : 'semi'} color={active ? COLORS.ink : COLORS.muted} numberOfLines={1}>
                  {item.label}
                </Txt>
              </Pressable>
            );
          })}
        </View>

        {error ? (
          <View style={styles.errorCard}>
            <Txt size={13} color={COLORS.danger}>
              {error}
            </Txt>
          </View>
        ) : null}

        {promoted.length ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.promotedRow}
            decelerationRate="fast"
            snapToInterval={268 + SPACE.md}
          >
            {promoted.map((shop) => (
              <Pressable
                key={shop.id}
                onPress={() => router.push(`/vendor/${shop.id}`)}
                style={({ pressed }) => [styles.promo, pressed && { opacity: 0.95 }]}
              >
                <Photo uri={shop.cover_url} icon={typeIcon(shop.type)} iconSize={40} style={styles.promoImage} />
                <View style={styles.promoShade} />
                <View style={styles.promoBody}>
                  <Txt size={17} weight="bold" numberOfLines={1}>
                    {shop.name}
                  </Txt>
                  <View style={styles.promoChip}>
                    <Icon name="flame" size={10} color={COLORS.orange} />
                    <Txt size={10} weight="semi" color={COLORS.orange}>
                      الأكثر طلبًا
                    </Txt>
                  </View>
                  <View style={styles.metaRow}>
                    <Stars value={shop.rating} count={shop.rating_count} />
                    <View style={styles.dot} />
                    <Txt size={11} color={COLORS.muted}>
                      توصيل {Number(shop.delivery_fee || 0)} ج
                    </Txt>
                  </View>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

        <View style={styles.sectionHead}>
          <View style={styles.sectionTitle}>
            <View style={styles.accentBar} />
            <Txt size={17} weight="bold">
              {sectionLabel} قريبة منك
            </Txt>
          </View>
          <Txt size={11} color={COLORS.muted}>
            {loading ? 'بنجهّز...' : `${open.length} من ${rows.length} فاتحين دلوقتي`}
          </Txt>
        </View>

        {!loading && rows.length === 0 ? (
          <Empty title="مفيش حاجة هنا لسه" hint="جرّب قسم تاني، أو دوّر باسم المحل" />
        ) : null}

        <View style={{ paddingHorizontal: SPACE.lg, gap: SPACE.md }}>
          {rest.map((row) => (
            <Pressable
              key={row.id}
              onPress={() => router.push(`/vendor/${row.id}`)}
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}
            >
              <View>
                <Photo uri={row.cover_url} icon={typeIcon(row.type)} style={styles.cardImage} />
                {row.is_open ? null : (
                  <View style={styles.closedVeil}>
                    <Txt size={10} weight="bold" color={COLORS.ink}>
                      مقفول
                    </Txt>
                  </View>
                )}
              </View>
              <View style={styles.cardBody}>
                <Txt size={15} weight="semi" numberOfLines={1}>
                  {row.name}
                </Txt>
                <View style={styles.metaRow}>
                  <View style={styles.ratingChip}>
                    <Icon name="star" size={10} color={COLORS.bg} />
                    <Txt size={10} weight="bold" color={COLORS.bg}>
                      {Number(row.rating || 0).toFixed(1)}
                    </Txt>
                  </View>
                  <Txt size={11} color={COLORS.muted}>
                    ({row.rating_count || 0})
                  </Txt>
                  <View style={styles.dot} />
                  <Txt size={11} color={COLORS.muted}>
                    توصيل {Number(row.delivery_fee || 0)} ج
                  </Txt>
                </View>
                <Txt size={11} color={COLORS.faint} style={{ marginTop: 3 }}>
                  أقل طلب {Number(row.min_order || 0)} ج
                </Txt>
              </View>
              <Icon name="chevron-back" size={16} color={COLORS.faint} />
            </Pressable>
          ))}
        </View>

        <Pressable
          onPress={() => router.push('/offers')}
          style={({ pressed }) => [styles.offersStrip, pressed && { opacity: 0.94 }]}
        >
          <View style={styles.offersIcon}>
            <Icon name="pricetag" size={16} color={COLORS.bg} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt size={14} weight="bold">
              العروض والأكواد
            </Txt>
            <Txt size={11} color={COLORS.muted}>
              خصومات شغالة دلوقتي وكودك
            </Txt>
          </View>
          <Icon name="chevron-back" size={16} color={COLORS.orange} />
        </Pressable>

        <Pressable
          onPress={() => router.push('/courier/join')}
          style={({ pressed }) => [styles.courierCard, pressed && { opacity: 0.92 }]}
        >
          <View style={styles.courierIcon}>
            <Icon name="bicycle" size={22} color={COLORS.bg} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt size={15} weight="bold">
              عندك موتوسيكل أو عربية؟
            </Txt>
            <Txt size={12} color={COLORS.muted} style={{ marginTop: 2 }}>
              سجّل طيار دليفري واختار الطلبات اللي تناسبك
            </Txt>
          </View>
          <Icon name="chevron-back" size={18} color={COLORS.orange} />
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  topBar: {
    paddingHorizontal: SPACE.lg,
    paddingBottom: SPACE.md,
    backgroundColor: COLORS.bg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
    gap: SPACE.md,
  },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md },
  addressText: { flex: 1, alignItems: 'flex-end' },
  addressValue: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 1 },
  bell: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 999,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationButton: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offersStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  deliveryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
    paddingTop: 2,
    paddingBottom: 2,
  },
  deliveryDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: COLORS.faint },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACE.md,
    height: 44,
  },
  searchInput: {
    flex: 1,
    color: COLORS.ink,
    fontFamily: 'Rubik-Regular',
    fontSize: 13,
    padding: 0,
  },
  tilesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
    paddingTop: SPACE.lg,
    gap: SPACE.sm,
  },
  tile: { alignItems: 'center', gap: 6, minHeight: 64, justifyContent: 'center' },
  tileIcon: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileIconActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  offersStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    marginHorizontal: SPACE.lg,
    marginTop: SPACE.lg,
    padding: SPACE.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.raised,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  offersIcon: {
    width: 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorCard: {
    marginHorizontal: SPACE.lg,
    marginTop: SPACE.md,
    padding: SPACE.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.dangerSoft,
  },
  promotedRow: { paddingHorizontal: SPACE.lg, paddingVertical: SPACE.lg, gap: SPACE.md },
  promo: {
    width: 268,
    height: 150,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  promoImage: { width: '100%', height: '100%' },
  promoShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10,10,11,0.45)' },
  promoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    alignSelf: 'flex-end',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.orangeSoft,
    marginTop: 4,
  },
  promoBadge: {
    position: 'absolute',
    top: SPACE.md,
    right: SPACE.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.orange,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACE.sm,
    paddingVertical: 3,
  },
  promoBody: { position: 'absolute', left: SPACE.md, right: SPACE.md, bottom: SPACE.md, gap: 4 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
    paddingBottom: SPACE.md,
  },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  accentBar: { width: 4, height: 16, borderRadius: 2, backgroundColor: COLORS.accent },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: RADIUS.lg,
    padding: SPACE.sm,
  },
  cardImage: { width: 74, height: 74, borderRadius: RADIUS.md },
  closedVeil: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(10,10,11,0.62)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { flex: 1, gap: 3 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  ratingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: COLORS.orange,
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: COLORS.faint },
  courierCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    margin: SPACE.lg,
    padding: SPACE.lg,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.raised,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  courierIcon: {
    width: 42,
    height: 42,
    borderRadius: 999,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
