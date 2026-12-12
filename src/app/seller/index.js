// لوحة المتجر — what a seller opens in the morning.
//
// One screen with the three things a seller does: open or close the shop, take
// the orders that came in, and manage what he lists. Everything is his own
// data; nothing here shows another seller's numbers.

import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Image, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../../components/Icon';
import { Empty, Loading, Txt } from '../../components/ui';
import ComplaintButton from '../../components/ComplaintButton';
import {
  getEarnings,
  getMyPlan,
  getMyProvider,
  getPlans,
  getProviderListings,
  getProviderOrders,
  setMyPlan,
  sellerRejectOrder,
  setOrderStatus,
  updateMyProvider,
  uploadImage,
  deleteListing,
  upsertListing,
} from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { COLORS, FONTS, ORDER_STATUS_LABEL, PLAN_LABEL, RADIUS, SPACE } from '../../lib/constants';

// The shop's part ends when the order is ready. The courier records the pickup
// and the hand-over, and the customer closes it — so the shop never marks an
// order delivered.
const NEXT = {
  placed: { status: 'accepted', label: 'اقبل الطلب' },
  accepted: { status: 'preparing', label: 'ابدأ التجهيز' },
};

export default function SellerDashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [shop, setShop] = useState(null);
  const [orders, setOrders] = useState([]);
  const [items, setItems] = useState([]);
  const [earnings, setEarnings] = useState([]);
  const [plan, setPlan] = useState(null);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [rejectFor, setRejectFor] = useState(null);
  const [changingPlan, setChangingPlan] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editDraft, setEditDraft] = useState({ title: '', price: '' });
  const [rejectReason, setRejectReason] = useState('');
  const [newItem, setNewItem] = useState({ title: '', price: '', image_url: null });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user?.id) return;
    try {
      const provider = await getMyProvider(user.id);
      if (!provider || provider.type === 'driver') {
        router.replace('/seller/join');
        return;
      }
      setShop(provider);
      const [orderRows, itemRows, doneRows, planRow, planRows] = await Promise.all([
        getProviderOrders(provider.id),
        getProviderListings(provider.id),
        getEarnings(provider.id),
        getMyPlan(provider.id).catch(() => null),
        getPlans().catch(() => []),
      ]);
      setOrders(orderRows || []);
      setItems(itemRows || []);
      setEarnings(doneRows || []);
      setPlan(planRow?.plans || null);
      setPlans(planRows || []);
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id, router]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <View style={styles.root}>
        <Loading />
      </View>
    );
  }

  const live = orders.filter((row) => ['placed', 'accepted', 'preparing'].includes(row.status));
  const today = earnings.filter((row) => new Date(row.created_at).toDateString() === new Date().toDateString());
  const todayTotal = today.reduce((sum, row) => sum + Number(row.total || 0), 0);

  const toggleOpen = async () => {
    setBusy(true);
    try {
      await updateMyProvider(shop.id, { is_open: !shop.is_open });
      await load();
    } finally {
      setBusy(false);
    }
  };

  const advance = async (order) => {
    const next = NEXT[order.status];
    if (!next) return;
    setBusy(true);
    try {
      await setOrderStatus(order.id, next.status);
      await load();
    } finally {
      setBusy(false);
    }
  };

  // Refusing an order needs a reason: the customer reads it, and the panel keeps
  // it. Two taps, no menu.
  const reject = async (order) => {
    const reason = rejectReason.trim();
    if (!reason) {
      setError('اكتب سبب الرفض الأول');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await sellerRejectOrder(order.id, reason);
      setRejectFor(null);
      setRejectReason('');
      await load();
    } catch (caught) {
      setError(caught.message);
    } finally {
      setBusy(false);
    }
  };

  const pickPhoto = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError('محتاجين إذن الصور علشان تضيف صورة للصنف');
        return;
      }
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
      });
      if (picked.canceled || !picked.assets?.length) return;
      setBusy(true);
      const url = await uploadImage(user.id, picked.assets[0].uri, 'listings');
      setNewItem((row) => ({ ...row, image_url: url }));
    } catch (caught) {
      setError(caught.message);
    } finally {
      setBusy(false);
    }
  };

  const addItem = async () => {
    const price = Number(newItem.price);
    if (!newItem.title.trim() || !Number.isFinite(price) || price <= 0) return;
    setBusy(true);
    try {
      await upsertListing({
        provider_id: shop.id,
        kind: shop.type === 'restaurant' ? 'meal' : 'product',
        title: newItem.title.trim(),
        price,
        image_url: newItem.image_url,
        available: true,
      });
      setNewItem({ title: '', price: '', image_url: null });
      await load();
    } catch (caught) {
      setError(caught.message);
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (item) => {
    setEditingItem(item.id);
    setEditDraft({ title: item.title, price: String(item.price) });
  };

  const saveEdit = async (item) => {
    const price = Number(editDraft.price);
    if (!editDraft.title.trim() || !Number.isFinite(price) || price <= 0) {
      setError('الاسم والسعر لازم يكونوا صح');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await upsertListing({ id: item.id, title: editDraft.title.trim(), price });
      setEditingItem(null);
      await load();
    } catch (caught) {
      setError(caught.message);
    } finally {
      setBusy(false);
    }
  };

  const removeItem = (item) => {
    Alert.alert('تحذف الصنف؟', `${item.title} هيتشال من المنيو نهائي.`, [
      { text: 'رجوع', style: 'cancel' },
      {
        text: 'احذفه',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await deleteListing(item.id);
            await load();
          } catch (caught) {
            setError(caught.message);
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const toggleItem = async (item) => {
    setBusy(true);
    try {
      await upsertListing({ id: item.id, available: !item.available });
      await load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
        <Pressable onPress={() => router.replace('/')} hitSlop={12}>
          <Icon name="chevron-forward" size={22} color={COLORS.ink} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Txt size={19} weight="bold">
            {shop?.name || 'متجري'}
          </Txt>
          <Txt size={12} color={shop?.status === 'approved' ? COLORS.ok : COLORS.warn}>
            {shop?.status === 'approved' ? 'متجر موثّق' : 'مستني موافقة الإدارة'}
          </Txt>
        </View>
        <ComplaintButton />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: SPACE.lg, paddingBottom: SPACE.xxl + insets.bottom, gap: SPACE.md }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={COLORS.accent}
          />
        }
      >
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Txt size={20} weight="bold" color={COLORS.orange}>
              {live.length}
            </Txt>
            <Txt size={11} color={COLORS.muted}>
              طلبات شغالة
            </Txt>
          </View>
          <View style={styles.stat}>
            <Txt size={20} weight="bold" color={COLORS.ok}>
              {today.length}
            </Txt>
            <Txt size={11} color={COLORS.muted}>
              اتسلّم النهاردة
            </Txt>
          </View>
          <View style={styles.stat}>
            <Txt size={20} weight="bold">
              {todayTotal} ج
            </Txt>
            <Txt size={11} color={COLORS.muted}>
              كاش النهاردة
            </Txt>
          </View>
        </View>

        <Pressable onPress={toggleOpen} disabled={busy} style={styles.openRow}>
          <View style={[styles.dot, { backgroundColor: shop?.is_open ? COLORS.ok : COLORS.faint }]} />
          <Txt size={13} weight="semi" style={{ flex: 1 }}>
            {shop?.is_open ? 'المحل فاتح وبيستقبل طلبات' : 'المحل مقفول'}
          </Txt>
          <Txt size={12} weight="semi" color={COLORS.orange}>
            {shop?.is_open ? 'اقفله' : 'افتحه'}
          </Txt>
        </Pressable>

        <View style={styles.sectionHead}>
          <Txt size={16} weight="bold">
            خطتك مع فلاش
          </Txt>
          <Pressable onPress={() => setChangingPlan((value) => !value)} disabled={busy} testID="change-plan">
            <Txt size={11} color={COLORS.muted}>
              {changingPlan ? 'إلغاء' : 'تغيير الخطة'}
            </Txt>
          </Pressable>
        </View>

        {/* The plan line gets its own row: inside the header row it ran past both
            edges at this width and «الخطة» was clipped. */}
        <Txt size={12} weight="semi" color={COLORS.orange} style={{ marginTop: 4 }}>
          {plan
            ? plan.period === 'month'
              ? `${plan.name} — ${Number(plan.price)} ج كل شهر`
              : `${plan.name} — ${Number(plan.commission_pct)}% على كل طلب`
            : `عمولة فلاش ${plans.find((row) => row.code === 'commission')?.commission_pct ?? 10}% على كل طلب`}
        </Txt>

        {changingPlan ? plans.map((row) => {
          const active = plan?.code === row.code;
          return (
            <Pressable
              key={row.id}
              disabled={busy}
              onPress={() => {
                // Changing the plan changes what he pays, so it asks first.
                Alert.alert(
                  'تغيير الخطة',
                  row.period === 'month'
                    ? `هتدفع ${Number(row.price)} ج كل شهر من غير عمولة. تكمل؟`
                    : `هتدفع ${Number(row.commission_pct)}% على كل طلب مكتمل. تكمل؟`,
                  [
                    { text: 'رجوع', style: 'cancel' },
                    {
                      text: 'أيوه غيّرها',
                      onPress: async () => {
                        setBusy(true);
                        try {
                          await setMyPlan(shop.id, row.id);
                          setChangingPlan(false);
                          await load();
                        } finally {
                          setBusy(false);
                        }
                      },
                    },
                  ],
                );
              }}
              style={[styles.planOption, active && styles.planOptionActive]}
            >
              <View style={[styles.radio, active && styles.radioActive]}>
                {active ? <Icon name="checkmark" size={12} color={COLORS.bg} /> : null}
              </View>
              <View style={{ flex: 1 }}>
                <Txt size={13} weight="semi">
                  {row.name}
                </Txt>
                <Txt size={11} color={COLORS.muted} style={{ marginTop: 2 }}>
                  {row.period === 'month'
                    ? `${Number(row.price)} ج كل شهر، من غير عمولة`
                    : `${Number(row.commission_pct)}% على كل طلب مكتمل، من غير اشتراك`}
                </Txt>
              </View>
            </Pressable>
          );
        }) : null}

        <View style={styles.linksRow}>
          <Pressable onPress={() => router.push('/seller/orders')} testID="seller-orders" style={styles.linkCard}>
            <Icon name="receipt-outline" size={16} color={COLORS.orange} />
            <Txt size={12} weight="semi" numberOfLines={1} style={{ flexShrink: 1 }}>
              كل الطلبات
            </Txt>
          </Pressable>
          <Pressable onPress={() => router.push('/seller/customers')} testID="seller-customers" style={styles.linkCard}>
            <Icon name="people-outline" size={16} color={COLORS.orange} />
            <Txt size={12} weight="semi" numberOfLines={1} style={{ flexShrink: 1 }}>
              عملاء المحل
            </Txt>
          </Pressable>
          <Pressable onPress={() => router.push('/seller/settings')} testID="seller-settings" style={styles.linkCard}>
            <Icon name="settings-outline" size={16} color={COLORS.orange} />
            <Txt size={12} weight="semi" numberOfLines={1} style={{ flexShrink: 1 }}>
              إعدادات المحل
            </Txt>
          </Pressable>
          <Pressable onPress={() => router.push('/seller/history')} testID="seller-history" style={styles.linkCard}>
            <Icon name="cash-outline" size={16} color={COLORS.orange} />
            <Txt size={12} weight="semi">
              حسابي والطلبات اللي خلصت
            </Txt>
          </Pressable>
        </View>

        {/* Reports get their own wide row: they are a place he goes to look, not
            a setting, and five cards in one line would squeeze the labels. */}
        <Pressable onPress={() => router.push('/seller/reports')} testID="seller-reports" style={styles.reportCard}>
          <Icon name="document-text-outline" size={18} color={COLORS.orange} />
          <View style={{ flex: 1 }}>
            <Txt size={13} weight="semi">
              تقارير المحل
            </Txt>
            <Txt size={11} color={COLORS.muted}>
              البيع والعمولة وصافي حسابك في الفترة اللي تختارها
            </Txt>
          </View>
          <Icon name="chevron-back" size={16} color={COLORS.faint} />
        </Pressable>

        <View style={styles.note}>
          <Icon name="information-circle-outline" size={14} color={COLORS.muted} />
          <Txt size={11} color={COLORS.muted} style={{ flex: 1, lineHeight: 18 }}>
            فلوس الطلب بتتقبض كاش من العميل، وفلاش مش بتمسكها. اللي بتدفعه هنا هو مقابل إنك معروض على المنصة بس.
          </Txt>
        </View>

        <View style={styles.sectionHead}>
          <Txt size={16} weight="bold">
            طلبات جديدة
          </Txt>
          <Txt size={11} color={COLORS.muted}>
            {live.length} طلب
          </Txt>
        </View>

        {live.length === 0 ? <Empty title="مفيش طلبات جديدة" hint="أول ما يوصل طلب هتلاقيه هنا" /> : null}

        {live.map((order) => (
          <View key={order.id} style={styles.orderCard}>
            <View style={styles.orderTop}>
              <Txt size={13} weight="semi">
                {(order.order_items || []).map((item) => `${item.qty}× ${item.title}`).join(' · ') || 'طلب'}
              </Txt>
              <Txt size={13} weight="bold" color={COLORS.orange}>
                {Number(order.total)} ج
              </Txt>
            </View>
            <Txt size={11} color={COLORS.muted} style={{ marginTop: 4 }}>
              {order.areas?.name || 'فوه'} · {order.address_note || 'من غير ملاحظة'}
            </Txt>
            <View style={styles.orderFoot}>
              <View style={styles.statusPill}>
                <Txt size={11} weight="semi" color={COLORS.warn}>
                  {ORDER_STATUS_LABEL[order.status]}
                </Txt>
              </View>
              {NEXT[order.status] ? (
                <Pressable onPress={() => advance(order)} disabled={busy} style={styles.actionBtn}>
                  <Txt size={12} weight="bold" color={COLORS.bg}>
                    {NEXT[order.status].label}
                  </Txt>
                </Pressable>
              ) : null}
              {['placed', 'accepted'].includes(order.status) ? (
                <Pressable
                  onPress={() => {
                    setRejectFor(rejectFor === order.id ? null : order.id);
                    setRejectReason('');
                  }}
                  disabled={busy}
                  testID={`reject-${order.id}`}
                  style={styles.rejectBtn}
                >
                  <Txt size={12} weight="semi" color={COLORS.danger}>
                    رفض الطلب
                  </Txt>
                </Pressable>
              ) : null}
              {rejectFor === order.id ? (
                <View style={styles.rejectBox}>
                  <TextInput
                    value={rejectReason}
                    onChangeText={setRejectReason}
                    placeholder="السبب (مثال: خلصت المكونات)"
                    placeholderTextColor={COLORS.faint}
                    textAlign="right"
                    style={styles.rejectInput}
                    testID={`reject-reason-${order.id}`}
                  />
                  <Pressable onPress={() => reject(order)} disabled={busy} testID={`reject-confirm-${order.id}`} style={styles.rejectConfirm}>
                    <Txt size={11} weight="bold" color={COLORS.card}>
                      ابعت الرفض
                    </Txt>
                  </Pressable>
                </View>
              ) : null}
            </View>
          </View>
        ))}

        <View style={styles.sectionHead}>
          <Txt size={16} weight="bold">
            اللي عندي
          </Txt>
          <Txt size={11} color={COLORS.muted}>
            {items.length} صنف
          </Txt>
        </View>

        <View style={styles.addRow}>
          <TextInput
            value={newItem.title}
            onChangeText={(title) => setNewItem((row) => ({ ...row, title }))}
            placeholder="اسم الصنف"
            placeholderTextColor={COLORS.faint}
            style={[styles.input, { flex: 1 }]}
            textAlign="right"
          />
          <TextInput
            value={newItem.price}
            onChangeText={(price) => setNewItem((row) => ({ ...row, price }))}
            placeholder="السعر"
            keyboardType="numeric"
            placeholderTextColor={COLORS.faint}
            style={[styles.input, { width: 78 }]}
            textAlign="right"
          />
          <Pressable onPress={pickPhoto} disabled={busy} style={styles.photoBtn} accessibilityLabel="صورة الصنف">
            {newItem.image_url ? (
              <Image source={{ uri: newItem.image_url }} style={styles.photoPreview} />
            ) : (
              <Icon name="camera-outline" size={18} color={COLORS.orange} />
            )}
          </Pressable>
          <Pressable onPress={addItem} disabled={busy} style={styles.addBtn}>
            <Icon name="add" size={18} color={COLORS.bg} />
          </Pressable>
        </View>

        {items.map((item) =>
          editingItem === item.id ? (
            <View key={item.id} style={styles.itemRow}>
              <TextInput
                value={editDraft.title}
                onChangeText={(value) => setEditDraft((row) => ({ ...row, title: value }))}
                style={[styles.editInput, { flex: 1 }]}
                textAlign="right"
                testID={`edit-title-${item.id}`}
              />
              <TextInput
                value={editDraft.price}
                onChangeText={(value) => setEditDraft((row) => ({ ...row, price: value }))}
                keyboardType="numeric"
                style={[styles.editInput, { width: 70 }]}
                textAlign="center"
                testID={`edit-price-${item.id}`}
              />
              <Pressable onPress={() => saveEdit(item)} disabled={busy} testID={`save-item-${item.id}`} style={styles.toggle}>
                <Txt size={11} weight="bold" color={COLORS.ok}>
                  حفظ
                </Txt>
              </Pressable>
              <Pressable onPress={() => setEditingItem(null)} style={styles.toggle}>
                <Txt size={11} color={COLORS.muted}>
                  إلغاء
                </Txt>
              </Pressable>
            </View>
          ) : (
            <View key={item.id} style={styles.itemRow}>
              <Txt size={13} weight="semi" style={{ flex: 1 }} numberOfLines={1}>
                {item.title}
              </Txt>
              <Txt size={12} color={COLORS.orange}>
                {Number(item.price)} ج
              </Txt>
              <Pressable onPress={() => toggleItem(item)} style={styles.toggle}>
                <Txt size={11} weight="semi" color={item.available ? COLORS.ok : COLORS.faint}>
                  {item.available ? 'متاح' : 'مخفي'}
                </Txt>
              </Pressable>
              <Pressable onPress={() => startEdit(item)} testID={`edit-item-${item.id}`} style={styles.toggle}>
                <Txt size={11} weight="semi" color={COLORS.orange}>
                  تعديل
                </Txt>
              </Pressable>
              <Pressable onPress={() => removeItem(item)} testID={`delete-item-${item.id}`} style={styles.toggle}>
                <Txt size={11} color={COLORS.danger}>
                  حذف
                </Txt>
              </Pressable>
            </View>
          ),
        )}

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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    paddingHorizontal: SPACE.lg,
    paddingBottom: SPACE.md,
  },
  statsRow: { flexDirection: 'row', gap: SPACE.sm },
  stat: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.md,
    alignItems: 'center',
  },
  openRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.lg,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  planOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.lg,
  },
  planOptionActive: { borderColor: COLORS.orange, backgroundColor: COLORS.raised },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  note: { flexDirection: 'row', gap: SPACE.sm, alignItems: 'flex-start' },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    backgroundColor: COLORS.raised,
    borderRadius: RADIUS.md,
    padding: SPACE.md,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACE.sm,
  },
  orderCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.lg,
  },
  orderTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACE.sm },
  orderFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: SPACE.md },
  statusPill: { backgroundColor: COLORS.warnSoft, borderRadius: RADIUS.pill, paddingHorizontal: SPACE.md, paddingVertical: 4 },
  rejectBtn: { paddingVertical: 8, paddingHorizontal: 10, borderRadius: RADIUS.sm, borderWidth: 1, borderColor: COLORS.dangerSoft },
  rejectBox: { gap: 6, marginTop: 4 },
  rejectInput: { borderRadius: RADIUS.sm, borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.bg, paddingHorizontal: 10, paddingVertical: 8, color: COLORS.ink, fontFamily: FONTS.regular, fontSize: 12 },
  rejectConfirm: { backgroundColor: COLORS.danger, borderRadius: RADIUS.sm, paddingVertical: 9, alignItems: 'center' },
  actionBtn: { backgroundColor: COLORS.orange, borderRadius: RADIUS.pill, paddingHorizontal: SPACE.lg, paddingVertical: 8 },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  input: {
    height: 44,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.line,
    color: COLORS.ink,
    fontFamily: 'Rubik-Regular',
    fontSize: 13,
    paddingHorizontal: SPACE.md,
  },
  photoBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photoPreview: { width: 44, height: 44 },
  addBtn: { width: 44, height: 44, borderRadius: RADIUS.sm, backgroundColor: COLORS.orange, alignItems: 'center', justifyContent: 'center' },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.md,
  },
  // Four cards in one row were narrower than their own labels at 360dp, so
  // «إعدادات المحل» ran into «عملاء المحل». Two per row, wrapping.
  linksRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm },
  reportCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.md,
  },
  linkCard: {
    flexBasis: '47%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingVertical: 12,
  },
  editInput: {
    height: 34,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.bg,
    color: COLORS.ink,
    fontFamily: FONTS.regular,
    fontSize: 12,
    paddingHorizontal: 8,
  },
  toggle: { paddingHorizontal: SPACE.sm, paddingVertical: 4, borderRadius: RADIUS.pill, backgroundColor: COLORS.bg },
});
