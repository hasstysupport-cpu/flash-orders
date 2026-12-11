// فتح متجر — a seller lists himself. The application goes in as 'pending' and
// only the admin dashboard can approve it, which is what makes the admin panel
// the thing that actually controls the platform.

import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../../components/Icon';
import { Txt } from '../../components/ui';
import { createProviderApplication, getAreas, getCategories } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { COLORS, RADIUS, SPACE, VERTICALS } from '../../lib/constants';

export default function SellerJoin() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [type, setType] = useState('restaurant');
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [phone, setPhone] = useState('');
  const [areas, setAreas] = useState([]);
  const [areaId, setAreaId] = useState(null);
  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const load = useCallback(async () => {
    try {
      const [areaRows, categoryRows] = await Promise.all([getAreas(), getCategories(type)]);
      setAreas(areaRows || []);
      setCategories(categoryRows || []);
      setAreaId((current) => current ?? areaRows?.[0]?.id ?? null);
    } catch {
      setAreas([]);
    }
  }, [type]);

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
        type,
        name: name.trim(),
        bio: bio.trim(),
        phone: phone.trim() || null,
        areaId,
        categoryId,
      });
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
            طلبك وصل للإدارة
          </Txt>
          <Txt size={13} color={COLORS.muted} align="center" style={{ marginTop: SPACE.sm, lineHeight: 21 }}>
            أول ما يتم الاعتماد، هتلاقي متجرك في الرئيسية وتقدر تستقبل طلبات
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
            افتح متجر على فلاش
          </Txt>
          <Txt size={12} color={COLORS.muted}>
            اعرض شغلك، واختار عمولة أو اشتراك
          </Txt>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: SPACE.lg, paddingBottom: SPACE.xxl, gap: SPACE.md }}>
        <View style={styles.chips}>
          {VERTICALS.map((item) => {
            const active = item.key === type;
            return (
              <Pressable
                key={item.key}
                onPress={() => setType(item.key)}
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

        <Field label="اسم المتجر">
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="مثال: مطعم البركة"
            placeholderTextColor={COLORS.faint}
            style={styles.input}
            textAlign="right"
          />
        </Field>

        <Field label="بتقدم إيه">
          <TextInput
            value={bio}
            onChangeText={setBio}
            placeholder="سطرين عن شغلك"
            placeholderTextColor={COLORS.faint}
            multiline
            style={[styles.input, { height: 84, textAlignVertical: 'top' }]}
            textAlign="right"
          />
        </Field>

        <Field label="رقم الموبايل">
          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder="01xxxxxxxxx"
            keyboardType="phone-pad"
            placeholderTextColor={COLORS.faint}
            style={styles.input}
            textAlign="right"
          />
        </Field>

        <Field label="المنطقة">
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
        </Field>

        {categories.length ? (
          <Field label="النوع">
            <View style={styles.chips}>
              {categories.slice(0, 8).map((category) => {
                const active = category.id === categoryId;
                return (
                  <Pressable
                    key={category.id}
                    onPress={() => setCategoryId(category.id)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Txt size={12} weight="semi" color={active ? COLORS.bg : COLORS.ink}>
                      {category.name}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
          </Field>
        ) : null}

        <View style={styles.note}>
          <Icon name="information-circle-outline" size={15} color={COLORS.muted} />
          <Txt size={11} color={COLORS.muted} style={{ flex: 1, lineHeight: 18 }}>
            فلاش منصة وسيطة: إنت اللي بتحدد سعرك وتوصيلك، والفلوس بتتقبض كاش من العميل. إحنا بنعرض وبنوصل الطلب بس.
          </Txt>
        </View>

        {error ? (
          <Txt size={12} color={COLORS.danger} align="center">
            {error}
          </Txt>
        ) : null}

        <Pressable onPress={submit} disabled={sending || !name.trim()} style={[styles.primary, (sending || !name.trim()) && { opacity: 0.5 }]}>
          <Txt size={15} weight="bold" color={COLORS.bg}>
            {sending ? 'بنبعت...' : 'ابعت الطلب'}
          </Txt>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function Field({ label, children }) {
  return (
    <View>
      <Txt size={13} weight="semi" style={{ marginBottom: SPACE.sm }}>
        {label}
      </Txt>
      {children}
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
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingHorizontal: SPACE.md,
    paddingVertical: 8,
  },
  chipActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  input: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.line,
    color: COLORS.ink,
    fontFamily: 'Almarai-Regular',
    fontSize: 13,
    paddingHorizontal: SPACE.md,
    height: 48,
  },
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
