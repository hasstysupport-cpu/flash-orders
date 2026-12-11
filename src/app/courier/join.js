// التسجيل كطيار توصيل — a courier signs himself up, picks his vehicle, and
// waits for the admin to approve him. Until then the board is empty, because the
// policies only let an approved courier see unclaimed orders.

import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../../components/Icon';
import { Txt } from '../../components/ui';
import { createProviderApplication, getAreas } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { COLORS, RADIUS, SPACE } from '../../lib/constants';

const VEHICLES = [
  { id: 'tuktuk', label: 'توك توك', icon: 'car-sport-outline' },
  { id: 'car', label: 'عربية', icon: 'car-outline' },
];

export default function CourierJoin() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, refreshProfile } = useAuth();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicle, setVehicle] = useState('tuktuk');
  const [areas, setAreas] = useState([]);
  const [areaId, setAreaId] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const load = useCallback(async () => {
    try {
      const rows = await getAreas();
      setAreas(rows || []);
      setAreaId((current) => current ?? rows?.[0]?.id ?? null);
    } catch {
      setAreas([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async () => {
    if (!user?.id || !name.trim() || sending) return;
    setSending(true);
    setError('');
    try {
      await createProviderApplication({
        ownerId: user.id,
        type: 'driver',
        name: name.trim(),
        bio: '',
        phone: phone.trim() || null,
        areaId,
        categoryId: null,
        vehicleType: vehicle,
      });
      await refreshProfile?.();
      setDone(true);
    } catch (caught) {
      setError(caught.message);
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <View style={styles.root}>
        <View style={[styles.doneBox, { paddingTop: insets.top + SPACE.xxl }]}>
          <View style={styles.doneIcon}>
            <Icon name="checkmark" size={28} color={COLORS.bg} />
          </View>
          <Txt size={19} weight="bold" align="center" style={{ marginTop: SPACE.lg }}>
            تمام، طلبك وصل
          </Txt>
          <Txt size={13} color={COLORS.muted} align="center" style={{ marginTop: SPACE.sm, lineHeight: 21 }}>
            أول ما الإدارة تعتمد حسابك، هتقدر تفتح لوحة الطيار وتستلم طلبات
          </Txt>
          <Pressable onPress={() => router.replace('/')} style={[styles.primary, { marginTop: SPACE.xl }]}>
            <Txt size={14} weight="bold" color={COLORS.bg}>
              رجوع للرئيسية
            </Txt>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Icon name="chevron-forward" size={22} color={COLORS.ink} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Txt size={19} weight="bold">
            سجّل طيار توصيل
          </Txt>
          <Txt size={12} color={COLORS.muted}>
            استلم طلبات المحلات في فوه
          </Txt>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: SPACE.lg, paddingBottom: SPACE.xxl, gap: SPACE.md }}>
        <View style={styles.card}>
          <Txt size={13} weight="semi">
            اسمك
          </Txt>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="الاسم اللي هيظهر للعميل"
            placeholderTextColor={COLORS.faint}
            style={styles.input}
            textAlign="right"
          />
        </View>

        <View style={styles.card}>
          <Txt size={13} weight="semi">
            رقم الموبايل
          </Txt>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder="01xxxxxxxxx"
            keyboardType="phone-pad"
            placeholderTextColor={COLORS.faint}
            style={styles.input}
            textAlign="right"
          />
        </View>

        <View style={styles.card}>
          <Txt size={13} weight="semi">
            بتروّح بإيه
          </Txt>
          <View style={styles.chips}>
            {VEHICLES.map((item) => {
              const active = item.id === vehicle;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setVehicle(item.id)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Icon name={item.icon} size={15} color={active ? COLORS.bg : COLORS.orange} />
                  <Txt size={12} weight="semi" color={active ? COLORS.bg : COLORS.ink}>
                    {item.label}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <Txt size={13} weight="semi">
            منطقة الشغل
          </Txt>
          <View style={styles.chips}>
            {areas.slice(0, 8).map((area) => {
              const active = area.id === areaId;
              return (
                <Pressable
                  key={area.id}
                  onPress={() => setAreaId(area.id)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Txt size={12} weight="semi" color={active ? COLORS.bg : COLORS.ink}>
                    {area.name}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.note}>
          <Icon name="information-circle-outline" size={15} color={COLORS.muted} />
          <Txt size={11} color={COLORS.muted} style={{ flex: 1, lineHeight: 18 }}>
            إنت بتتفق مع العميل والمحل، وفلوس الطلب بتتقبض كاش. فلاش بتربط الطلب بالطيار بس.
          </Txt>
        </View>

        {error ? (
          <Txt size={12} color={COLORS.danger} align="center">
            {error}
          </Txt>
        ) : null}

        <Pressable
          onPress={submit}
          disabled={sending || !name.trim()}
          style={[styles.primary, (sending || !name.trim()) && { opacity: 0.5 }]}
        >
          <Txt size={15} weight="bold" color={COLORS.bg}>
            {sending ? 'بنبعت...' : 'ابعت الطلب'}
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
    gap: SPACE.md,
    paddingHorizontal: SPACE.lg,
    paddingBottom: SPACE.md,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.lg,
    gap: SPACE.sm,
  },
  input: {
    height: 46,
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.line,
    color: COLORS.ink,
    fontFamily: 'Almarai-Regular',
    fontSize: 13,
    paddingHorizontal: SPACE.md,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm, marginTop: SPACE.xs },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingHorizontal: SPACE.md,
    paddingVertical: 8,
  },
  chipActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  note: {
    flexDirection: 'row',
    gap: SPACE.sm,
    alignItems: 'flex-start',
    backgroundColor: COLORS.raised,
    borderRadius: RADIUS.sm,
    padding: SPACE.md,
  },
  primary: {
    backgroundColor: COLORS.orange,
    borderRadius: RADIUS.md,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBox: { paddingHorizontal: SPACE.xl, alignItems: 'center' },
  doneIcon: {
    width: 64,
    height: 64,
    borderRadius: 999,
    backgroundColor: COLORS.ok,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
