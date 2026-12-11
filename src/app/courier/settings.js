// The courier's settings: whether he takes orders, the vehicle he registered,
// and where to ask for a change. Nothing here is a toggle that pretends to save
// something the database does not hold.

import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../../components/Icon';
import { Loading, Txt } from '../../components/ui';
import { getMyProvider, putDriverLocation } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { COLORS, FUWWAH, RADIUS, SPACE } from '../../lib/constants';

export default function CourierSettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile } = useAuth();

  const [courier, setCourier] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');

  const load = useCallback(async () => {
    if (!profile?.id) return;
    try {
      setCourier((await getMyProvider(profile.id)) || null);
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

  // "Available" here is the same switch the dashboard uses: it writes the
  // courier's online flag to driver_locations, which is what the dispatch rules
  // read. It is not a local preference.
  const setAvailable = async (value) => {
    if (!courier?.id) return;
    setBusy(true);
    setError('');
    try {
      await putDriverLocation(courier.id, {
        lat: FUWWAH.lat,
        lng: FUWWAH.lng,
        online: value,
      });
      setNote(value ? 'انت ظاهر للطلبات دلوقتي' : 'الطلبات مش هتوصلك لحد ما تفتحها تاني');
    } catch (caught) {
      setError(String(caught?.message || 'مش عارفين نغيّر حالتك'));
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
        <Txt size={19} weight="bold" style={{ flex: 1 }}>
          الإعدادات
        </Txt>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: SPACE.lg, paddingBottom: insets.bottom + 96, gap: SPACE.md }}
      >
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Txt size={13} weight="semi">
                استقبال الطلبات
              </Txt>
              <Txt size={11} color={COLORS.muted} style={{ marginTop: 2 }}>
                {courier?.is_open ? 'مفتوح' : 'مقفول'}
              </Txt>
            </View>
            <Switch
              value={Boolean(courier?.is_open)}
              onValueChange={setAvailable}
              disabled={busy}
              trackColor={{ true: COLORS.orange, false: COLORS.line }}
              thumbColor={COLORS.card}
            />
          </View>
        </View>

        <Pressable onPress={() => router.push('/support')} style={styles.linkRow}>
          <Icon name="construct-outline" size={17} color={COLORS.orange} />
          <View style={{ flex: 1 }}>
            <Txt size={13} weight="semi">
              تغيير المركبة أو البيانات
            </Txt>
            <Txt size={11} color={COLORS.muted} style={{ marginTop: 2 }}>
              ابعت للدعم وهما بيعدّلوا الملف
            </Txt>
          </View>
          <Icon name="chevron-back" size={15} color={COLORS.faint} />
        </Pressable>

        <Pressable onPress={() => router.push('/notifications')} style={styles.linkRow}>
          <Icon name="notifications-outline" size={17} color={COLORS.orange} />
          <Txt size={13} weight="semi" style={{ flex: 1 }}>
            الإشعارات
          </Txt>
          <Icon name="chevron-back" size={15} color={COLORS.faint} />
        </Pressable>

        {note ? (
          <Txt size={12} color={COLORS.ok} align="center">
            {note}
          </Txt>
        ) : null}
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
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACE.md },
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
