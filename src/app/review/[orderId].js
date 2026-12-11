// One review per delivered order: stars, a comment, and photos straight from
// the phone. Every step reports its own failure instead of a generic error, so
// a photo that fails to upload never turns into a silent review without one.

import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../../components/Icon';
import { Loading, Txt } from '../../components/ui';
import { getOrder, getOrderReview, submitReview, uploadReviewPhoto } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { COLORS, RADIUS, SPACE } from '../../lib/constants';

export default function ReviewScreen() {
  const { orderId } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();

  const [order, setOrder] = useState(null);
  const [existing, setExisting] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const load = useCallback(async () => {
    try {
      const [row, review] = await Promise.all([getOrder(orderId), getOrderReview(orderId)]);
      setOrder(row);
      setExisting(review);
      if (review) {
        setRating(review.rating);
        setComment(review.comment || '');
        setPhotos(review.photos || []);
      }
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load]);

  const pick = async () => {
    setError('');
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permission.status !== 'granted') {
        setError('محتاجين إذن الصور علشان ترفع صورة مع التقييم');
        return;
      }
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.7,
        allowsMultipleSelection: true,
        selectionLimit: 3,
      });
      if (picked.canceled) return;
      const uris = picked.assets.map((asset) => asset.uri);
      setBusy(true);
      const uploaded = [];
      for (const uri of uris) {
        uploaded.push(await uploadReviewPhoto(profile.id, uri));
      }
      setPhotos((current) => [...current, ...uploaded].slice(0, 3));
    } catch (caught) {
      setError('الصورة ما اترفعتش: ' + caught.message);
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await submitReview({
        orderId,
        customerId: profile.id,
        providerId: order.provider_id,
        rating,
        comment,
        photos,
      });
      setDone(true);
      // The receipt comes after the rating, so the customer lands on the paper
      // he can share, print or keep, not back on the shop.
      setTimeout(() => router.replace(`/receipt/${orderId}`), 600);
    } catch (caught) {
      setError(String(caught?.message || 'مش عارفين نحفظ التقييم'));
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
        <Txt size={19} weight="bold">
          قيّم الطلب
        </Txt>
      </View>

      <ScrollView contentContainerStyle={{ padding: SPACE.lg, gap: SPACE.md, paddingBottom: SPACE.xxl }}>
        <View style={styles.card}>
          <Txt size={14} weight="semi">
            {order?.providers?.name || 'المحل'}
          </Txt>
          <Txt size={11} color={COLORS.muted} style={{ marginTop: 2 }}>
            طلب رقم {String(orderId).slice(0, 8)}
          </Txt>

          <View style={styles.stars}>
            {[1, 2, 3, 4, 5].map((value) => (
              <Pressable key={value} onPress={() => setRating(value)} hitSlop={6}>
                <Icon
                  name={value <= rating ? 'star' : 'star-outline'}
                  size={30}
                  color={value <= rating ? COLORS.orange : COLORS.faint}
                />
              </Pressable>
            ))}
          </View>

          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder="اكتب رأيك في الأكل والخدمة"
            placeholderTextColor={COLORS.faint}
            multiline
            style={styles.input}
            textAlign="right"
          />

          <View style={styles.photoRow}>
            {photos.map((uri) => (
              <Image key={uri} source={{ uri }} style={styles.photo} />
            ))}
            {photos.length < 3 ? (
              <Pressable onPress={pick} disabled={busy} style={[styles.photoAdd, busy && { opacity: 0.5 }]}>
                <Icon name="camera-outline" size={18} color={COLORS.orange} />
                <Txt size={10} color={COLORS.muted}>
                  صورة
                </Txt>
              </Pressable>
            ) : null}
          </View>

          {error ? (
            <Txt size={12} color={COLORS.danger} style={{ marginTop: SPACE.sm }}>
              {error}
            </Txt>
          ) : null}

          {existing && !done ? (
            <Txt size={12} color={COLORS.muted} style={{ marginTop: SPACE.sm }}>
              قيّمت الطلب ده قبل كده — تعديلك هيحل محل التقييم القديم.
            </Txt>
          ) : null}

          {done ? (
            <Txt size={13} color={COLORS.ok} style={{ marginTop: SPACE.sm }}>
              تم — التقييم اتحفظ، دي فاتورتك
            </Txt>
          ) : null}

          <Pressable
            onPress={submit}
            disabled={busy || done}
            style={[styles.submit, (busy || done) && { opacity: 0.5 }]}
          >
            <Txt size={15} weight="bold" color={COLORS.bg}>
              {busy ? 'بنحفظ...' : existing ? 'حدّث التقييم' : 'ابعت التقييم'}
            </Txt>
          </Pressable>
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
  stars: { flexDirection: 'row', gap: SPACE.sm, marginTop: SPACE.md, justifyContent: 'center' },
  input: {
    marginTop: SPACE.md,
    minHeight: 90,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.bg,
    color: COLORS.ink,
    fontFamily: 'Rubik-Regular',
    fontSize: 13,
    padding: SPACE.md,
    textAlignVertical: 'top',
  },
  photoRow: { flexDirection: 'row', gap: SPACE.sm, marginTop: SPACE.md, flexWrap: 'wrap' },
  photo: { width: 64, height: 64, borderRadius: RADIUS.sm },
  photoAdd: {
    width: 64,
    height: 64,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  submit: {
    marginTop: SPACE.lg,
    height: 52,
    borderRadius: 12,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
