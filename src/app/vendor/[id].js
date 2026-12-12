// One shop, its own menu, and the cart bar that follows you down the page.
//
// The prices on this screen are the shop's prices, straight from its listings.
// The delivery fee is the shop's own fee. Flash adds nothing to either.

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon, { typeIcon } from '../../components/Icon';
import Photo from '../../components/Photo';
import { Empty, Loading, Stars, Txt } from '../../components/ui';
import ComplaintButton from '../../components/ComplaintButton';
import {
  getAddresses,
  getFavouriteItems,
  getProvider,
  getShopEta,
  toggleFavouriteItem,
} from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useCart } from '../../lib/cart';
import { COLORS, RADIUS, SPACE } from '../../lib/constants';

export default function VendorScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const cart = useCart();
  const { profile } = useAuth();

  const [shop, setShop] = useState(null);
  const [eta, setEta] = useState(null);

  // Shop prep plus the ride from this shop to the address the customer saved.
  // No address means no minutes: the screen shows the fee and stays quiet.
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!shop?.id || !profile?.id) return;
      try {
        const rows = await getAddresses(profile.id);
        const address = (rows || []).find((row) => row.is_default) || (rows || [])[0];
        if (!address?.area_id) return;
        const value = await getShopEta(shop.id, address.area_id);
        if (alive) setEta(value);
      } catch {
        // a missing estimate is not an error worth a message
      }
    })();
    return () => {
      alive = false;
    };
  }, [shop?.id, profile?.id]);
  const [items, setItems] = useState([]);
  const [savedItems, setSavedItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [closedTap, setClosedTap] = useState(false);

  const load = useCallback(async () => {
    try {
      // getProvider returns { provider, listings, reviews }; reading it as a bare
      // shop row left the header blank and printed 0.0 / مقفول / 0 ج.
      const detail = await getProvider(id);
      setShop(detail.provider || null);
      setItems((detail.listings || []).filter((row) => row.available));
      if (profile?.id) {
        const saved = await getFavouriteItems(profile.id).catch(() => []);
        setSavedItems((saved || []).map((row) => row.listing_id));
      }
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const inCart = (listingId) => cart.items.find((row) => row.listingId === listingId)?.qty || 0;

  // Saving an item is a toggle; the heart fills when it is saved, so the screen
  // never claims something is saved that is not.
  const toggleItem = async (item) => {
    if (!profile?.id) return;
    try {
      const result = await toggleFavouriteItem({
        userId: profile.id,
        listingId: item.id,
        providerId: shop.id,
      });
      setSavedItems((current) =>
        result.saved ? [...current, item.id] : current.filter((row) => row !== item.id),
      );
    } catch (caught) {
      setError(caught.message);
    }
  };

  const add = (item) => {
    // A shut shop takes no orders: the database refuses the insert, so letting
    // the tap fill a cart would only end in a refusal at the last step.
    if (!shop.is_open) {
      setClosedTap(true);
      return;
    }
    cart.add(
      { id: shop.id, name: shop.name, delivery_fee: shop.delivery_fee, min_order: shop.min_order },
      { listingId: item.id, title: item.title, price: item.price, image_url: item.image_url },
    );
  };

  if (loading) {
    return (
      <View style={styles.root}>
        <Loading />
      </View>
    );
  }

  if (!shop) {
    return (
      <View style={styles.root}>
        <Empty title="المحل مش موجود" hint={error || 'جرّب ترجع للرئيسية'} />
      </View>
    );
  }

  const mine = cart.shop?.id === shop.id ? cart : null;

  return (
    <View style={styles.root}>
      <ComplaintButton style={[styles.headerComplaint, { top: insets.top + SPACE.sm }]} />
      <ScrollView contentContainerStyle={{ paddingBottom: mine ? 150 : SPACE.xxl }} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Photo uri={shop.cover_url} icon={typeIcon(shop.type)} iconSize={44} style={styles.heroImage} />
          <View style={styles.heroShade} />
          <Pressable onPress={() => router.back()} style={[styles.back, { top: insets.top + SPACE.sm }]}>
            <Icon name="chevron-forward" size={20} color={COLORS.ink} />
          </Pressable>
        </View>

        <View style={styles.head}>
          <Txt size={22} weight="bold">
            {shop.name}
          </Txt>
          <View style={styles.metaRow}>
            <Stars value={shop.rating} count={shop.rating_count} />
            <View style={styles.dot} />
            <Txt size={12} color={shop.is_open ? COLORS.ok : COLORS.danger}>
              {shop.is_open ? 'فاتح' : 'مقفول'}
            </Txt>
          </View>
          {shop.bio ? (
            <Txt size={13} color={COLORS.muted} style={{ marginTop: SPACE.sm }}>
              {shop.bio}
            </Txt>
          ) : null}

          <View style={styles.facts}>
            {eta ? (
              <View style={styles.fact}>
                <Icon name="time-outline" size={15} color={COLORS.orange} />
                <Txt size={12} color={COLORS.ink}>
                  {eta.min}–{eta.max} دقيقة
                </Txt>
              </View>
            ) : null}
            <View style={styles.fact}>
              <Icon name="bicycle-outline" size={15} color={COLORS.orange} />
              <Txt size={12} color={COLORS.ink}>
                توصيل {Number(shop.delivery_fee || 0)} ج
              </Txt>
            </View>
            <View style={styles.fact}>
              <Icon name="basket-outline" size={15} color={COLORS.orange} />
              <Txt size={12} color={COLORS.ink}>
                أقل طلب {Number(shop.min_order || 0)} ج
              </Txt>
            </View>
            {shop.areas?.name ? (
              <View style={styles.fact}>
                <Icon name="location-outline" size={15} color={COLORS.orange} />
                <Txt size={12} color={COLORS.ink}>
                  {shop.areas.name}
                </Txt>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.sectionHead}>
          <Txt size={16} weight="bold">
            {shop.type === 'restaurant' ? 'المنيو' : 'اللي متاح'}
          </Txt>
          <Txt size={12} color={COLORS.muted}>
            {items.length} صنف
          </Txt>
        </View>

        {!shop.is_open ? (
          <View style={styles.closedNote}>
            <Icon name="lock-closed-outline" size={14} color={COLORS.danger} />
            <Txt size={12} color={COLORS.danger} style={{ flex: 1 }}>
              {closedTap
                ? 'المحل مقفول دلوقتي — مش بيستقبل طلبات. جرّب تاني لما يفتح.'
                : 'المحل مقفول دلوقتي — الأصناف للعرض بس.'}
            </Txt>
          </View>
        ) : null}

        {items.length === 0 ? <Empty title="مفيش حاجة معروضة لسه" hint="صاحب المحل لسه بيضيف" /> : null}

        <View style={{ paddingHorizontal: SPACE.lg, gap: SPACE.sm }}>
          {items.map((item) => {
            const qty = inCart(item.id);
            return (
              <View key={item.id} style={styles.item}>
                <Photo uri={item.image_url} icon="fast-food-outline" style={styles.itemImage} />
                <View style={{ flex: 1 }}>
                  <Txt size={14} weight="semi" numberOfLines={1}>
                    {item.title}
                  </Txt>
                  {item.description ? (
                    <Txt size={11} color={COLORS.muted} numberOfLines={2} style={{ marginTop: 2 }}>
                      {item.description}
                    </Txt>
                  ) : null}
                  <Txt size={14} weight="bold" color={COLORS.orange} style={{ marginTop: 4 }}>
                    {Number(item.price)} ج
                  </Txt>
                </View>
                <View style={styles.stepper}>
                  <Pressable
                    onPress={() => toggleItem(item)}
                    hitSlop={8}
                    accessibilityLabel="حفظ في المفضلة"
                    testID={`fav-item-${item.id}`}
                  >
                    <Icon
                      name={savedItems.includes(item.id) ? 'heart' : 'heart-outline'}
                      size={18}
                      color={savedItems.includes(item.id) ? COLORS.danger : COLORS.muted}
                    />
                  </Pressable>
                  {qty > 0 ? (
                    <>
                      <Pressable
                        onPress={() => cart.setQty(item.id, qty - 1)}
                        hitSlop={8}
                        accessibilityLabel="قلل"
                        style={styles.stepBtn}
                      >
                        <Icon name="remove" size={16} color={COLORS.bg} />
                      </Pressable>
                      <Txt size={13} weight="bold">
                        {qty}
                      </Txt>
                    </>
                  ) : null}
                  <Pressable
                    onPress={() => add(item)}
                    hitSlop={8}
                    accessibilityLabel="أضف"
                    style={[styles.stepBtn, !shop.is_open && styles.stepBtnOff]}
                  >
                    <Icon name="add" size={16} color={COLORS.bg} />
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {mine && mine.count > 0 ? (
        <View style={[styles.cartBar, { paddingBottom: insets.bottom + SPACE.md }]}>
          <Pressable onPress={() => router.push('/cart')} style={styles.cartBtn}>
            <View style={styles.cartCount}>
              <Txt size={13} weight="bold" color={COLORS.bg}>
                {mine.count}
              </Txt>
            </View>
            <Txt size={15} weight="bold" color={COLORS.bg} style={{ flex: 1 }} align="right">
              كمّل الطلب
            </Txt>
            <Txt size={15} weight="bold" color={COLORS.bg}>
              {mine.total} ج
            </Txt>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  hero: { height: 220, backgroundColor: COLORS.card },
  heroImage: { width: '100%', height: '100%' },
  heroShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10,10,11,0.25)' },
  headerComplaint: { position: 'absolute', top: 0, left: SPACE.lg, zIndex: 40 },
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
  head: { paddingHorizontal: SPACE.lg, paddingTop: SPACE.lg },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, marginTop: 6 },
  dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: COLORS.faint },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm, marginTop: SPACE.md },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingHorizontal: SPACE.md,
    paddingVertical: 6,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
    paddingTop: SPACE.xl,
    paddingBottom: SPACE.md,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.md,
  },
  itemImage: { width: 58, height: 58, borderRadius: RADIUS.sm },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  stepBtnOff: { opacity: 0.4 },
  closedNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    marginHorizontal: SPACE.lg,
    marginTop: SPACE.sm,
    padding: SPACE.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.dangerSoft,
  },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: 999,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: SPACE.lg,
    paddingTop: SPACE.md,
    backgroundColor: COLORS.bg,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
  },
  cartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    backgroundColor: COLORS.orange,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACE.lg,
    height: 54,
  },
  cartCount: {
    width: 26,
    height: 26,
    borderRadius: 999,
    backgroundColor: 'rgba(10,10,11,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
