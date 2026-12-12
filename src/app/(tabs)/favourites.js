// What the customer saved: shops he orders from often, and single items he does
// not want to hunt for again. Both lists remove in place.

import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import ComplaintButton from '../../components/ComplaintButton';
import Icon from '../../components/Icon';
import Photo from '../../components/Photo';
import { Empty, Stars, Txt } from '../../components/ui';
import {
  getFavouriteItems,
  getFavouriteShops,
  removeFavourite,
  toggleFavouriteItem,
} from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { COLORS, RADIUS, SPACE } from '../../lib/constants';

export default function FavouritesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();

  const [shops, setShops] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!profile?.id) return;
    setError('');
    try {
      const [shopRows, itemRows] = await Promise.all([
        getFavouriteShops(profile.id),
        getFavouriteItems(profile.id),
      ]);
      setShops((shopRows || []).filter((row) => row.providers));
      setItems((itemRows || []).filter((row) => row.listings));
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

  const dropShop = async (row) => {
    try {
      await removeFavourite(profile.id, row.provider_id);
      await load();
    } catch (caught) {
      setError(caught.message);
    }
  };

  const dropItem = async (row) => {
    try {
      await toggleFavouriteItem({ userId: profile.id, listingId: row.listing_id, providerId: row.provider_id });
      await load();
    } catch (caught) {
      setError(caught.message);
    }
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt size={20} weight="bold">
            المفضلة
          </Txt>
          <Txt size={11} color={COLORS.muted}>
            {shops.length} محل و{items.length} صنف
          </Txt>
        </View>
        <ComplaintButton />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: SPACE.lg,
          paddingBottom: SPACE.xxl + insets.bottom + 64,
          gap: SPACE.md,
        }}
        showsVerticalScrollIndicator={false}
      >
        {error ? (
          <Txt size={12} color={COLORS.danger}>
            {error}
          </Txt>
        ) : null}

        <View style={styles.sectionTitle}>
          <View style={styles.accentBar} />
          <Txt size={16} weight="bold">
            محلات
          </Txt>
        </View>

        {!loading && shops.length === 0 ? (
          <Empty title="مفيش محلات محفوظة" hint="افتح أي محل ودوس على القلب وهو هيظهر هنا" />
        ) : null}

        {shops.map((row) => {
          const shop = row.providers;
          return (
            <Pressable
              key={row.id}
              onPress={() => router.push(`/vendor/${shop.id}`)}
              style={styles.shopRow}
            >
              <Photo uri={shop.cover_url} style={styles.shopPhoto} />
              <View style={{ flex: 1 }}>
                <Txt size={14} weight="semi" numberOfLines={1}>
                  {shop.name}
                </Txt>
                <View style={styles.metaRow}>
                  <Stars value={shop.rating} count={shop.rating_count} />
                  <Txt size={11} color={COLORS.muted}>
                    توصيل {Number(shop.delivery_fee || 0)} ج
                  </Txt>
                </View>
                <Txt size={11} color={shop.is_open ? COLORS.ok : COLORS.faint}>
                  {shop.is_open ? 'فاتح دلوقتي' : 'مقفول دلوقتي'}
                </Txt>
              </View>
              <Pressable onPress={() => dropShop(row)} hitSlop={10} testID={`unfav-shop-${shop.id}`}>
                <Icon name="heart" size={18} color={COLORS.danger} />
              </Pressable>
            </Pressable>
          );
        })}

        <View style={[styles.sectionTitle, { marginTop: SPACE.md }]}>
          <View style={styles.accentBar} />
          <Txt size={16} weight="bold">
            أصناف
          </Txt>
        </View>

        {!loading && items.length === 0 ? (
          <Empty title="مفيش أصناف محفوظة" hint="من منيو أي محل، دوس على القلب جنب الصنف" />
        ) : null}

        {items.map((row) => {
          const listing = row.listings;
          return (
            <View key={row.id} style={styles.itemRow}>
              <Photo uri={listing.image_url} style={styles.itemPhoto} />
              <View style={{ flex: 1 }}>
                <Txt size={13} weight="semi" numberOfLines={2}>
                  {listing.title}
                </Txt>
                <Txt size={11} color={COLORS.muted}>
                  {row.providers?.name || ''}
                </Txt>
                <Txt size={13} weight="bold" color={COLORS.orange} style={{ marginTop: 2 }}>
                  {Number(listing.price)} ج
                </Txt>
              </View>
              <Pressable
                onPress={() => router.push(`/vendor/${listing.provider_id || row.provider_id}`)}
                hitSlop={8}
                style={styles.openBtn}
              >
                <Txt size={11} weight="semi" color={COLORS.orange}>
                  افتح المحل
                </Txt>
              </Pressable>
              <Pressable onPress={() => dropItem(row)} hitSlop={10} testID={`unfav-item-${listing.id}`}>
                <Icon name="heart" size={18} color={COLORS.danger} />
              </Pressable>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACE.sm,
    paddingHorizontal: SPACE.lg,
    paddingBottom: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  accentBar: { width: 3, height: 16, borderRadius: 2, backgroundColor: COLORS.orange },
  shopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    padding: SPACE.sm,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  shopPhoto: { width: 62, height: 62, borderRadius: RADIUS.md },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    padding: SPACE.sm,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  itemPhoto: { width: 50, height: 50, borderRadius: RADIUS.sm },
  openBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.orange,
  },
});
