// One button, on every main screen, that files a complaint. It carries the
// screen it was pressed on so the panel can see where the problem happened.
//
// It used to float over the content at the bottom right. On the shop screen it
// landed on the «+» of an item and on the seller dashboard on top of the item
// count, so a customer reaching for a control hit the complaint form instead.
// A floating button always covers whatever scrolls under it, so it now lives
// in the header row of each screen: the header is its own band and nothing
// scrolls into it.

import { usePathname, useRouter } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import Icon from './Icon';
import { COLORS, RADIUS } from '../lib/constants';

export default function ComplaintButton({ style }) {
  const pathname = usePathname();
  const router = useRouter();

  // Account already has a support row and the order screen carries its own
  // «مشكلة في الطلب؟» link, so the button only duplicates them there.
  if (['/complaints', '/account'].includes(pathname)) return null;
  if (pathname.startsWith('/order/')) return null;

  return (
    <Pressable
      onPress={() => router.push(`/complaints?screen=${encodeURIComponent(pathname || '')}`)}
      style={({ pressed }) => [styles.btn, style, pressed && { opacity: 0.85 }]}
      hitSlop={10}
      testID="complaint-button"
      accessibilityRole="button"
      accessibilityLabel="ابلغ عن مشكلة"
    >
      <Icon name="warning-outline" size={17} color={COLORS.card} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
