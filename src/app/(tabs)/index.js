// Home of the orders app: what can I order right now, from whom.
//
// Everything on this screen comes from the database: the shops, their photos,
// their own delivery fee, whether they are open, and their rating from real
// reviews. The categories are the four kinds of seller the app has, and the
// courier card at the bottom is the way into the courier sign-up.

import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon, { typeIcon } from '../../components/Icon';
import Photo from '../../components/Photo';
import { Empty, Stars, Txt } from '../../components/ui';
import { getProviders } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { COLORS, RADIUS, SPACE, VERTICALS } from '../../lib/constants';

const LOGO = require('../../../assets/images/logo.png');

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();

  const [vertical, setVertical] = useState('restaurant');
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  const open = useMemo(() => rows.filter((row) => row.is_open), [rows]);
  const cheapest = useMemo(() => {
    const fees = open.map((row) => Number(row.delivery_fee || 0)).filter((fee) => fee >= 0);
    return fees.length ? Math.min(...fees) : null;
  }, [open]);
  const featured = open[0] || rows[0] || null;
  const rest = useMemo(() => rows.filter((row) => row.id !== featured?.id), [rows, featured]);

  const name = profile?.full_name ? profile.full_name.split(' ')[0] : 'يا فندم';

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: SPACE.xxl }} showsVerticalScrollIndicator={false}>
        <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
          <Image source={LOGO} style={styles.logo} resizeMode="contain" />
          <View style={{ flex: 1, alignItems: 'flex-end' }}>
            <Txt size={12} color={COLORS.muted}>
              أهلاً {name}
            </Txt>
            <Txt size={17} weight="bold" style={{ marginTop: 1 }}>
              اطلب من فوه، ووصل لباب البيت
            </Txt>
          </View>
          <View style={styles.townPill}>
            <Icon name="location-sharp" size={12} color={COLORS.orange} />
            <Txt size={11} weight="semi" color={COLORS.ink}>
              فوه
            </Txt>
          </View>
        </View>

        <View style={styles.searchWrap}>
          <View style={styles.searchIcon}>
            <Icon name="search" size={17} color={COLORS.bg} />
          </View>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="بتدور على إيه النهاردة؟"
            placeholderTextColor={COLORS.faint}
            style={styles.searchInput}
            textAlign="right"
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {VERTICALS.map((item) => {
            const active = item.key === vertical;
            return (
              <Pressable
                key={item.key}
                onPress={() => setVertical(item.key)}
                style={({ pressed }) => [
                  styles.chip,
                  active && styles.chipActive,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Icon name={item.icon} size={15} color={active ? COLORS.bg : COLORS.orange} />
                <Txt size={12} weight="semi" color={active ? COLORS.bg : COLORS.ink}>
                  {item.label}
                </Txt>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.statsStrip}>
          <View style={styles.statCell}>
            <Txt size={17} weight="bold" color={COLORS.orange}>
              {open.length}
            </Txt>
            <Txt size={11} color={COLORS.muted}>
              فاتح دلوقتي
            </Txt>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}>
            <Txt size={17} weight="bold">
              {cheapest === null ? '—' : `${cheapest} ج`}
            </Txt>
            <Txt size={11} color={COLORS.muted}>
              أرخص توصيل
            </Txt>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}>
            <Txt size={17} weight="bold">
              {rows.length}
            </Txt>
            <Txt size={11} color={COLORS.muted}>
              في القسم ده
            </Txt>
          </View>
        </View>

        {error ? (
          <View style={styles.errorCard}>
            <Txt size={13} color={COLORS.danger}>
              {error}
            </Txt>
          </View>
        ) : null}

        {featured ? (
          <Pressable
            onPress={() => router.push(`/vendor/${featured.id}`)}
            style={({ pressed }) => [styles.hero, pressed && { opacity: 0.95 }]}
          >
            <Photo
              uri={featured.cover_url}
              icon={typeIcon(featured.type)}
              iconSize={40}
              style={styles.heroImage}
            />
            <View style={styles.heroShade} />
            <View style={styles.heroTop}>
              <View style={styles.heroBadge}>
                <Icon name="flame" size={12} color={COLORS.bg} />
                <Txt size={11} weight="bold" color={COLORS.bg}>
                  الأكثر طلباً
                </Txt>
              </View>
            </View>
            <View style={styles.heroBody}>
              <Txt size={20} weight="bold" numberOfLines={1}>
                {featured.name}
              </Txt>
              <View style={styles.heroMeta}>
                <Stars value={featured.rating} count={featured.rating_count} />
                <View style={styles.dot} />
                <Txt size={12} color={COLORS.muted}>
                  توصيل {Number(featured.delivery_fee || 0)} ج
                </Txt>
                <View style={styles.dot} />
                <Txt size={12} color={featured.is_open ? COLORS.ok : COLORS.danger}>
                  {featured.is_open ? 'فاتح' : 'مقفول'}
                </Txt>
              </View>
            </View>
          </Pressable>
        ) : null}

        <View style={styles.sectionHead}>
          <View style={styles.sectionTitle}>
            <View style={styles.accentBar} />
            <Txt size={17} weight="bold">
              {VERTICALS.find((item) => item.key === vertical)?.label} قريبة منك
            </Txt>
          </View>
          <Txt size={12} color={COLORS.muted}>
            {loading ? 'بنجهّز...' : `${rows.length} متاح`}
          </Txt>
        </View>

        {!loading && rows.length === 0 ? (
          <Empty title="مفيش حاجة هنا لسه" hint="جرّب قسم تاني، أو دور باسم المحل" />
        ) : null}

        <View style={{ paddingHorizontal: SPACE.lg, gap: SPACE.md }}>
          {rest.map((row) => (
            <Pressable
              key={row.id}
              onPress={() => router.push(`/vendor/${row.id}`)}
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.9 }]}
            >
              <Photo uri={row.cover_url} icon={typeIcon(row.type)} style={styles.rowImage} />
              <View style={{ flex: 1 }}>
                <Txt size={15} weight="semi" numberOfLines={1}>
                  {row.name}
                </Txt>
                <View style={styles.rowMeta}>
                  <Icon name="star" size={12} color={COLORS.warn} />
                  <Txt size={11} color={COLORS.muted}>
                    {Number(row.rating || 0).toFixed(1)}
                  </Txt>
                  <View style={styles.dot} />
                  <Txt size={11} color={COLORS.muted}>
                    توصيل {Number(row.delivery_fee || 0)} ج
                  </Txt>
                </View>
                <Txt size={11} color={row.is_open ? COLORS.ok : COLORS.danger} style={{ marginTop: 4 }}>
                  {row.is_open ? 'فاتح دلوقتي' : 'مقفول دلوقتي'}
                </Txt>
              </View>
              <View style={styles.rowArrow}>
                <Txt size={16} color={COLORS.faint}>
                  ‹
                </Txt>
              </View>
            </Pressable>
          ))}
        </View>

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
              سجّل طيار توصيل واختار الطلبات اللي تناسبك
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    paddingHorizontal: SPACE.lg,
    paddingBottom: SPACE.md,
  },
  logo: { width: 40, height: 40 },
  townPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.raised,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACE.md,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  searchWrap: {
    marginHorizontal: SPACE.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingHorizontal: SPACE.md,
    height: 52,
  },
  searchIcon: {
    width: 30,
    height: 30,
    borderRadius: 999,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchInput: { flex: 1, color: COLORS.ink, fontFamily: 'Almarai-Regular', fontSize: 14, paddingVertical: 0 },
  chipsRow: { gap: SPACE.sm, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.md },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingHorizontal: SPACE.lg,
    paddingVertical: 9,
  },
  chipActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  errorCard: {
    marginHorizontal: SPACE.lg,
    backgroundColor: COLORS.dangerSoft,
    borderRadius: RADIUS.md,
    padding: SPACE.md,
  },
  hero: {
    marginHorizontal: SPACE.lg,
    marginTop: SPACE.xs,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  heroImage: { width: '100%', height: 190 },
  heroShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10,10,11,0.35)' },
  heroTop: { position: 'absolute', top: SPACE.md, right: SPACE.md },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.orange,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACE.md,
    paddingVertical: 5,
  },
  heroBody: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: SPACE.lg,
    backgroundColor: 'rgba(10,10,11,0.72)',
  },
  heroMeta: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, marginTop: 6 },
  dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: COLORS.faint },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACE.lg,
    marginTop: SPACE.xs,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingVertical: SPACE.md,
  },
  statCell: { flex: 1, alignItems: 'center', gap: 2 },
  statDivider: { width: 1, height: 26, backgroundColor: COLORS.line },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  accentBar: { width: 4, height: 18, borderRadius: 2, backgroundColor: COLORS.orange },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
    paddingTop: SPACE.xl,
    paddingBottom: SPACE.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.md,
  },
  rowImage: { width: 64, height: 64, borderRadius: RADIUS.sm },
  rowMeta: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  rowArrow: { width: 22, alignItems: 'center' },
  courierCard: {
    marginTop: SPACE.xl,
    marginHorizontal: SPACE.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.warnSoft,
    padding: SPACE.lg,
  },
  courierIcon: {
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
