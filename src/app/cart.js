// The cart, and the one place an order is created.
//
// What the customer sees here is the whole truth of the money: the shop's
// prices, the shop's delivery fee, the total, and the line that says the money
// is paid cash on delivery and that Flash is the platform in between, not the
// seller and not a transport company.

import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../components/Icon';
import Photo from '../components/Photo';
import { Empty, Txt } from '../components/ui';
import ComplaintButton from '../components/ComplaintButton';
import { createOrder, getAddresses, getProvider, saveAddress } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';
import { COLORS, RADIUS, SPACE } from '../lib/constants';
import { DEMO_LINE } from '../lib/legal';

export default function CartScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const cart = useCart();

  const [address, setAddress] = useState('');
  const [savedAddress, setSavedAddress] = useState(null);
  const [areaId, setAreaId] = useState(null);
  const [minOrder, setMinOrder] = useState(0);
  const [shopOpen, setShopOpen] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!cart.shop?.id) return;
    try {
      const detail = await getProvider(cart.shop.id);
      const shop = detail?.provider;
      setAreaId(shop?.area_id ?? null);
      setMinOrder(Number(shop?.min_order ?? 0));
      setShopOpen(shop?.is_open !== false);
    } catch {
      setAreaId(null);
    }
  }, [cart.shop?.id]);

  useEffect(() => {
    load();
  }, [load]);

  // The address the customer already saved is the address the order goes to.
  // Without one the order cannot be placed: a delivery with nowhere to go is
  // not a delivery.
  useEffect(() => {
    if (!profile?.id) return;
    let alive = true;
    getAddresses(profile.id)
      .then((rows) => {
        if (!alive) return;
        const fallback = (rows || []).find((row) => row.is_default) || (rows || [])[0];
        if (!fallback) return;
        setSavedAddress(fallback);
        setAddress((current) => current || fallback.address_text || '');
        if (fallback.area_id) setAreaId(fallback.area_id);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [profile?.id]);

  const short = cart.subtotal > 0 && cart.subtotal < minOrder;

  const place = async () => {
    // A silent return here is what made the button look dead on the device.
    if (sending) return;
    if (cart.items.length === 0) {
      setError('السلة فاضية');
      return;
    }
    if (!profile?.id) {
      setError('محتاجين تكون مسجّل دخول تاني علشان نبعت الطلب');
      return;
    }
    if (!shopOpen) {
      setError('المحل مقفول دلوقتي — مش بيستقبل طلبات');
      return;
    }
    if (!address.trim()) {
      setError('اكتب عنوان التوصيل الأول — من غير عنوان الطلب مش هيتوصل');
      return;
    }
    setSending(true);
    setError('');
    try {
      const order = await createOrder({
        customerId: profile.id,
        providerId: cart.shop.id,
        items: cart.items,
        areaId,
        addressNote: address.trim(),
        deliveryFee: cart.deliveryFee,
        discount: cart.discount,
        promoCode: cart.promo?.code || null,
      });
      // Remember the address he typed, so the next order prefills it instead of
      // asking again.
      if (!savedAddress) {
        saveAddress({
          userId: profile.id,
          label: 'البيت',
          areaId,
          addressText: address.trim(),
          isDefault: true,
        }).catch(() => {});
      }
      cart.clear();
      router.replace(`/order/${order.id}`);
    } catch (caught) {
      setError(caught.message);
      setSending(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <View style={styles.root}>
        <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Icon name="chevron-forward" size={22} color={COLORS.ink} />
          </Pressable>
          <Txt size={19} weight="bold">
            السلة
          </Txt>
        </View>
        <Empty
          title="السلة فاضية"
          hint="اختار حاجة من أي محل وارجع هنا"
          action={
            <Pressable onPress={() => router.replace('/')} style={styles.emptyBtn}>
              <Txt size={13} weight="semi" color={COLORS.bg}>
                المحلات
              </Txt>
            </Pressable>
          }
        />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Icon name="chevron-forward" size={22} color={COLORS.ink} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Txt size={19} weight="bold">
            السلة
          </Txt>
          <Txt size={12} color={COLORS.muted}>
            {cart.shop?.name}
          </Txt>
        </View>
        <ComplaintButton />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: SPACE.lg, paddingBottom: 190, gap: SPACE.md }}
        keyboardShouldPersistTaps="handled"
      >
        {!shopOpen ? (
          <View style={styles.closedNote}>
            <Icon name="lock-closed-outline" size={14} color={COLORS.danger} />
            <Txt size={12} color={COLORS.danger} style={{ flex: 1 }}>
              المحل مقفول دلوقتي — مش بيستقبل طلبات. جرّب تاني لما يفتح.
            </Txt>
          </View>
        ) : null}

        <View style={styles.card}>
          {cart.items.map((row, index) => (
            <View key={row.listingId}>
              {index > 0 ? <View style={styles.divider} /> : null}
              <View style={styles.line}>
                <Photo uri={row.image_url} icon="fast-food-outline" style={styles.lineImage} />
                <View style={{ flex: 1 }}>
                  <Txt size={14} weight="semi" numberOfLines={1}>
                    {row.title}
                  </Txt>
                  <Txt size={13} weight="bold" color={COLORS.orange} style={{ marginTop: 3 }}>
                    {Number(row.price) * row.qty} ج
                  </Txt>
                </View>
                <View style={styles.stepper}>
                  <Pressable
                    onPress={() => cart.setQty(row.listingId, row.qty - 1)}
                    hitSlop={8}
                    accessibilityLabel="قلل"
                    style={styles.stepBtn}
                  >
                    <Icon name="remove" size={15} color={COLORS.bg} />
                  </Pressable>
                  <Txt size={13} weight="bold">
                    {row.qty}
                  </Txt>
                  <Pressable
                    onPress={() => cart.setQty(row.listingId, row.qty + 1)}
                    hitSlop={8}
                    accessibilityLabel="أضف"
                    style={styles.stepBtn}
                  >
                    <Icon name="add" size={15} color={COLORS.bg} />
                  </Pressable>
                </View>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Txt size={13} weight="semi">
            العنوان
          </Txt>
          <TextInput
            value={address}
            onChangeText={setAddress}
            placeholder="اسم الشارع، رقم العمارة، الدور، علامة مميزة"
            placeholderTextColor={COLORS.faint}
            multiline
            style={styles.input}
            textAlign="right"
            testID="cart-address"
          />
          {savedAddress && address === (savedAddress.address_text || '') ? (
            <Txt size={11} color={COLORS.ok}>
              بنوصّل على العنوان المحفوظ: {savedAddress.label}
            </Txt>
          ) : null}
          {!address.trim() ? (
            <Txt size={11} color={COLORS.danger}>
              العنوان مطلوب قبل تأكيد الطلب
            </Txt>
          ) : null}
        </View>

        <View style={styles.card}>
          <View style={styles.sumRow}>
            <Txt size={13} color={COLORS.muted}>
              قيمة الطلب
            </Txt>
            <Txt size={13} weight="semi">
              {cart.subtotal} ج
            </Txt>
          </View>
          <View style={[styles.sumRow, { marginTop: SPACE.sm }]}>
            <Txt size={13} color={COLORS.muted}>
              التوصيل
            </Txt>
            <Txt size={13} weight="semi">
              {cart.deliveryFee} ج
            </Txt>
          </View>
          {cart.discount > 0 ? (
            <>
              <View style={styles.divider} />
              <View style={styles.sumRow}>
                <Txt size={13} color={COLORS.ok}>
                  خصم {cart.promo?.code}
                </Txt>
                <Txt size={13} weight="semi" color={COLORS.ok}>
                  -{cart.discount} ج
                </Txt>
              </View>
            </>
          ) : null}
          <View style={styles.divider} />
          <View style={styles.sumRow}>
            <Txt size={15} weight="bold">
              الإجمالي
            </Txt>
            <Txt size={16} weight="bold" color={COLORS.orange}>
              {cart.total} ج
            </Txt>
          </View>
          <View style={styles.cashRow}>
            <Icon name="cash-outline" size={15} color={COLORS.ok} />
            <Txt size={12} color={COLORS.ok}>
              هتدفع كاش للطيار لما يوصلك
            </Txt>
          </View>
        </View>

        <Pressable onPress={() => router.push('/offers')} style={styles.promoLink}>
          <Icon name="pricetag-outline" size={15} color={COLORS.orange} />
          <Txt size={12} weight="semi" color={COLORS.orange} style={{ flex: 1 }}>
            {cart.promo ? `كود ${cart.promo.code} متطبق` : 'عندك كود خصم؟'}
          </Txt>
          <Icon name="chevron-back" size={14} color={COLORS.faint} />
        </Pressable>

        <View style={styles.legal}>
          <Icon name="information-circle-outline" size={15} color={COLORS.muted} />
          <Txt size={11} color={COLORS.muted} style={{ flex: 1, lineHeight: 18 }}>
            {DEMO_LINE}
          </Txt>
        </View>

        {short ? (
          <Txt size={12} color={COLORS.warn} align="center">
            أقل طلب من المحل ده {minOrder} ج
          </Txt>
        ) : null}
        {error ? (
          <Txt size={12} color={COLORS.danger} align="center">
            {error}
          </Txt>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + SPACE.md }]}>
        <Pressable
          onPress={place}
          disabled={sending || short || !address.trim()}
          accessibilityRole="button"
          accessibilityLabel="تأكيد الطلب"
          testID="place-order"
          style={[styles.primary, (sending || short || !address.trim()) && { opacity: 0.5 }]}
        >
          <Txt size={15} weight="bold" color={COLORS.bg}>
            {sending ? 'بنبعت الطلب...' : `أكّد الطلب · ${cart.total} ج`}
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
  closedNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    padding: SPACE.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.dangerSoft,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.lg,
  },
  line: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md },
  lineImage: { width: 44, height: 44, borderRadius: RADIUS.sm },
  divider: { height: 1, backgroundColor: COLORS.line, marginVertical: SPACE.md },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  stepBtn: {
    width: 26,
    height: 26,
    borderRadius: 999,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    marginTop: SPACE.sm,
    minHeight: 64,
    color: COLORS.ink,
    fontFamily: 'Rubik-Regular',
    fontSize: 13,
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.md,
    textAlignVertical: 'top',
  },
  sumRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cashRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: SPACE.md },
  promoLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    padding: SPACE.md,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.card,
  },
  legal: {
    flexDirection: 'row',
    gap: SPACE.sm,
    alignItems: 'flex-start',
    backgroundColor: COLORS.raised,
    borderRadius: RADIUS.sm,
    padding: SPACE.md,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.bg,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    paddingHorizontal: SPACE.lg,
    paddingTop: SPACE.md,
  },
  primary: {
    backgroundColor: COLORS.orange,
    borderRadius: RADIUS.md,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.sm,
  },
});
