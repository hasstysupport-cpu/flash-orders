// Offers: the banners the admin publishes, and the codes a seller or the
// platform issues. A code is checked against the database before it is shown as
// a saving, and it only ever discounts the order it was issued for.

import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../../components/Icon';
import Photo from '../../components/Photo';
import { Empty, Txt } from '../../components/ui';
import ComplaintButton from '../../components/ComplaintButton';
import { findPromoCode, getActivePromos } from '../../lib/api';
import { useCart } from '../../lib/cart';
import { COLORS, RADIUS, SPACE } from '../../lib/constants';

export default function OffersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const cart = useCart();

  const [promos, setPromos] = useState([]);
  const [code, setCode] = useState('');
  const [checked, setChecked] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const rows = await getActivePromos();
      setPromos(rows || []);
    } catch (caught) {
      setError(caught.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const check = async () => {
    setBusy(true);
    setError('');
    setChecked(null);
    try {
      // The cart's own subtotal is what the code is measured against, so the
      // number here is the number the customer will pay.
      const result = await findPromoCode(code, cart.subtotal, cart.shop?.id);
      setChecked(result);
    } catch (caught) {
      setError(caught.message);
    } finally {
      setBusy(false);
    }
  };

  const use = () => {
    if (!checked) return;
    cart.setPromo(checked);
    router.push('/cart');
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Icon name="chevron-forward" size={22} color={COLORS.ink} />
        </Pressable>
        <Txt size={19} weight="bold" style={{ flex: 1 }}>
          العروض والأكواد
        </Txt>
        <ComplaintButton />
      </View>

      <ScrollView contentContainerStyle={{ padding: SPACE.lg, paddingBottom: SPACE.xxl, gap: SPACE.md }}>
        <View style={styles.card}>
          <Txt size={15} weight="semi">
            عندك كود خصم؟
          </Txt>
          <Txt size={11} color={COLORS.muted} style={{ marginTop: 2 }}>
            الكود بيتحسب على مجموع السلة، وبيتأكد من الداتابيز قبل ما يظهر.
          </Txt>
          <View style={styles.codeRow}>
            <TextInput
              value={code}
              onChangeText={(text) => setCode(text.toUpperCase())}
              placeholder="مثال: FLASH10"
              placeholderTextColor={COLORS.faint}
              autoCapitalize="characters"
              style={styles.codeInput}
              textAlign="center"
            />
            <Pressable onPress={check} disabled={busy || !code.trim()} style={[styles.codeBtn, (busy || !code.trim()) && { opacity: 0.5 }]}>
              <Txt size={13} weight="bold" color={COLORS.bg}>
                {busy ? '...' : 'تحقق'}
              </Txt>
            </Pressable>
          </View>

          {checked ? (
            <View style={styles.okRow}>
              <Icon name="checkmark-circle" size={16} color={COLORS.ok} />
              <Txt size={12} color={COLORS.ok} style={{ flex: 1 }}>
                {checked.code} — يوفر {checked.discount} ج
                {cart.subtotal === 0 ? ' (لسه محتاج تحط حاجة في السلة)' : ''}
              </Txt>
              <Pressable onPress={use} style={styles.useBtn}>
                <Txt size={12} weight="bold" color={COLORS.bg}>
                  استخدمه
                </Txt>
              </Pressable>
            </View>
          ) : null}

          {error ? (
            <Txt size={12} color={COLORS.danger} style={{ marginTop: SPACE.sm }}>
              {error}
            </Txt>
          ) : null}
        </View>

        <Txt size={17} weight="bold" style={{ marginTop: SPACE.sm }}>
          عروض شغالة
        </Txt>

        {promos.length === 0 ? <Empty title="مفيش عروض دلوقتي" hint="كل ما ينزل عرض هيظهر هنا" /> : null}

        {promos.map((promo) => (
          <Pressable
            key={promo.id}
            onPress={() => {
              if (promo.target_type === 'provider' && promo.target_id) router.push(`/vendor/${promo.target_id}`);
              else if (promo.target_path) router.push(promo.target_path);
            }}
            style={({ pressed }) => [styles.banner, pressed && { opacity: 0.94 }]}
          >
            <Photo uri={promo.image_url} icon={promo.icon || 'pricetag-outline'} style={styles.bannerImage} />
            <View style={styles.bannerShade} />
            <View style={styles.bannerBody}>
              {promo.kicker ? (
                <Txt size={10} weight="bold" color={COLORS.bg} style={styles.kicker}>
                  {promo.kicker}
                </Txt>
              ) : null}
              <Txt size={17} weight="bold" numberOfLines={1}>
                {promo.title}
              </Txt>
              {promo.subtitle ? (
                <Txt size={12} color={COLORS.muted} numberOfLines={2}>
                  {promo.subtitle}
                </Txt>
              ) : null}
            </View>
          </Pressable>
        ))}

        <View style={styles.legal}>
          <Icon name="information-circle-outline" size={15} color={COLORS.muted} />
          <Txt size={11} color={COLORS.muted} style={{ flex: 1, lineHeight: 18 }}>
            الخصم بيتحسب على سعر البائع، وفلاش مش بتمسك فلوس الطلب. لو الكود لمحل معيّن، ما ينفعش على محل تاني.
          </Txt>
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
  codeRow: { flexDirection: 'row', gap: SPACE.sm, marginTop: SPACE.md },
  codeInput: {
    flex: 1,
    height: 44,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.bg,
    color: COLORS.ink,
    fontFamily: 'Rubik-Regular',
    fontSize: 14,
    letterSpacing: 2,
  },
  codeBtn: {
    height: 44,
    paddingHorizontal: SPACE.lg,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  okRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    marginTop: SPACE.md,
    padding: SPACE.md,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.okSoft,
  },
  useBtn: {
    paddingHorizontal: SPACE.md,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.ok,
  },
  banner: {
    height: 150,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  bannerImage: { width: '100%', height: '100%' },
  bannerShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  bannerBody: { position: 'absolute', left: SPACE.md, right: SPACE.md, bottom: SPACE.md, gap: 3 },
  kicker: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.orange,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACE.sm,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  legal: {
    flexDirection: 'row',
    gap: SPACE.sm,
    alignItems: 'flex-start',
    backgroundColor: COLORS.raised,
    borderRadius: RADIUS.sm,
    padding: SPACE.md,
  },
});
