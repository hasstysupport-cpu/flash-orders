import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import Button from '../../components/Button';
import Field from '../../components/Field';
import { ErrorNote, Txt } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { APP, COLORS, EGYPT_PHONE, MIN_PASSWORD, RADIUS, SPACE } from '../../lib/constants';
import { isConfigured } from '../../lib/supabase';

// His Flash lockup, on the black it was drawn on. No plate, no tint.
const LOGO = require('../../../assets/images/logo.png');

const ROLES = [
  { key: 'customer', label: 'عميل', hint: 'اطلب من المحلات' },
  { key: 'driver', label: 'طيار', hint: 'استلم طلبات' },
];

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [role, setRole] = useState('customer');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError('');

    if (!EGYPT_PHONE.test(phone.trim())) {
      setError('رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015');
      return;
    }
    if (password.length < MIN_PASSWORD) {
      setError('الباسورد لازم 6 حروف أو أكتر');
      return;
    }

    setBusy(true);
    try {
      await signIn(phone.trim(), password);
      // The account's own role decides the screen; this only points the way in.
      router.replace(role === 'driver' ? '/driver' : '/');
    } catch (caught) {
      const message = String(caught?.message || '');
      if (message.toLowerCase().includes('invalid login')) {
        setError('الرقم أو الباسورد غلط. لو لسه مسجلتش، اعمل حساب جديد');
      } else if (message.toLowerCase().includes('not confirmed')) {
        setError('الحساب ده محتاج تفعيل. كلّم الدعم وهو يفعّلهولك.');
      } else {
        setError(message || 'مش عارفين ندخلك دلوقتي، جرّب تاني');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.bg}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={styles.brand}>
            <Image source={LOGO} style={styles.logo} resizeMode="contain" />
            <Txt size={14} align="center" color={COLORS.muted} style={{ marginTop: SPACE.sm }}>
              {APP.tagline_ar}
            </Txt>
          </View>

          <View style={styles.card}>
            {!isConfigured ? (
              <View style={{ marginBottom: SPACE.md }}>
                <ErrorNote message="الخدمة مش متاحة دلوقتي. جرّب تاني بعد شوية." />
              </View>
            ) : null}

            <Txt size={12} color={COLORS.muted} style={{ marginBottom: SPACE.sm }}>
              داخل كإيه؟
            </Txt>
            <View style={styles.roles}>
              {ROLES.map((item) => {
                const active = role === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setRole(item.key)}
                    style={[styles.role, active && styles.roleActive]}
                  >
                    <Txt size={14} weight="bold" color={active ? COLORS.onAccent : COLORS.muted}>
                      {item.label}
                    </Txt>
                    <Txt size={10} color={active ? 'rgba(0,0,0,0.62)' : COLORS.faint}>
                      {item.hint}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>

            <Field
              label="رقم الموبايل"
              value={phone}
              onChangeText={setPhone}
              placeholder="01xxxxxxxxx"
              keyboardType="phone-pad"
              maxLength={11}
            />
            <Field
              label="الباسورد"
              value={password}
              onChangeText={setPassword}
              placeholder="••••••"
              secureTextEntry
            />

            <ErrorNote message={error} />

            <Button
              label="دخول"
              onPress={submit}
              loading={busy}
              disabled={!isConfigured}
              style={{ marginTop: SPACE.sm }}
            />

            {/* These were <Link asChild> wrapping a <Txt>: the text swallowed the
                press and both links did nothing. A Pressable is the thing that
                actually receives the tap. */}
            <View style={{ marginTop: SPACE.lg, alignItems: 'center', gap: SPACE.md }}>
              <Pressable
                onPress={() => router.push(`/register?role=${role}`)}
                testID="go-register"
                hitSlop={10}
              >
                <Txt size={14} weight="semi" color={COLORS.orange}>
                  معندكش حساب؟ سجّل
                </Txt>
              </Pressable>
              <Pressable onPress={() => router.push('/forgot')} testID="go-forgot" hitSlop={10}>
                <Txt size={13} color={COLORS.muted}>
                  نسيت الباسورد؟
                </Txt>
              </Pressable>
            </View>
          </View>

          <Txt size={11} color={COLORS.faint} align="center" style={{ marginTop: SPACE.xl }}>
            {APP.name_en} — نسخة تجريبية للمستثمرين
          </Txt>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: COLORS.bg },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingTop: SPACE.xxl,
    paddingBottom: SPACE.xxl,
  },
  brand: { alignItems: 'center', paddingHorizontal: SPACE.xl },
  logo: { width: 260, height: 150 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.lg,
    marginHorizontal: SPACE.lg,
    marginTop: SPACE.xl,
  },
  roles: { flexDirection: 'row', gap: SPACE.sm, marginBottom: SPACE.lg },
  role: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACE.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.bg,
    gap: 2,
  },
  // The selected chip wears the same amber as every other chosen thing in the
  // app (the vehicle chips on the courier form, the category chips on a
  // complaint); the brand red stays for the logo and for destructive actions.
  roleActive: {
    backgroundColor: COLORS.orange,
    borderColor: COLORS.orange,
    shadowColor: COLORS.orange,
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
});
