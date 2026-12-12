// The side drawer: everything that is not a tab. It slides in from the edge and
// closes on the way out, and it carries the account, the saved addresses, the
// support desk and sign-out.

import { useRouter } from 'expo-router';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '../lib/auth';
import { COLORS, RADIUS, SPACE } from '../lib/constants';
import Icon from './Icon';
import { Txt } from './ui';

export default function AppDrawer({ open, onClose, items: givenItems }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, signOut } = useAuth();

  const go = (path) => {
    onClose();
    router.push(path);
  };

  // The customer side and the courier side share the drawer; only the entries
  // differ, so the two halves of the app behave the same way.
  const items =
    givenItems || [
      { label: 'الحساب', icon: 'person-outline', path: '/account' },
      { label: 'أماكن فوه', icon: 'map-outline', path: '/places' },
      { label: 'عناوين التوصيل', icon: 'location-outline', path: '/addresses' },
      { label: 'المحادثات', icon: 'chat-outline', path: '/conversations' },
      { label: 'الدعم والشكاوى', icon: 'headset-outline', path: '/support' },
      { label: 'الإشعارات', icon: 'notifications-outline', path: '/notifications' },
    ];

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.panel, { paddingTop: insets.top + SPACE.lg, paddingBottom: insets.bottom + SPACE.lg }]}
          onPress={() => {}}
        >
          <View style={styles.who}>
            <View style={styles.avatar}>
              <Txt size={18} weight="bold" color={COLORS.bg}>
                {(profile?.full_name || 'ف').slice(0, 1)}
              </Txt>
            </View>
            <View style={{ flex: 1 }}>
              <Txt size={15} weight="bold" numberOfLines={1}>
                {profile?.full_name || 'أهلاً'}
              </Txt>
              <Txt size={11} color={COLORS.muted} dir="ltr">
                {profile?.phone || ''}
              </Txt>
            </View>
          </View>

          <View style={styles.rule} />

          {items.map((item) => (
            <Pressable key={item.path} onPress={() => go(item.path)} style={styles.item}>
              <Icon name={item.icon} size={18} color={COLORS.orange} />
              <Txt size={14} weight="semi" style={{ flex: 1 }}>
                {item.label}
              </Txt>
              <Icon name="chevron-back" size={15} color={COLORS.faint} />
            </Pressable>
          ))}

          <View style={styles.rule} />

          <Pressable
            onPress={async () => {
              onClose();
              await signOut();
              router.replace('/login');
            }}
            style={styles.item}
            testID="drawer-signout"
          >
            <Icon name="log-out-outline" size={18} color={COLORS.danger} />
            <Txt size={14} weight="semi" color={COLORS.danger} style={{ flex: 1 }}>
              تسجيل خروج
            </Txt>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(10,10,11,0.55)', flexDirection: 'row' },
  panel: {
    width: '82%',
    maxWidth: 340,
    backgroundColor: COLORS.bg,
    borderTopRightRadius: RADIUS.lg,
    borderBottomRightRadius: RADIUS.lg,
    paddingHorizontal: SPACE.lg,
    gap: SPACE.xs,
  },
  who: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, marginBottom: SPACE.sm },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rule: { height: 1, backgroundColor: COLORS.line, marginVertical: SPACE.sm },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    paddingVertical: 12,
  },
});
