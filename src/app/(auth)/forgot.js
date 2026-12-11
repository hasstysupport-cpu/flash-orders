import { useRouter } from 'expo-router';
import { Linking, Pressable, View } from 'react-native';

import Button from '../../components/Button';
import Screen from '../../components/Screen';
import { Card, Txt } from '../../components/ui';
import { COLORS, SPACE } from '../../lib/constants';

const SUPPORT_PHONE = '01000000000';

export default function ForgotScreen() {
  const router = useRouter();

  return (
    <Screen title="نسيت الباسورد" back>
      <Card>
        <Txt size={15} weight="semi">
          بنرجع الباسورد بالدعم
        </Txt>
        <Txt size={14} color={COLORS.muted} style={{ marginTop: SPACE.sm }}>
          مفيش رسايل SMS في النسخة التجريبية. كلّم الدعم على الرقم اللي تحت، وهما هيسألوك على رقمك
          واسمك وهيعملوا لك باسورد جديد.
        </Txt>
      </Card>

      <View style={{ marginTop: SPACE.lg }}>
        <Button label={`اتصل بالدعم ${SUPPORT_PHONE}`} onPress={() => Linking.openURL(`tel:${SUPPORT_PHONE}`)} />
      </View>

      <View style={{ marginTop: SPACE.lg, alignItems: 'center', gap: SPACE.md }}>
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
    </Screen>
  );
}
