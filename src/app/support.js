// Support: the customer's side of a ticket thread. Open one with a subject and a
// message, see the replies from the panel in the same place, and reply back.

import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../components/Icon';
import { Empty, Loading, Txt } from '../components/ui';
import {
  SUPPORT_SUBJECTS,
  getMyTickets,
  getTicketMessages,
  openTicket,
  replyToTicket,
  uploadSupportPhoto,
} from '../lib/api';
import { useAuth } from '../lib/auth';
import { COLORS, RADIUS, SPACE } from '../lib/constants';

const STATUS = {
  open: { label: 'مفتوحة', tone: COLORS.orange },
  answered: { label: 'اترد عليها', tone: COLORS.ok },
  closed: { label: 'مقفولة', tone: COLORS.muted },
};

export default function SupportScreen() {
  const { ticket: ticketParam, order: orderParam } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();

  const [tickets, setTickets] = useState([]);
  const [openId, setOpenId] = useState(ticketParam || null);
  const [messages, setMessages] = useState([]);
  const [subject, setSubject] = useState(SUPPORT_SUBJECTS[0]);
  const [body, setBody] = useState('');
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadTickets = useCallback(async () => {
    if (!profile?.id) return;
    try {
      const rows = await getMyTickets(profile.id);
      setTickets(rows || []);
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  const loadThread = useCallback(async (id) => {
    try {
      const rows = await getTicketMessages(id);
      setMessages(rows || []);
    } catch (caught) {
      setError(caught.message);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  useEffect(() => {
    if (openId) loadThread(openId);
  }, [openId, loadThread]);

  const attach = async () => {
    setError('');
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permission.status !== 'granted') {
        setError('محتاجين إذن الصور علشان ترفع صورة');
        return;
      }
      const picked = await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
      if (picked.canceled) return;
      setBusy(true);
      const url = await uploadSupportPhoto(profile.id, picked.assets[0].uri);
      setPhoto(url);
    } catch (caught) {
      setError('الصورة ما اترفعتش: ' + caught.message);
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    if (!body.trim()) {
      setError('اكتب رسالتك الأول');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (openId) {
        await replyToTicket({ ticketId: openId, userId: profile.id, body, photoUrl: photo });
      } else {
        const ticket = await openTicket({
          userId: profile.id,
          subject,
          body,
          orderId: orderParam || null,
          photoUrl: photo,
        });
        setOpenId(ticket.id);
      }
      setBody('');
      setPhoto(null);
      await loadTickets();
      if (openId) await loadThread(openId);
    } catch (caught) {
      setError(caught.message);
    } finally {
      setBusy(false);
    }
  };

  const current = tickets.find((row) => row.id === openId);

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
        <Pressable
          onPress={() => (openId ? setOpenId(null) : router.back())}
          hitSlop={12}
        >
          <Icon name="chevron-forward" size={22} color={COLORS.ink} />
        </Pressable>
        <Txt size={19} weight="bold" style={{ flex: 1 }}>
          {openId ? 'تذكرة الدعم' : 'الدعم'}
        </Txt>
      </View>

      {loading ? (
        <Loading />
      ) : (
        <ScrollView contentContainerStyle={{ padding: SPACE.lg, gap: SPACE.md, paddingBottom: SPACE.xxl }}>
          {openId ? (
            <>
              <View style={styles.card}>
                <Txt size={14} weight="semi">
                  {current?.subject || subject}
                </Txt>
                <Txt size={11} color={STATUS[current?.status]?.tone || COLORS.muted} style={{ marginTop: 2 }}>
                  {STATUS[current?.status]?.label || 'مفتوحة'}
                </Txt>
              </View>

              {messages.map((row) => {
                const mine = row.sender_role === 'customer';
                return (
                  <View key={row.id} style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                    <Txt size={10} color={COLORS.faint}>
                      {mine ? 'إنت' : 'فريق فلاش'}
                    </Txt>
                    <Txt size={13} style={{ marginTop: 2 }}>
                      {row.body}
                    </Txt>
                    {row.photo_url ? (
                      <Image source={{ uri: row.photo_url }} style={styles.attachPhoto} />
                    ) : null}
                  </View>
                );
              })}
            </>
          ) : (
            <>
              {tickets.length === 0 ? (
                <Empty title="مفيش تذاكر لسه" hint="افتح تذكرة وهنرد عليك هنا" />
              ) : null}

              {tickets.map((row) => (
                <Pressable key={row.id} onPress={() => setOpenId(row.id)} style={styles.ticketRow}>
                  <View style={{ flex: 1 }}>
                    <Txt size={14} weight="semi" numberOfLines={1}>
                      {row.subject}
                    </Txt>
                    <Txt size={11} color={COLORS.muted} style={{ marginTop: 2 }}>
                      {new Date(row.updated_at).toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' })}
                    </Txt>
                  </View>
                  <Txt size={11} weight="semi" color={STATUS[row.status]?.tone || COLORS.muted}>
                    {STATUS[row.status]?.label || row.status}
                  </Txt>
                </Pressable>
              ))}

              <View style={styles.card}>
                <Txt size={15} weight="semi">
                  افتح تذكرة
                </Txt>
                <View style={styles.subjects}>
                  {SUPPORT_SUBJECTS.map((item) => (
                    <Pressable
                      key={item}
                      onPress={() => setSubject(item)}
                      style={[styles.chip, subject === item && styles.chipOn]}
                    >
                      <Txt size={11} weight="semi" color={subject === item ? COLORS.bg : COLORS.muted}>
                        {item}
                      </Txt>
                    </Pressable>
                  ))}
                </View>
                <TextInput
                  value={body}
                  onChangeText={setBody}
                  placeholder="اكتب مشكلتك بالتفصيل"
                  placeholderTextColor={COLORS.faint}
                  multiline
                  style={styles.input}
                  textAlign="right"
                />
                <Pressable onPress={attach} style={styles.attach}>
                  <Icon name="camera-outline" size={15} color={COLORS.orange} />
                  <Txt size={11} color={photo ? COLORS.ok : COLORS.orange}>
                    {photo ? 'صورة اترفعت' : 'أرفق صورة (اختياري)'}
                  </Txt>
                </Pressable>
              </View>
            </>
          )}

          {openId ? (
            <Pressable onPress={attach} style={styles.attach}>
              <Icon name="camera-outline" size={15} color={COLORS.orange} />
              <Txt size={11} color={photo ? COLORS.ok : COLORS.orange}>
                {photo ? 'صورة جاهزة للإرسال' : 'أرفق صورة (بطاقة أو مستند)'}
              </Txt>
            </Pressable>
          ) : null}

          {error ? (
            <Txt size={12} color={COLORS.danger} align="center">
              {error}
            </Txt>
          ) : null}

          <Pressable onPress={send} disabled={busy} style={[styles.send, busy && { opacity: 0.5 }]}>
            <Txt size={15} weight="bold" color={COLORS.bg}>
              {busy ? 'بنبعت...' : openId ? 'ابعت رد' : 'ابعت التذكرة'}
            </Txt>
          </Pressable>
        </ScrollView>
      )}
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
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.lg,
    gap: SPACE.sm,
  },
  ticketRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    padding: SPACE.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  subjects: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm },
  chip: {
    paddingHorizontal: SPACE.md,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.bg,
  },
  chipOn: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  input: {
    minHeight: 96,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.bg,
    color: COLORS.ink,
    fontFamily: 'Rubik-Regular',
    fontSize: 13,
    padding: SPACE.md,
    textAlignVertical: 'top',
  },
  attach: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  attachPhoto: { width: 160, height: 120, borderRadius: RADIUS.sm, marginTop: 6 },
  bubble: { padding: SPACE.md, borderRadius: RADIUS.md, borderWidth: 1, maxWidth: '88%' },
  mine: { alignSelf: 'flex-start', backgroundColor: COLORS.raised, borderColor: COLORS.line },
  theirs: { alignSelf: 'flex-end', backgroundColor: COLORS.primarySoft, borderColor: COLORS.primaryPressed },
  send: {
    height: 52,
    borderRadius: 12,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
