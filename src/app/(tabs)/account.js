// حسابي — the account screen, and the door to the two dashboards: a seller's
// shop and a courier's deliveries. Both are reachable from here because the
// same person can be a customer today and a seller tomorrow.

import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../../components/Icon';
import { Txt } from '../../components/ui';
import { getMyProvider } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { APP, COLORS, RADIUS, SPACE } from '../../lib/constants';
import { LEGAL_URLS } from '../../lib/legal';

const LOGO = require('../../../assets/images/logo.png');

function LinkRow({ icon, label, hint, onPress, tone }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <View style={[styles.rowIcon, tone === 'accent' && { backgroundColor: COLORS.accentSoft }]}>
        <Icon name={icon} size={17} color={tone === 'accent' ? COLORS.accent : COLORS.orange} />
      </View>
      <View style={{ flex: 1, alignItems: 'flex-end' }}>
        <Txt size={14} weight="semi">
          {label}
        </Txt>
        {hint ? (
          <Txt size={11} color={COLORS.muted} style={{ marginTop: 2 }}>
            {hint}
          </Txt>
        ) : null}
      </View>
      <Txt size={16} color={COLORS.faint}>
        ‹
      </Txt>
    </Pressable>
  );
}

export default function AccountScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile, signOut } = useAuth();
  const [shop, setShop] = useState(null);

  const load = useCallback(async () => {
    if (!user?.id) return;
    try {
      const row = await getMyProvider(user.id);
      setShop(row || null);
    } catch {
      setShop(null);
    }
  }, [user?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const isCourier = profile?.role === 'driver' || shop?.type === 'driver';

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: SPACE.xxl + insets.bottom + 64 }} showsVerticalScrollIndicator={false}>
        <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
          <Image source={LOGO} style={styles.logo} resizeMode="contain" />
        </View>

        <View style={{ paddingHorizontal: SPACE.lg }}>
          <View style={styles.card}>
            <View style={styles.avatar}>
              <Txt size={22} weight="bold" color={COLORS.orange}>
                {(profile?.full_name || '؟').slice(0, 1)}
              </Txt>
            </View>
            <View style={{ flex: 1, alignItems: 'flex-end' }}>
              <Txt size={17} weight="bold">
                {profile?.full_name || 'مستخدم'}
              </Txt>
              <Txt size={12} color={COLORS.muted} style={{ marginTop: 2 }}>
                {profile?.phone || user?.email || ''}
              </Txt>
            </View>
          </View>

          <View style={[styles.menuCard, { marginTop: SPACE.md }]}>
            <LinkRow
              icon="storefront-outline"
              label={shop && shop.type !== 'driver' ? 'متجري' : 'افتح متجر على فلاش'}
              hint={
                shop && shop.type !== 'driver'
                  ? shop.status === 'approved'
                    ? 'شغال، استلم طلبات'
                    : 'متجرك مستني موافقة الإدارة'
                  : 'بيع حاجتك أو خدمتك، واختار عمولة أو اشتراك'
              }
              tone="accent"
              onPress={() => router.push(shop && shop.type !== 'driver' ? '/seller' : '/seller/join')}
            />
            <View style={styles.divider} />
            <LinkRow
              icon="bicycle-outline"
              label={isCourier ? 'شغل التوصيل' : 'سجّل طيار دليفري'}
              hint={isCourier ? 'الطلبات المتاحة وحسابك اليوم' : 'وصّل طلبات واكسب على كل طلب'}
              tone="accent"
              onPress={() => router.push(isCourier ? '/courier' : '/courier/join')}
            />
          </View>

          <View style={[styles.menuCard, { marginTop: SPACE.md }]}>
            <LinkRow
              icon="person-outline"
              label="بياناتي"
              hint="الاسم ورقم الموبايل"
              onPress={() => router.push('/profile-edit')}
            />
            <View style={styles.divider} />
            <LinkRow
              icon="receipt-outline"
              label="طلباتي"
              hint="كل طلب وحالته"
              onPress={() => router.push('/orders')}
            />
            <View style={styles.divider} />
            <LinkRow
              icon="chat-outline"
              label="المحادثات"
              hint="رسائلك مع المحلات"
              onPress={() => router.push('/conversations')}
            />
          </View>

          <View style={[styles.menuCard, { marginTop: SPACE.md }]}>
            <LinkRow
              icon="shield-checkmark-outline"
              label="سياسة الخصوصية"
              hint="بناخد إيه من بياناتك وليه"
              onPress={() => Linking.openURL(LEGAL_URLS.privacy).catch(() => {})}
            />
            <View style={styles.divider} />
            <LinkRow
              icon="document-text-outline"
              label="شروط الاستخدام"
              hint="إيه اللي متفق عليه بينا"
              onPress={() => Linking.openURL(LEGAL_URLS.terms).catch(() => {})}
            />
          </View>

          <View style={[styles.card, { paddingVertical: SPACE.xs, marginTop: SPACE.md }]}>
            <LinkRow
              icon="call"
              label="الدعم والمشاكل"
              hint="ابعتلنا مشكلتك وهنرد عليك من هنا"
              onPress={() => router.push('/support')}
            />
            <View style={styles.divider} />
            <LinkRow
              icon="trash-outline"
              label="حذف بياناتي"
              hint="بيمسح بياناتك وسجلك، وحسابك بيفضل شغال"
              onPress={() => router.push('/account/delete?mode=data')}
            />
            <View style={styles.divider} />
            <LinkRow
              icon="person-remove-outline"
              label="حذف حسابي"
              hint="بيمسح كل حاجة، الحساب نفسه كمان"
              onPress={() => router.push('/account/delete?mode=account')}
            />
          </View>

          <Pressable
            onPress={async () => {
              await signOut();
              router.replace('/login');
            }}
            style={styles.signOut}
          >
            <Txt size={14} weight="semi" color={COLORS.danger}>
              تسجيل خروج
            </Txt>
          </Pressable>

          <Txt size={11} color={COLORS.faint} align="center" style={{ marginTop: SPACE.xl }}>
            {APP.name_en} — نسخة تجريبية للمستثمرين
          </Txt>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: SPACE.lg, paddingBottom: SPACE.md },
  logo: { width: 64, height: 44 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: RADIUS.md,
    padding: SPACE.md,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.orangeSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // A card that holds rows stacked vertically. `card` is a row (avatar beside
  // the name) and reusing it here laid the rows out side by side: only the
  // first row of each group was on screen and the rest sat past the right edge,
  // which is what those coloured slivers at the edge were.
  menuCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.xs,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingVertical: SPACE.md },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.orangeSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: { height: 1, backgroundColor: COLORS.line },
  signOut: { marginTop: SPACE.xl, alignItems: 'center' },
});
