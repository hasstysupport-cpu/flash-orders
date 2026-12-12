// The courier's account: who he is, the vehicle he registered, whether he is
// approved yet, and the number he actually cares about — what he earned today,
// with the deliveries behind it.

import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../../components/Icon';
import { Loading, Txt } from '../../components/ui';
import { getCourierDelivered, getMyCourierDocuments, getMyProvider, reuploadCourierDocument } from '../../lib/api';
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
  pending: {
    label: 'طلبك تحت المراجعة',
    hint: 'أول ما الإدارة تعتمده هتقدر تفتح لوحة الطيار وتستلم طلبات',
    tone: COLORS.warn,
  },
  approved: { label: 'حسابك متفعّل', hint: 'تقدر تستلم طلبات دلوقتي', tone: COLORS.ok },
  rejected: {
    label: 'الطلب محتاج تعديل',
    hint: 'شوف الصور اللي تحت، صلّح اللي مكتوب جنبها، وابعت تاني',
    tone: COLORS.danger,
  },
  suspended: { label: 'موقوف', hint: 'كلم الدعم لو مش فاهم السبب', tone: COLORS.danger },
};

const DOC_LABEL = { id_card: 'بطاقتك', selfie: 'صورة سيلفي', vehicle: 'صورة العربية' };

export default function CourierAccountScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, signOut } = useAuth();

  const [courier, setCourier] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [busyKind, setBusyKind] = useState(null);
  const [today, setToday] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!profile?.id) return;
    try {
      const provider = await getMyProvider(profile.id);
      setCourier(provider || null);
      if (provider) {
        const docs = await getMyCourierDocuments(provider.id).catch(() => []);
        setDocuments(docs || []);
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

  const replacePhoto = async (kind) => {
    setBusyKind(kind);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) return;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.6,
      });
      if (result.canceled || !result.assets?.[0]?.uri) return;
      await reuploadCourierDocument({
        userId: profile.id,
        providerId: courier.id,
        kind,
        uri: result.assets[0].uri,
      });
      await load();
    } finally {
      setBusyKind(null);
    }
  };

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
          {state.hint ? (
            <Txt size={11} color={COLORS.muted} style={{ marginTop: SPACE.sm }}>
              {state.hint}
            </Txt>
          ) : null}
          {courier?.reject_reason ? (
            <Txt size={11} color={COLORS.danger} style={{ marginTop: 4 }}>
              {courier.reject_reason}
            </Txt>
          ) : null}
        </View>

        {documents.length ? (
          <View style={styles.card}>
            <Txt size={12} color={COLORS.muted} style={{ marginBottom: SPACE.sm }}>
              صورك
            </Txt>
            {documents.map((doc) => {
              const rejected = doc.status === 'rejected';
              const tone = rejected ? COLORS.danger : doc.status === 'approved' ? COLORS.ok : COLORS.warn;
              const icon = rejected ? 'close-circle-outline' : doc.status === 'approved' ? 'checkmark-circle' : 'time-outline';
              return (
                <View key={doc.id} style={styles.docRow}>
                  <Icon name={icon} size={16} color={tone} />
                  <View style={{ flex: 1, alignItems: 'flex-end' }}>
                    <Txt size={12} weight="semi">
                      {DOC_LABEL[doc.kind] || doc.kind}
                    </Txt>
                    <Txt size={11} color={tone} style={{ marginTop: 2 }} numberOfLines={2}>
                      {rejected
                        ? doc.reject_reason || 'الصورة مش واضحة، ارفعها تاني'
                        : doc.status === 'approved'
                          ? 'مقبولة'
                          : 'تحت المراجعة'}
                    </Txt>
                  </View>
                  {rejected || doc.status === 'pending' ? (
                    <Pressable
                      onPress={() => replacePhoto(doc.kind)}
                      disabled={busyKind === doc.kind}
                      style={styles.redo}
                      testID={`redo-${doc.kind}`}
                    >
                      <Txt size={11} weight="semi" color={COLORS.orange}>
                        {busyKind === doc.kind ? '...' : 'غيّرها'}
                      </Txt>
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : null}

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
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    paddingVertical: SPACE.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
  },
  redo: {
    paddingHorizontal: SPACE.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.line,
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
