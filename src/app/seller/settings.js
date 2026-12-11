// Shop settings: the things a seller has to be able to change himself — the
// photo the customer sees, the words about his shop, when he is open, the
// minimum order and the delivery fee he charges.

import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../../components/Icon';
import { Loading, Txt } from '../../components/ui';
import { getMyProvider, updateMyProvider, uploadImage } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { COLORS, FONTS, RADIUS, SPACE } from '../../lib/constants';

export default function SellerSettings() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [shop, setShop] = useState(null);
  const [draft, setDraft] = useState({ bio: '', min_order: '', delivery_fee: '', open_time: '', close_time: '' });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    if (!user?.id) return;
    try {
      const provider = await getMyProvider(user.id);
      setShop(provider);
      if (provider) {
        setDraft({
          bio: provider.bio || '',
          min_order: String(provider.min_order ?? ''),
          delivery_fee: String(provider.delivery_fee ?? ''),
          open_time: provider.open_time || '',
          close_time: provider.close_time || '',
        });
      }
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const pickCover = async () => {
    setError('');
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError('محتاجين إذن الصور علشان تغيّر صورة المحل');
        return;
      }
      const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
      if (picked.canceled || !picked.assets?.length) return;
      setBusy(true);
      const url = await uploadImage(user.id, picked.assets[0].uri, 'covers');
      await updateMyProvider(shop.id, { cover_url: url });
      await load();
      setSaved(true);
    } catch (caught) {
      setError(caught.message);
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      await updateMyProvider(shop.id, {
        bio: draft.bio.trim() || null,
        min_order: Number(draft.min_order) || 0,
        delivery_fee: Number(draft.delivery_fee) || 0,
        open_time: draft.open_time.trim() || null,
        close_time: draft.close_time.trim() || null,
      });
      setSaved(true);
      await load();
    } catch (caught) {
      setError(caught.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.root}>
        <Loading />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Icon name="chevron-forward" size={22} color={COLORS.ink} />
        </Pressable>
        <Txt size={17} weight="bold">
          إعدادات المحل
        </Txt>
        <View style={{ width: 22 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: SPACE.lg, paddingBottom: insets.bottom + SPACE.xxl, gap: SPACE.md }}>
        <View style={styles.card}>
          <Txt size={12} weight="semi" color={COLORS.muted}>
            صورة المحل
          </Txt>
          {shop?.cover_url ? <Image source={{ uri: shop.cover_url }} style={styles.cover} /> : null}
          <Pressable onPress={pickCover} disabled={busy} testID="seller-cover" style={styles.secondary}>
            <Icon name="camera-outline" size={15} color={COLORS.orange} />
            <Txt size={12} color={COLORS.orange}>
              {shop?.cover_url ? 'غيّر الصورة' : 'ضيف صورة للمحل'}
            </Txt>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Txt size={12} weight="semi" color={COLORS.muted}>
            كلام عن المحل
          </Txt>
          <TextInput
            value={draft.bio}
            onChangeText={(value) => setDraft((row) => ({ ...row, bio: value }))}
            multiline
            textAlign="right"
            style={styles.input}
            placeholder="مثال: مشويات على الفحم، الطلب بياخد 20 دقيقة"
            placeholderTextColor={COLORS.faint}
          />
        </View>

        <View style={styles.card}>
          <Txt size={12} weight="semi" color={COLORS.muted}>
            وقت الشغل
          </Txt>
          <View style={styles.row}>
            <TextInput
              value={draft.open_time}
              onChangeText={(value) => setDraft((row) => ({ ...row, open_time: value }))}
              placeholder="من 10:00 ص"
              placeholderTextColor={COLORS.faint}
              style={[styles.input, { flex: 1 }]}
              textAlign="center"
            />
            <TextInput
              value={draft.close_time}
              onChangeText={(value) => setDraft((row) => ({ ...row, close_time: value }))}
              placeholder="لـ 12:00 م"
              placeholderTextColor={COLORS.faint}
              style={[styles.input, { flex: 1 }]}
              textAlign="center"
            />
          </View>
        </View>

        <View style={styles.card}>
          <Txt size={12} weight="semi" color={COLORS.muted}>
            أقل طلب ورسوم التوصيل
          </Txt>
          <View style={styles.row}>
            <TextInput
              value={draft.min_order}
              onChangeText={(value) => setDraft((row) => ({ ...row, min_order: value }))}
              keyboardType="numeric"
              placeholder="أقل طلب"
              placeholderTextColor={COLORS.faint}
              style={[styles.input, { flex: 1 }]}
              textAlign="center"
            />
            <TextInput
              value={draft.delivery_fee}
              onChangeText={(value) => setDraft((row) => ({ ...row, delivery_fee: value }))}
              keyboardType="numeric"
              placeholder="التوصيل"
              placeholderTextColor={COLORS.faint}
              style={[styles.input, { flex: 1 }]}
              textAlign="center"
            />
          </View>
          <Txt size={10} color={COLORS.faint}>
            الرسوم دي اللي بتتضاف على الطلب، والعميل بيشوفها قبل ما يطلب.
          </Txt>
        </View>

        {error ? (
          <Txt size={12} color={COLORS.danger} align="center">
            {error}
          </Txt>
        ) : null}
        {saved ? (
          <Txt size={12} color={COLORS.ok} align="center">
            اتسجل
          </Txt>
        ) : null}

        <Pressable onPress={save} disabled={busy} testID="save-shop-settings" style={styles.primary}>
          <Txt size={14} weight="bold" color={COLORS.bg}>
            {busy ? 'بنسجل…' : 'احفظ'}
          </Txt>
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
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
    paddingBottom: SPACE.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  card: { backgroundColor: COLORS.card, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.line, padding: SPACE.md, gap: SPACE.sm },
  cover: { width: '100%', height: 150, borderRadius: RADIUS.sm },
  row: { flexDirection: 'row', gap: SPACE.sm },
  input: {
    minHeight: 44,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.bg,
    color: COLORS.ink,
    fontFamily: FONTS.regular,
    fontSize: 13,
    paddingHorizontal: 10,
    paddingVertical: 8,
    textAlignVertical: 'top',
    writingDirection: 'rtl',
  },
  secondary: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'flex-end' },
  primary: { backgroundColor: COLORS.orange, borderRadius: RADIUS.md, paddingVertical: 14, alignItems: 'center' },
});
