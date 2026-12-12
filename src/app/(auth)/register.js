import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';

import Button from '../../components/Button';
import Field from '../../components/Field';
import { ErrorNote, Txt } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { approveMyDriverProfile } from '../../lib/api';
import { supabase } from '../../lib/supabase';
import { COLORS, EGYPT_PHONE, EMAIL_RE, MIN_PASSWORD, SPACE } from '../../lib/constants';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams();
  const asDriver = params.role === 'driver';

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  // The form is taller than a 360x800 phone, so a field that fails can be below
  // the fold while the error is already on screen. Each field reports where it
  // sits in the content, and a failed submit scrolls to the one that needs him.
  const scroller = useRef(null);
  const offsets = useRef({});
  const remember = (key) => (event) => {
    offsets.current[key] = event.nativeEvent.layout.y;
  };
  const showField = (key) => {
    const y = offsets.current[key];
    if (typeof y === 'number') {
      scroller.current?.scrollTo({ y: Math.max(y - 24, 0), animated: true });
    }
  };

  const submit = async () => {
    setError('');
    setNote('');

    if (fullName.trim().length < 3) {
      setError('اكتب اسمك بالكامل');
      showField('fullName');
      return;
    }
    if (!EGYPT_PHONE.test(phone.trim())) {
      setError('رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015');
      showField('phone');
      return;
    }
    // The email is the only address we can reach the customer on if he loses
    // his password, so it is required and has to look like an address.
    if (!EMAIL_RE.test(email.trim())) {
      setError('اكتب إيميل صح، هنستخدمه لو نسيت الباسورد');
      showField('email');
      return;
    }
    if (password.length < MIN_PASSWORD) {
      setError('الباسورد لازم 6 حروف أو أكتر');
      showField('password');
      return;
    }
    if (password !== confirm) {
      setError('الباسورد مش متطابق');
      showField('confirm');
      return;
    }

    setBusy(true);
    try {
      const result = await signUp(phone.trim(), password, fullName.trim());

      if (result?.session) {
        // Keep the real address on the profile. The auth identity stays the
        // phone (phoneToEmail), so this column is what support and any reset
        // mail use to reach him.
        await supabase
          .from('profiles')
          .update({ email: email.trim().toLowerCase() })
          .eq('id', result.session.user.id)
          .then(() => null, () => null);
        await supabase.auth
          .updateUser({ data: { email: email.trim().toLowerCase() } })
          .catch(() => null);
      }

      if (result?.session) {
        // A driver account needs two more rows before the app can use it: the
        // driver role on the profile, and a provider row of type driver that the
        // ride policies check. It starts pending until an admin approves it.
        if (asDriver) {
          await supabase.from('profiles').update({ role: 'driver' }).eq('id', result.session.user.id);
          await supabase.from('providers').insert({
            owner_id: result.session.user.id,
            type: 'driver',
            name: fullName.trim(),
            phone: phone.trim(),
            status: 'pending',
            vehicle_type: 'tuktuk',
            base_price: 15,
            is_bot: false,
          });
          await approveMyDriverProfile().catch(() => null);
          router.replace('/courier');
          return;
        }
        router.replace('/');
        return;
      }

      setNote('الحساب اتعمل، بس محتاج تفعيل. كلّم الدعم.');
    } catch (caught) {
      const message = String(caught?.message || '');
      if (message.toLowerCase().includes('already')) {
        setError('الرقم ده مسجل قبل كده، جرّب تسجّل دخول');
      } else {
        setError(message || 'مش عارفين نعمل الحساب دلوقتي');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        ref={scroller}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: SPACE.xl, paddingTop: SPACE.xxl, paddingBottom: SPACE.xxl }}
      >
        <Txt size={26} weight="bold">
          {asDriver ? 'حساب طيار جديد' : 'حساب جديد'}
        </Txt>
        <Txt size={14} color={COLORS.muted} style={{ marginTop: SPACE.xs, marginBottom: SPACE.xl }}>
          {asDriver ? 'سجّل وابعت طلب التفعيل، وبعدها تستقبل المشاوير' : 'رقمك هو حسابك، والإيميل للاسترجاع بس'}
        </Txt>

        <View onLayout={remember('fullName')}>
          <Field label="الاسم" value={fullName} onChangeText={setFullName} placeholder="اسمك زي ما تحب" />
        </View>
        <View onLayout={remember('phone')}>
          <Field
            label="رقم الموبايل"
            value={phone}
            onChangeText={setPhone}
            placeholder="01xxxxxxxxx"
            keyboardType="phone-pad"
            maxLength={11}
          />
        </View>
        <View onLayout={remember('email')}>
          <Field
            label="الإيميل"
            value={email}
            onChangeText={setEmail}
            placeholder="name@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>
        <View onLayout={remember('password')}>
          <Field
            label="الباسورد"
            value={password}
            onChangeText={setPassword}
            placeholder="6 حروف على الأقل"
            secureTextEntry
          />
        </View>
        <View onLayout={remember('confirm')}>
          <Field
            label="تأكيد الباسورد"
            value={confirm}
            onChangeText={setConfirm}
            placeholder="اكتبه تاني"
            secureTextEntry
          />
        </View>

        <ErrorNote message={error} />

        {note ? (
          <View style={{ marginTop: SPACE.md }}>
            <Txt size={13} color={COLORS.ok}>
              {note}
            </Txt>
          </View>
        ) : null}

        <Button label="سجّل" onPress={submit} loading={busy} style={{ marginTop: SPACE.md }} />

        <View style={{ marginTop: SPACE.lg, alignItems: 'center' }}>
          <Pressable onPress={() => router.back()} hitSlop={10}>
            <Txt size={14} weight="semi" color={COLORS.accent}>
              عندك حساب؟ ادخل
            </Txt>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
