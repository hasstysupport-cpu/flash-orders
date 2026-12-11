// One customer, from the shop's side: what he ordered, and the thread with him.
// The chat refreshes while it is open; it is polling, not a live socket.

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../../../components/Icon';
import { Empty, Loading, Txt } from '../../../components/ui';
import {
  getMyProvider,
  getSellerCustomerOrders,
  getShopThread,
  sendOrderMessage,
} from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { COLORS, ORDER_STATUS_LABEL, RADIUS, SPACE } from '../../../lib/constants';
import { formatDateTime } from '../../../lib/format';

export default function SellerCustomerScreen() {
  const { customerId } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const scroller = useRef(null);

  const [shop, setShop] = useState(null);
  const [orders, setOrders] = useState([]);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!profile?.id) return;
    try {
      const provider = await getMyProvider(profile.id);
      setShop(provider || null);
      if (!provider) return;
      const [orderRows, thread] = await Promise.all([
        getSellerCustomerOrders(provider.id, customerId),
        getShopThread(provider.id, customerId),
      ]);
      setOrders(orderRows || []);
      setMessages(thread || []);
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
    }
  }, [profile?.id, customerId]);

  useEffect(() => {
    load();
  }, [load]);

  // Poll while the thread is on screen. Nothing here claims to be instant.
  useEffect(() => {
    const timer = setInterval(async () => {
      if (!shop?.id) return;
      try {
        setMessages((await getShopThread(shop.id, customerId)) || []);
      } catch {
        // A missed poll is not an error worth shouting about; the next one runs.
      }
    }, 10000);
    return () => clearInterval(timer);
  }, [shop?.id, customerId]);

  const send = async () => {
    const body = draft.trim();
    if (!body) return;
    const target = orders.find((row) => row.id)?.id;
    if (!target) {
      setError('مفيش طلب بينك وبين العميل ده تتبعت عليه الرسالة');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await sendOrderMessage({
        orderId: target,
        senderId: profile.id,
        senderRole: 'seller',
        body,
      });
      setDraft('');
      setMessages((await getShopThread(shop.id, customerId)) || []);
      setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 120);
    } catch (caught) {
      // The text stays in the box: a message that failed must not look sent.
      setError(String(caught?.message || 'الرسالة ما اتبعتتش'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.root}>
        <Loading />
      </View>
    );
  }

  const customerName = orders[0]?.customer?.full_name || 'العميل';

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Icon name="chevron-forward" size={22} color={COLORS.ink} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Txt size={17} weight="bold">
            {customerName}
          </Txt>
          <Txt size={11} color={COLORS.muted}>
            {orders.length} طلب · محادثة المحل
          </Txt>
        </View>
      </View>

      <ScrollView
        ref={scroller}
        contentContainerStyle={{ padding: SPACE.lg, paddingBottom: SPACE.xl, gap: SPACE.sm }}
        onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: false })}
      >
        <Txt size={12} weight="bold" style={{ marginBottom: 2 }}>
          طلباته
        </Txt>
        {orders.length === 0 ? (
          <Empty title="مفيش طلبات" hint="العميل ده لسه مطلبش من المحل" />
        ) : (
          orders.map((order) => (
            <View key={order.id} style={styles.orderRow}>
              <View style={{ flex: 1 }}>
                <Txt size={12} weight="semi">
                  {formatDateTime(order.created_at)}
                </Txt>
                <Txt size={11} color={COLORS.muted} numberOfLines={1}>
                  {(order.order_items || []).map((item) => `${item.qty} × ${item.title}`).join(' · ') ||
                    'من غير أصناف'}
                </Txt>
              </View>
              <Txt size={11} color={COLORS.orange}>
                {ORDER_STATUS_LABEL[order.status] || order.status}
              </Txt>
              <Txt size={12} weight="semi">
                {Number(order.total)} ج
              </Txt>
            </View>
          ))
        )}

        <View style={styles.rule} />
        <Txt size={12} weight="bold" style={{ marginBottom: 2 }}>
          المحادثة
        </Txt>

        {messages.length === 0 ? (
          <Txt size={11} color={COLORS.muted}>
            لسه مفيش رسائل. أول رسالة تبعتها هتوصل للعميل على طلبه.
          </Txt>
        ) : null}

        {messages.map((message) => {
          const mine = message.sender_role === 'seller';
          return (
            <View key={message.id} style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
              <Txt size={13} color={mine ? COLORS.bg : COLORS.ink}>
                {message.body}
              </Txt>
              <Txt size={9} color={mine ? COLORS.bg : COLORS.muted} style={{ marginTop: 3, opacity: 0.75 }}>
                {formatDateTime(message.created_at)}
              </Txt>
            </View>
          );
        })}
      </ScrollView>

      {error ? (
        <Txt size={11} color={COLORS.danger} style={{ paddingHorizontal: SPACE.lg, paddingBottom: 4 }}>
          {error}
        </Txt>
      ) : null}

      <View style={[styles.composer, { paddingBottom: insets.bottom + SPACE.sm }]}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="اكتب رسالة للعميل"
          placeholderTextColor={COLORS.faint}
          style={styles.input}
          textAlign="right"
          multiline
          testID="chat-input"
        />
        <Pressable
          onPress={send}
          disabled={busy || !draft.trim()}
          style={[styles.sendBtn, (busy || !draft.trim()) && { opacity: 0.5 }]}
          testID="chat-send"
        >
          <Icon name="send" size={17} color={COLORS.bg} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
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
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    padding: SPACE.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  rule: { height: 1, backgroundColor: COLORS.line, marginVertical: SPACE.md },
  bubble: { maxWidth: '82%', padding: 10, borderRadius: RADIUS.md },
  bubbleMine: { alignSelf: 'flex-end', backgroundColor: COLORS.orange },
  bubbleTheirs: { alignSelf: 'flex-start', backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.line },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: SPACE.sm,
    paddingHorizontal: SPACE.lg,
    paddingTop: SPACE.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
  },
  input: {
    flex: 1,
    maxHeight: 110,
    minHeight: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.card,
    color: COLORS.ink,
    paddingHorizontal: SPACE.md,
    paddingTop: 12,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
