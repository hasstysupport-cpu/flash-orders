// One button, on every main screen, that files a complaint. It sits above the
// tab bar so it never covers the thing it is reporting, and it carries the
// screen it was pressed on so the panel can see where the problem happened.

import { usePathname, useRouter } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from './Icon';
import { COLORS, ELEVATION, RADIUS } from '../lib/constants';

export default function ComplaintButton({ bottom }) {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // Never closer to the bottom edge than the gesture bar plus a gap, whatever
  // the caller passes.
  const offset = Math.max(bottom ?? 0, 86 + insets.bottom);

  // Account already has a support row and the order screen carries its own
  // «مشكلة في الطلب؟» link, so the floating button only duplicates them there.
  if (['/complaints', '/account'].includes(pathname)) return null;
  if (pathname.startsWith('/order/')) return null;

  return (
    <Pressable
      onPress={() => router.push(`/complaints?screen=${encodeURIComponent(pathname || '')}`)}
      style={({ pressed }) => [styles.fab, { bottom: offset }, pressed && { opacity: 0.85 }]}
      hitSlop={10}
      testID="complaint-button"
      accessibilityRole="button"
      accessibilityLabel="ابلغ عن مشكلة"
    >
      <Icon name="warning-outline" size={19} color={COLORS.card} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    // Opposite side from the row chevrons and clear of the top bar: on his
    // phone the button was sitting over a card's chevron.
    right: 14,
    width: 44,
    height: 44,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 40,
    ...ELEVATION.e2,
  },
});
