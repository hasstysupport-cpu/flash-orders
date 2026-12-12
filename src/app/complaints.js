// A complaint is not a conversation. He writes what happened, adds a photo if
// it helps, and it lands in the panel as a ticket with a status. Nothing here
// waits for an answer, so the screen says what the status means instead.

import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../components/Icon';
import { Chip, Empty, Loading, Txt } from '../components/ui';
import { COMPLAINT_CATEGORIES, getMyComplaints, getMyOrders, submitComplaint, uploadComplaintPhoto } from '../lib/api';
import { useAuth } from '../lib/auth';
import { COLORS, FONTS, RADIUS, SPACE } from '../lib/constants';

const STATUS = {
  open: { label: 'مفتوحة', tone: 'danger' },
  fixing: { label: 'جاري الإصلاح', tone: 'warn' },
  closed: { label: 'اتقفلت', tone: 'ok' },
};

// The screen the person was on, said in words instead of a route.
const SCREENS = {
  '/': 'الرئيسية',
  '/orders': 'طلباتي',
  '/account': 'حسابي',
  '/cart': 'السلة',
  '/offers': 'العروض',
  '/notifications': 'الإشعارات',
  '/support': 'الدعم',
  '/courier': 'لوحة الطيار',
  '/seller': 'لوحة المحل',
  '/profile-edit': 'تعديل البيانات',
  '/account/delete': 'حذف الحساب',
};

function screenLabel(route) {
  if (!route) return 'مش محدد';
  if (SCREENS[route]) return SCREENS[route];
  if (route.startsWith('/order')) return 'صفحة الطلب';
  if (route.startsWith('/vendor') || route.startsWith('/store')) return 'صفحة المحل';
  if (route.startsWith('/review')) return 'التقييم';
  if (route.startsWith('/courier')) return 'لوحة الطيار';
  if (route.startsWith('/seller')) return 'لوحة المحل';
  return route;
}

