import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';

import Button from '../../components/Button';
import Field from '../../components/Field';
import { Card, ErrorNote, Txt } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { COLORS, EGYPT_PHONE, MIN_PASSWORD, SPACE } from '../../lib/constants';

// Recovery works off a one-time code the support desk issues in the panel.
// Email delivery is not configured on the project yet (no custom SMTP), so the
// screen says that plainly instead of pretending a message went out.
export default function ForgotScreen() {
  const router = useRouter();

  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const askSupport = () => {
    setError('');
    if (!EGYPT_PHONE.test(phone.trim())) {
      setError('اكتب رقم الموبايل اللي سجلت بيه');
      return;
    }
    setStep('code');
  };

  const save = async () => {
    setError('');
    if (password.length < MIN_PASSWORD) {
      setError('الباسورد الجديد لازم 6 حروف أو أكتر');
      return;
    }
    if (password !== confirm) {
      setError('الباسورد مش متطابق');
      return;
    }

    setBusy(true);
    try {
      const { error: rpcError } = await supabase.rpc('consume_password_reset', {
        p_phone: phone.trim(),
        p_code: code.trim(),
        p_new_password: password,
      });
      if (rpcError) {
        const message = String(rpcError.message || '');
        if (message.includes('wrong code')) setError('الكود غلط، راجعه مع الدعم');
        else if (message.includes('no active reset')) setError('الكود انتهت صلاحيته، اطلب كود جديد');
        else if (message.includes('too many tries')) setError('جرّبت كتير، اطلب كود جديد');
        else setError('مش عارفين نغيّر الباسورد دلوقتي');
        return;
      }
      setStep('done');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={{ padding: SPACE.xl, paddingTop: SPACE.xxl }}>
        <Txt size={26} weight="bold">
          استرجاع الباسورد
        </Txt>

        {step === 'phone' ? (
          <>
            <Txt size={14} color={COLORS.muted} style={{ marginTop: SPACE.xs, marginBottom: SPACE.lg }}>
              اكتب رقمك، وهنعمل لك كود من الدعم تدخل بيه وتحط باسورد جديد.
            </Txt>
            <Card>
              <Txt size={13} color={COLORS.muted}>
                رسايل الاسترجاع على الإيميل لسه مش متفعّلة في النسخة دي، فالكود بيجي من الدعم على
                تليفونك. لما نفعّل الإرسال هيتغير ده لوحده.
              </Txt>
            </Card>
            <View style={{ marginTop: SPACE.lg }}>
              <Field
                label="رقم الموبايل"
                value={phone}
                onChangeText={setPhone}
                placeholder="01xxxxxxxxx"
                keyboardType="phone-pad"
                maxLength={11}
              />
            </View>
            <ErrorNote message={error} />
            <Button label="التالي" onPress={askSupport} style={{ marginTop: SPACE.md }} />
          </>
        ) : null}

        {step === 'code' ? (
          <>
            <Txt size={14} color={COLORS.muted} style={{ marginTop: SPACE.xs, marginBottom: SPACE.lg }}>
              كلّم الدعم على 01000000000 وقول الرقم {phone}، وهيديك كود 6 أرقام صالح 30 دقيقة.
            </Txt>
            <Field
              label="الكود"
              value={code}
              onChangeText={setCode}
              placeholder="6 أرقام"
              keyboardType="number-pad"
              maxLength={6}
            />
            <Field
              label="الباسورد الجديد"
              value={password}
              onChangeText={setPassword}
              placeholder="6 حروف على الأقل"
              secureTextEntry
            />
            <Field
              label="تأكيد الباسورد"
              value={confirm}
              onChangeText={setConfirm}
              placeholder="اكتبه تاني"
              secureTextEntry
            />
            <ErrorNote message={error} />
            <Button label="غيّر الباسورد" onPress={save} loading={busy} style={{ marginTop: SPACE.md }} />
            <Pressable onPress={() => setStep('phone')} hitSlop={10} style={{ marginTop: SPACE.md, alignItems: 'center' }}>
              <Txt size={13} color={COLORS.muted}>
                غيّر الرقم
              </Txt>
            </Pressable>
          </>
        ) : null}

        {step === 'done' ? (
          <>
            <Card>
              <Txt size={15} weight="semi" color={COLORS.ok}>
                الباسورد اتغيّر
              </Txt>
              <Txt size={14} color={COLORS.muted} style={{ marginTop: SPACE.sm }}>
                ادخل برقمك والباسورد الجديد.
              </Txt>
            </Card>
            <Button label="تسجيل الدخول" onPress={() => router.replace('/login')} style={{ marginTop: SPACE.lg }} />
          </>
        ) : null}

        <View style={{ marginTop: SPACE.xl, alignItems: 'center', gap: SPACE.md }}>
          <Pressable onPress={() => router.push('/support')} hitSlop={10}>
            <Txt size={14} weight="semi" color={COLORS.accent}>
              افتح تذكرة للدعم
            </Txt>
          </Pressable>
          <Pressable onPress={() => router.back()} hitSlop={10}>
            <Txt size={14} weight="semi" color={COLORS.muted}>
              رجوع لتسجيل الدخول
            </Txt>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
