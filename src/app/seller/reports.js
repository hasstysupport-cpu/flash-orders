// تقارير المحل: what the shop sold, what Flash took, and what is left.
//
// The numbers come from the shop's own orders in the chosen window and from
// nothing else. A delivered order is money; a cancelled or rejected order is a
// loss and is shown as one; a live order is neither yet. The commission on each
// order was stamped when the order was placed, so this screen never recomputes
// an old order against today's percentage.

import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../../components/Icon';
import { Empty, Loading, Txt } from '../../components/ui';
import { getMyProvider, getSellerReport } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { COLORS, RADIUS, SPACE } from '../../lib/constants';
import { formatDate, money } from '../../lib/format';

const RANGES = [
  { key: 'today', label: 'النهاردة' },
  { key: 'week', label: '٧ أيام' },
  { key: 'month', label: 'الشهر ده' },
  { key: 'quarter', label: '٣ شهور' },
];

// The window the report covers, in the seller's own clock: from the start of the
// first day to the end of today. Both ends go to the database as instants.
function rangeFor(key) {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  if (key === 'week') start.setDate(start.getDate() - 6);
  if (key === 'month') start.setDate(1);
  if (key === 'quarter') start.setMonth(start.getMonth() - 2, 1);

  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  return { from: start.toISOString(), to: end.toISOString() };
}

