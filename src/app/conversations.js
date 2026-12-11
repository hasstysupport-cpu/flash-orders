// The customer's conversations with shops. One thread per shop, on the same
// table the shop writes into, so both ends see the same messages.

import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../components/Icon';
import { Empty, Loading, Txt } from '../components/ui';
import { getMyConversations } from '../lib/api';
import { useAuth } from '../lib/auth';
import { COLORS, RADIUS, SPACE } from '../lib/constants';
import { formatDateTime } from '../lib/format';

export default function ConversationsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile } = useAuth();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!profile?.id) return;
    try {
      setRows((await getMyConversations(profile.id)) || []);
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile?.id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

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
        <View style={{ flex: 1 }}>
          <Txt size={19} weight="bold">
            المحادثات
          </Txt>
          <Txt size={11} color={COLORS.muted}>
            {rows.length} محادثة مع المحلات
          </Txt>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: SPACE.lg, paddingBottom: insets.bottom + 96, gap: SPACE.sm }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={COLORS.orange}
          />
        }
      >
        {error ? (
          <Txt size={12} color={COLORS.danger}>
            {error}
          </Txt>
        ) : null}

        {rows.length === 0 ? (
          <Empty
            title="لسه مفيش محادثات"
            hint="افتح أي محل أو طلب وابعت رسالة، وهتلاقي المحادثة هنا"
          />
        ) : null}

        {rows.map((row) => (
          <Pressable
            key={row.providerId}
            onPress={() =>
              router.push(`/conversation/${row.providerId}?orderId=${row.orderId || ''}`)
            }
            style={styles.row}
            testID={`conversation-${row.providerId}`}
          >
            <View style={styles.avatar}>
              <Icon name="storefront-outline" size={17} color={COLORS.bg} />
            </View>
            <View style={{ flex: 1 }}>
              <Txt size={14} weight="semi" numberOfLines={1}>
                {row.shopName}
              </Txt>
              <Txt size={11} color={COLORS.muted} numberOfLines={1}>
                {row.lastMessage || 'محادثة جديدة'}
              </Txt>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 2 }}>
              <Txt size={10} color={COLORS.faint}>
                {row.lastAt ? formatDateTime(row.lastAt) : ''}
              </Txt>
              <Icon name="chevron-back" size={14} color={COLORS.faint} />
            </View>
          </Pressable>
        ))}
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    padding: SPACE.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
