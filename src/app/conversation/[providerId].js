// The customer's side of the same thread the shop writes into. Polling while the
// screen is open; a failed send keeps the text and says so.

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

import Icon from '../../components/Icon';
import { Loading, Txt } from '../../components/ui';
import { getProvider, getShopThread, sendOrderMessage } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { COLORS, RADIUS, SPACE } from '../../lib/constants';
import { formatDateTime } from '../../lib/format';

export default function ConversationScreen() {
  const { providerId, orderId } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const scroller = useRef(null);

  const [shop, setShop] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!profile?.id || !providerId) return;
    try {
      const [detail, thread] = await Promise.all([
        getProvider(providerId),
        getShopThread(providerId, profile.id),
      ]);
      setShop(detail?.provider || null);
      setMessages(thread || []);
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
    }
  }, [profile?.id, providerId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const timer = setInterval(async () => {
      if (!profile?.id || !providerId) return;
      try {
        setMessages((await getShopThread(providerId, profile.id)) || []);
      } catch {
        // The next poll will pick it up.
      }
    }, 10000);
    return () => clearInterval(timer);
  }, [profile?.id, providerId]);

  const send = async () => {
    const body = draft.trim();
    if (!body) return;
    if (!orderId) {
      setError('محتاج طلب بينك وبين المحل علشان تفتح محادثة');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await sendOrderMessage({
        orderId,
        senderId: profile.id,
        senderRole: 'customer',
        body,
      });
      setDraft('');
      setMessages((await getShopThread(providerId, profile.id)) || []);
      setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 120);
    } catch (caught) {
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

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Icon name="chevron-forward" size={22} color={COLORS.ink} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Txt size={17} weight="bold" numberOfLines={1}>
            {shop?.name || 'المحل'}
          </Txt>
          <Txt size={11} color={COLORS.muted}>
            محادثة المحل
          </Txt>
        </View>
      </View>

      <ScrollView
        ref={scroller}
        contentContainerStyle={{ padding: SPACE.lg, paddingBottom: SPACE.xl, gap: SPACE.sm }}
        onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: false })}
      >
        {messages.length === 0 ? (
          <Txt size={12} color={COLORS.muted}>
            ابدأ المحادثة بسؤال عن طلبك أو عن صنف في المنيو.
          </Txt>
        ) : null}

        {messages.map((message) => {
          const mine = message.sender_role === 'customer';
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
          placeholder="اكتب رسالتك للمحل"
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