export default function SellerReports() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [shop, setShop] = useState(null);
  const [range, setRange] = useState('week');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user?.id) return;
    try {
      const provider = await getMyProvider(user.id);
      setShop(provider);
      if (!provider?.id) {
        setError('مفيش محل على الحساب ده');
        return;
      }
      const window = rangeFor(range);
      const result = await getSellerReport(provider.id, window);
      setReport(result);
      setError('');
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
      setBusy(false);
      setRefreshing(false);
    }
  }, [user?.id, range]);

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

  const days = report?.series || [];
  const maxDay = Math.max(0, ...days.map((day) => day.sales));
  const peak = Math.max(1, maxDay);
  // With a month on screen the day number under every bar would overlap, so only
  // every few are labelled.
  const labelEvery = days.length > 14 ? Math.ceil(days.length / 7) : 1;

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Icon name="chevron-forward" size={22} color={COLORS.ink} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Txt size={17} weight="bold">
            تقارير المحل
          </Txt>
          <Txt size={11} color={COLORS.muted}>
            {shop?.name || 'متجري'}
          </Txt>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: SPACE.lg, paddingBottom: insets.bottom + SPACE.xxl, gap: SPACE.md }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={COLORS.orange}
          />
        }
      >
        <View style={styles.rangeRow}>
          {RANGES.map((row) => {
            const active = range === row.key;
            return (
              <Pressable
                key={row.key}
                onPress={() => {
                  if (active) return;
                  setBusy(true);
                  setRange(row.key);
                }}
                testID={`report-range-${row.key}`}
                style={[styles.rangeChip, active && styles.rangeChipActive]}
              >
                <Txt size={12} weight="semi" color={active ? COLORS.bg : COLORS.muted}>
                  {row.label}
                </Txt>
              </Pressable>
            );
          })}
        </View>

        {report ? (
          <Txt size={11} color={COLORS.faint} align="center">
            من {formatDate(report.from)} لـ {formatDate(report.to)}
            {busy ? ' — بنجهّز الأرقام...' : ''}
          </Txt>
        ) : null}

        {error ? (
          <View style={styles.errorBox}>
            <Txt size={12} color={COLORS.danger}>
              {error}
            </Txt>
            <Pressable onPress={load} style={{ marginTop: SPACE.sm }}>
              <Txt size={12} weight="semi" color={COLORS.danger}>
                جرّب تاني
              </Txt>
            </Pressable>
          </View>
        ) : null}

        {report ? (
          <>
            <View style={styles.grid}>
              <View style={styles.statCard}>
                <Txt size={11} color={COLORS.muted}>
                  صافي ليك
                </Txt>
                <Txt size={20} weight="bold" color={COLORS.ok}>
                  {money(report.net)}
                </Txt>
              </View>
              <View style={styles.statCard}>
                <Txt size={11} color={COLORS.muted}>
                  إجمالي البيع
                </Txt>
                <Txt size={20} weight="bold">
                  {money(report.gross)}
                </Txt>
              </View>
              <View style={styles.statCard}>
                <Txt size={11} color={COLORS.muted}>
                  عمولة فلاش
                </Txt>
                <Txt size={20} weight="bold" color={COLORS.danger}>
                  {money(report.commission)}
                </Txt>
              </View>
              <View style={styles.statCard}>
                <Txt size={11} color={COLORS.muted}>
                  طلبات مسلّمة
                </Txt>
                <Txt size={20} weight="bold" color={COLORS.orange}>
                  {report.counts.sold}
                </Txt>
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.kvRow}>
                <Txt size={12} color={COLORS.muted}>
                  متوسط الطلب
                </Txt>
                <Txt size={12} weight="semi">
                  {money(Math.round(report.average))}
                </Txt>
              </View>
              <View style={styles.kvRow}>
                <Txt size={12} color={COLORS.muted}>
                  كاش اتقبض من العملاء
                </Txt>
                <Txt size={12} weight="semi">
                  {money(report.collected)}
                </Txt>
              </View>
              <View style={styles.kvRow}>
                <Txt size={12} color={COLORS.muted}>
                  خصومات اتخصمت من المحل
                </Txt>
                <Txt size={12} weight="semi" color={COLORS.warn}>
                  {money(report.discounts)}
                </Txt>
              </View>
              <View style={styles.kvRow}>
                <Txt size={12} color={COLORS.muted}>
                  طلبات اتلغت أو اترفضت
                </Txt>
                <Txt size={12} weight="semi" color={report.counts.lost > 0 ? COLORS.danger : COLORS.ink}>
                  {report.counts.lost}
                </Txt>
              </View>
              <View style={styles.kvRow}>
                <Txt size={12} color={COLORS.muted}>
                  طلبات لسه شغالة
                </Txt>
                <Txt size={12} weight="semi">
                  {report.counts.live}
                </Txt>
              </View>
              <View style={styles.kvRow}>
                <Txt size={12} color={COLORS.muted}>
                  كل الطلبات في الفترة
                </Txt>
                <Txt size={12} weight="semi">
                  {report.counts.all}
                </Txt>
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHead}>
                <Txt size={14} weight="bold">
                  البيع {report.granularity === 'week' ? 'أسبوع بأسبوع' : 'يوم بيوم'}
                </Txt>
                <Txt size={11} color={COLORS.muted}>
                  أعلى {report.granularity === 'week' ? 'أسبوع' : 'يوم'} {money(Math.round(maxDay))}
                </Txt>
              </View>

              {report.counts.sold === 0 ? (
                <Empty title="مفيش مبيعات في الفترة دي" hint="جرّب فترة أوسع، أو استنى أول طلب" />
              ) : (
                <View style={styles.chart}>
                  {days.map((day, index) => {
                    const height = Math.round((day.sales / peak) * 96);
                    return (
                      <View key={day.key} style={styles.chartCol}>
                        <View style={styles.chartTrack}>
                          <View
                            style={[
                              styles.chartBar,
                              {
                                height: Math.max(day.sales > 0 ? 4 : 0, height),
                                backgroundColor: day.sales > 0 ? COLORS.orange : 'transparent',
                              },
                            ]}
                          />
                        </View>
                        {index % labelEvery === 0 ? (
                          <Txt size={9} color={COLORS.faint} align="center">
                            {day.label}
                          </Txt>
                        ) : (
                          <Txt size={9} color="transparent" align="center">
                            ·
                          </Txt>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}
            </View>

            <View style={styles.card}>
              <Txt size={14} weight="bold">
                الأصناف اللي بتمشي
              </Txt>
              {report.topItems.length === 0 ? (
                <Txt size={11} color={COLORS.muted} style={{ marginTop: SPACE.sm }}>
                  مفيش أصناف مبيعة في الفترة دي
                </Txt>
              ) : (
                report.topItems.map((item) => (
                  <View key={item.title} style={styles.kvRow}>
                    <Txt size={12} style={{ flex: 1 }} numberOfLines={1}>
                      {item.title}
                    </Txt>
                    <Txt size={11} color={COLORS.muted}>
                      {item.qty} × · {money(Math.round(item.revenue))}
                    </Txt>
                  </View>
                ))
              )}
            </View>

            {report.promos.length > 0 ? (
              <View style={styles.card}>
                <Txt size={14} weight="bold">
                  أكواد الخصم
                </Txt>
                {report.promos.map((promo) => (
                  <View key={promo.code} style={styles.kvRow}>
                    <Txt size={12} weight="semi" style={{ flex: 1 }} align="left">
                      {promo.code}
                    </Txt>
                    <Txt size={11} color={COLORS.muted}>
                      {promo.orders} طلب · خصم {money(Math.round(promo.discount))}
                    </Txt>
                  </View>
                ))}
              </View>
            ) : null}

            <View style={styles.note}>
              <Icon name="information-circle-outline" size={14} color={COLORS.muted} />
              <Txt size={11} color={COLORS.muted} style={{ flex: 1, lineHeight: 18 }}>
                الحساب من الطلبات المسلّمة في الفترة. العمولة هي اللي اتخصمت وقت الطلب، وفلوس الطلب بتتقبض كاش من
                العميل — فلاش مش بتمسكها.
              </Txt>
            </View>
          </>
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
    paddingBottom: SPACE.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  rangeRow: { flexDirection: 'row', gap: SPACE.sm },
  rangeChip: {
    flex: 1,
    height: 38,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rangeChipActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm },
  statCard: {
    flexGrow: 1,
    flexBasis: '47%',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.md,
    gap: 4,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.md,
    gap: SPACE.sm,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kvRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACE.sm },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 2, marginTop: SPACE.sm },
  chartCol: { flex: 1, alignItems: 'center', gap: 4 },
  chartTrack: { height: 96, justifyContent: 'flex-end', width: '100%' },
  chartBar: { width: '100%', borderRadius: 3 },
  errorBox: {
    backgroundColor: COLORS.dangerSoft,
    borderRadius: RADIUS.md,
    padding: SPACE.md,
    borderWidth: 1,
    borderColor: COLORS.dangerSoft,
  },
  note: {
    flexDirection: 'row',
    gap: SPACE.sm,
    alignItems: 'flex-start',
    backgroundColor: COLORS.raised,
    borderRadius: RADIUS.sm,
    padding: SPACE.md,
  },
});