export default function ComplaintsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { screen: screenParam } = useLocalSearchParams();
  const { profile } = useAuth();

  const [category, setCategory] = useState(COMPLAINT_CATEGORIES[0]);
  const [orders, setOrders] = useState([]);
  const [orderId, setOrderId] = useState(null);
  const [body, setBody] = useState('');
  const [photo, setPhoto] = useState(null);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const load = useCallback(async () => {
    if (!profile?.id) {
      setLoading(false);
      return;
    }
    try {
      const data = await getMyComplaints(profile.id);
      setRows(data || []);
      getMyOrders(profile.id)
        .then((list) => setOrders((list || []).slice(0, 5)))
        .catch(() => {});
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const attach = async () => {
    setError('');
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permission.status !== 'granted') {
        setError('محتاجين إذن الصور علشان ترفق صورة');
        return;
      }
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.6,
      });
      if (picked.canceled || !picked.assets?.length) return;
      setPhoto(picked.assets[0].uri);
    } catch (caught) {
      setError(caught.message);
    }
  };

  const send = async () => {
    if (!profile?.id) {
      setError('سجّل دخول الأول');
      return;
    }
    if (!body.trim()) {
      setError('اكتب إيه اللي حصل');
      return;
    }
    setBusy(true);
    setError('');
    try {
      let photoUrl = null;
      if (photo) photoUrl = await uploadComplaintPhoto(profile.id, photo);
      await submitComplaint({
        userId: profile.id,
        role: profile.role || 'customer',
        screen: screenParam || (orderId ? `/order/${orderId}` : null),
        category,
        body,
        photoUrl,
      });
      setBody('');
      setPhoto(null);
      setSent(true);
      await load();
    } catch (caught) {
      setError(caught.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} testID="complaints-back">
          <Icon name="chevron-forward" size={22} color={COLORS.ink} />
        </Pressable>
        <Txt size={17} weight="bold">
          الإبلاغ عن مشكلة
        </Txt>
        <View style={{ width: 22 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: SPACE.lg, paddingBottom: insets.bottom + SPACE.xxl * 2, gap: SPACE.md }}>
        <Txt size={12} color={COLORS.muted}>
          قولنا إيه اللي حصل. شكوتك بتروح لفريق فلاش، ومش محتاجين رد منك – بنحلها ونعلمك هنا.
        </Txt>

        <View style={styles.card}>
          <Txt size={12} weight="semi" color={COLORS.muted}>
            الشاشة اللي كنت فيها
          </Txt>
          <View style={styles.screenRow}>
            <Icon name="map-outline" size={14} color={COLORS.accent} />
            <Txt size={13} weight="semi">
              {screenLabel(screenParam)}
            </Txt>
          </View>
        </View>

        <View style={styles.card}>
          <Txt size={12} weight="semi" color={COLORS.muted}>
            نوع المشكلة
          </Txt>
          <View style={styles.chips}>
            {COMPLAINT_CATEGORIES.map((item) => (
              <Pressable
                key={item}
                onPress={() => setCategory(item)}
                testID={`complaint-cat-${item}`}
                style={[styles.catChip, category === item && styles.catChipOn]}
              >
                <Txt size={12} weight={category === item ? 'semi' : 'regular'} color={category === item ? COLORS.onAccent : COLORS.ink}>
                  {item}
                </Txt>
              </Pressable>
            ))}
          </View>
        </View>

        {orders.length ? (
          <View style={styles.card}>
            <Txt size={12} weight="semi" color={COLORS.muted}>
              عن أي طلب؟
            </Txt>
            <View style={styles.chips}>
              {orders.map((order) => (
                <Pressable
                  key={order.id}
                  onPress={() => setOrderId(orderId === order.id ? null : order.id)}
                  testID={`complaint-order-${order.id}`}
                  style={[styles.catChip, orderId === order.id && styles.catChipOn]}
                >
                  <Txt size={11} weight={orderId === order.id ? 'semi' : 'regular'} color={orderId === order.id ? COLORS.onAccent : COLORS.ink}>
                    #{String(order.id).slice(0, 6).toUpperCase()} · {order.providers?.name || 'طلب'}
                  </Txt>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.card}>
          <Txt size={12} weight="semi" color={COLORS.muted}>
            إيه اللي حصل؟
          </Txt>
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder="مثال: ضغطت تأكيد الطلب مرتين ومفيش حاجة حصلت"
            placeholderTextColor={COLORS.faint}
            multiline
            textAlign="right"
            style={styles.input}
            testID="complaint-body"
          />

          {photo ? (
            <View style={{ gap: 6 }}>
              <Image source={{ uri: photo }} style={styles.preview} />
              <Pressable onPress={() => setPhoto(null)} hitSlop={8}>
                <Txt size={11} color={COLORS.danger} align="center">
                  شيل الصورة
                </Txt>
              </Pressable>
            </View>
          ) : null}

          <Pressable onPress={attach} style={styles.attach} testID="complaint-attach">
            <Icon name="camera-outline" size={15} color={COLORS.accent} />
            <Txt size={12} color={COLORS.accent}>
              {photo ? 'غيّر الصورة' : 'أرفق صورة (اختياري)'}
            </Txt>
          </Pressable>
        </View>

        {error ? (
          <Txt size={12} color={COLORS.danger} align="center" testID="complaint-error">
            {error}
          </Txt>
        ) : null}

        {sent ? (
          <Txt size={12} color={COLORS.ok} align="center" testID="complaint-sent">
            وصلتنا الشكوى، وهتلاقي حالتها تحت.
          </Txt>
        ) : null}

        <Pressable
          onPress={send}
          disabled={busy}
          testID="complaint-submit"
          style={({ pressed }) => [styles.primary, (pressed || busy) && { opacity: 0.85 }]}
        >
          <Txt size={14} weight="bold" color={COLORS.card}>
            {busy ? 'بتبعت…' : 'ابعت الشكوى'}
          </Txt>
        </Pressable>

        <Txt size={15} weight="bold" style={{ marginTop: SPACE.md }}>
          شكاويّ
        </Txt>

        {loading ? (
          <Loading />
        ) : rows.length === 0 ? (
          <Empty title="مفيش شكاوى" hint="أي مشكلة تلاقيها، ابعتها من هنا." />
        ) : (
          rows.map((row) => {
            const status = STATUS[row.status] || STATUS.open;
            return (
              <View key={row.id} style={styles.card}>
                <View style={styles.rowTop}>
                  <Chip label={status.label} tone={status.tone} />
                  <Txt size={11} color={COLORS.faint}>
                    {new Date(row.created_at).toLocaleDateString('ar-EG')}
                  </Txt>
                </View>
                <Txt size={13}>{row.body}</Txt>
                <Txt size={11} color={COLORS.muted}>
                  {row.category || 'عام'} — {screenLabel(row.screen)}
                </Txt>
                {row.admin_reply ? (
                  <View style={styles.reply}>
                    <Txt size={11} weight="semi" color={COLORS.ok}>
                      رد فريق فلاش
                    </Txt>
                    <Txt size={12}>{row.admin_reply}</Txt>
                  </View>
                ) : null}
                {row.photo_url ? <Image source={{ uri: row.photo_url }} style={styles.attached} /> : null}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
    paddingBottom: SPACE.sm,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  card: { backgroundColor: COLORS.card, borderRadius: RADIUS.md, padding: SPACE.md, gap: SPACE.sm, borderWidth: 1, borderColor: COLORS.line },
  screenRow: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'flex-end' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end' },
  catChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADIUS.pill, borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.bg },
  // Chosen means amber, the same as every other selected chip in the app.
  catChipOn: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  input: {
    minHeight: 140,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.bg,
    padding: SPACE.sm,
    color: COLORS.ink,
    fontFamily: FONTS.regular,
    fontSize: 13,
    textAlignVertical: 'top',
    writingDirection: 'rtl',
  },
  preview: { width: '100%', height: 150, borderRadius: RADIUS.sm },
  attached: { width: 140, height: 105, borderRadius: RADIUS.sm },
  attach: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'flex-end', paddingVertical: 4 },
  primary: { backgroundColor: COLORS.orange, borderRadius: RADIUS.md, paddingVertical: 14, alignItems: 'center' },
  reply: { borderRadius: RADIUS.sm, borderWidth: 1, borderColor: COLORS.okSoft, padding: SPACE.sm, gap: 2 },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
