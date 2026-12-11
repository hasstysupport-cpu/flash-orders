// The courier's account: who he is, the vehicle he registered, whether he is
// approved yet, and the number he actually cares about — what he earned today,
// with the deliveries behind it.

import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../../components/Icon';
import { Loading, Txt } from '../../components/ui';
import { getCourierDelivered, getMyProvider } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { COLORS, RADIUS, SPACE } from '../../lib/constants';
import { formatDateTime } from '../../lib/format';

const VEHICLES = {
  tuktuk: 'توك توك',
  motorcycle: 'موتوسيكل',
  car: 'عربية',
  bicycle: 'عجلة',
};

const STATUS = {
  pending: { label: 'مستني موافقة فلاش', tone: COLORS.warn },
  approved: { label: 'مفعّل', tone: COLORS.ok },
  suspended: { label: 'موقوف', tone: COLORS.danger },
};

export default function CourierAccountScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, signOut } = useAuth();

  const [courier, setCourier] = useState(null);
  const [today, setToday] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!profile?.id) return;
    try {
      const provider = await getMyProvider(profile.id);
      setCourier(provider || null);
      if (provider) {
        const since = new Date();
        since.setHours(0, 0, 0, 0);
        const rows = await getCourierDelivered(provider.id, since.toISOString());
        setToday(rows || []);
      }
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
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

  const earned = today.reduce((sum, row) => sum + Number(row.delivery_fee || 0), 0);
  const state = STATUS[courier?.status] || STATUS.pending;

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={{
          padding: SPACE.lg,
          paddingTop: insets.top + SPACE.lg,
          paddingBottom: insets.bottom + 96,
          gap: SPACE.md,
        }}
      >
        <View style={styles.who}>
          <View style={styles.avatar}>
            <Txt size={20} weight="bold" color={COLORS.bg}>
              {(profile?.full_name || 'ط').slice(0, 1)}
            </Txt>
          </View>
          <View style={{ flex: 1 }}>
            <Txt size={17} weight="bold" numberOfLines={1}>
              {profile?.full_name || courier?.name || 'طيار فلاش'}
            </Txt>
            <Txt size={12} color={COLORS.muted} dir="ltr">
              {profile?.phone || ''}
            </Txt>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Txt size={12} color={COLORS.muted}>
              حالة الحساب
            </Txt>
            <Txt size={12} weight="semi" color={state.tone}>
              {state.label}
            </Txt>
          </View>
          <View style={[styles.rowBetween, { marginTop: SPACE.sm }]}>
            <Txt size={12} color={COLORS.muted}>
              المركبة
            </Txt>
            <Txt size={12} weight="semi">
              {VEHICLES[courier?.vehicle_type] || courier?.vehicle_type || 'مش متسجلة'}
            </Txt>
          </View>
          <View style={[styles.rowBetween, { marginTop: SPACE.sm }]}>
            <Txt size={12} color={COLORS.muted}>
              المنطقة
            </Txt>
            <Txt size={12} weight="semi">
              {courier?.areas?.name || 'مش متسجلة'}
            </Txt>
          </View>
          {courier?.status === 'pending' ? (
            <Txt size={11} color={COLORS.muted} style={{ marginTop: SPACE.sm }}>
              فلاش بتراجع بياناتك، وهتوصلك رسالة أول ما الحساب يتفعّل.
            </Txt>
          ) : null}
        </View>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Txt size={12} color={COLORS.muted}>
              أرباحك النهاردة
            </Txt>
            <Txt size={20} weight="bold" color={COLORS.orange}>
              {earned} ج
            </Txt>
          </View>
          <Txt size={11} color={COLORS.muted} style={{ marginTop: 2 }}>
            {today.length} توصيلة خلصتها
          </Txt>

          {today.length ? (
            <View style={{ marginTop: SPACE.md }}>
              {today.map((row) => (
                <View key={row.id} style={styles.earningRow}>
                  <Txt size={11} color={COLORS.muted}>
                    {formatDateTime(row.created_at)}
                  </Txt>
                  <Txt size={12} weight="semi">
                    {Number(row.delivery_fee || 0)} ج
                  </Txt>
                </View>
              ))}
            </View>
          ) : (
            <Txt size={11} color={COLORS.muted} style={{ marginTop: SPACE.sm }}>
              لسه مفيش توصيلات النهاردة.
            </Txt>
          )}
        </View>

        <Pressable onPress={() => router.push('/courier/settings')} style={styles.linkRow}>
          <Icon name="settings-outline" size={17} color={COLORS.orange} />
          <Txt size={13} weight="semi" style={{ flex: 1 }}>
            الإعدادات
          </Txt>
          <Icon name="chevron-back" size={15} color={COLORS.faint} />
        </Pressable>

        <Pressable onPress={() => router.push('/support')} style={styles.linkRow}>
          <Icon name="headset-outline" size={17} color={COLORS.orange} />
          <Txt size={13} weight="semi" style={{ flex: 1 }}>
            الدعم والشكاوى
          </Txt>
          <Icon name="chevron-back" size={15} color={COLORS.faint} />
        </Pressable>

        <Pressable
          onPress={async () => {
            await signOut();
            router.replace('/login');
          }}
          style={styles.linkRow}
          testID="courier-signout"
        >
          <Icon name="log-out-outline" size={17} color={COLORS.danger} />
          <Txt size={13} weight="semi" color={COLORS.danger} style={{ flex: 1 }}>
            تسجيل خروج
          </Txt>
        </Pressable>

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
  who: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, marginBottom: SPACE.sm },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 999,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.lg,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  earningRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.line,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    padding: SPACE.lg,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
});
