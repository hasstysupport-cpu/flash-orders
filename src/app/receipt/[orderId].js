// The receipt for a delivered order. The database writes the row when the order
// is delivered (trigger orders_issue_receipt); this screen prints it, and the
// customer can share it, print it, or keep it as a picture on the phone.

import * as MediaLibrary from 'expo-media-library';
import * as Print from 'expo-print';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Button from '../../components/Button';
import Icon from '../../components/Icon';
import { Loading, Txt } from '../../components/ui';
import { getOrder, getReceipt, saveReceiptPdf } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { COLORS, RADIUS, SPACE } from '../../lib/constants';
import { formatDateTime } from '../../lib/format';
import { useEffect } from 'react';

function money(value) {
  return `${Number(value || 0)} ج`;
}

export default function ReceiptScreen() {
  const { orderId } = useLocalSearchParams();
  const router = useRouter();
  const { profile } = useAuth();
  const insets = useSafeAreaInsets();
  const shot = useRef(null);

  const [order, setOrder] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([getOrder(orderId), getReceipt(orderId)])
      .then(([row, slip]) => {
        if (!alive) return;
        setOrder(row);
        setReceipt(slip);
      })
      .catch((caught) => alive && setError(caught.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [orderId]);

  const items = order?.order_items || [];
  const subtotal = receipt?.subtotal ?? order?.subtotal ?? 0;
  const deliveryFee = receipt?.delivery_fee ?? order?.delivery_fee ?? 0;
  const total = receipt?.total ?? order?.total ?? 0;
  const number = receipt?.number || String(order?.id || orderId).slice(0, 8).toUpperCase();

  const asText = () =>
    [
      'فاتورة فلاش',
      `رقم الفاتورة: ${number}`,
      `المحل: ${order?.providers?.name || ''}`,
      `التاريخ: ${formatDateTime(order?.created_at)}`,
      '',
      ...items.map((item) => `${item.qty} × ${item.title} — ${money(Number(item.price) * item.qty)}`),
      '',
      `الطلبات: ${money(subtotal)}`,
      `التوصيل: ${money(deliveryFee)}`,
      `الإجمالي كاش: ${money(total)}`,
    ].join('\n');

  const share = async () => {
    setError('');
    try {
      await Share.share({ message: asText() });
    } catch (caught) {
      setError(String(caught?.message || 'مش عارفين نفتح المشاركة'));
    }
  };

  // The document, built once: the printer and the stored PDF must be the same
  // receipt, not two layouts that drift apart.
  const receiptHtml = () => {
    const rows = items
      .map(
        (item) =>
          `<tr><td>${item.qty} × ${item.title}</td><td style="text-align:left">${money(
            Number(item.price) * item.qty,
          )}</td></tr>`,
      )
      .join('');
    return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8" />
          <style>
            body{font-family:sans-serif;padding:24px;color:#16161A}
            h1{font-size:20px;margin:0 0 4px}
            .muted{color:#6b6b6b;font-size:12px}
            table{width:100%;border-collapse:collapse;margin-top:16px;font-size:13px}
            td{padding:6px 0;border-bottom:1px solid #eee}
            .total{font-size:16px;font-weight:bold;margin-top:12px}
          </style></head><body>
          <h1>فاتورة فلاش</h1>
          <div class="muted">رقم الفاتورة: ${number}</div>
          <div class="muted">${order?.providers?.name || ''} · ${formatDateTime(order?.created_at)}</div>
          <table>${rows}
            <tr><td>التوصيل</td><td style="text-align:left">${money(deliveryFee)}</td></tr>
          </table>
          <div class="total">الإجمالي كاش: ${money(total)}</div>
          <div class="muted">فلوس الطلب بتتقبض كاش من العميل، وفلاش مش بتمسكها.</div>
        </body></html>`;
  };

  const print = async () => {
    setError('');
    setBusy(true);
    try {
      await Print.printAsync({ html: receiptHtml() });
    } catch (caught) {
      setError(String(caught?.message || 'الطابعة ما فتحتش'));
    } finally {
      setBusy(false);
    }
  };

  // The row is issued by the database when the order is confirmed; the file is
  // this phone's job, once. Until now pdf_path was never written, so a receipt
  // existed only while the screen was open.
  useEffect(() => {
    if (!receipt || receipt.pdf_path || !order || !profile?.id) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const { uri } = await Print.printToFileAsync({ html: receiptHtml() });
        const saved = await saveReceiptPdf({ userId: profile.id, orderId, uri });
        if (!cancelled) {
          setReceipt((current) => ({ ...(current || {}), pdf_path: saved.path, byte_size: saved.size }));
        }
      } catch (caught) {
        if (!cancelled) setNote(`الفاتورة اتفتحت بس ما اتحفظتش كـ PDF: ${String(caught?.message || '')}`);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receipt, order, profile?.id]);

  const saveImage = async () => {
    setError('');
    setBusy(true);
    try {
      const permission = await MediaLibrary.requestPermissionsAsync();
      if (!permission.granted) {
        setError('محتاجين إذن الصور علشان نحفظ الفاتورة');
        return;
      }
      const uri = await captureRef(shot, { format: 'png', quality: 1 });
      await MediaLibrary.saveToLibraryAsync(uri);
      setNote('الفاتورة اتحفظت في صور الموبايل');
    } catch (caught) {
      setError(String(caught?.message || 'مش عارفين نحفظ الصورة'));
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
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + SPACE.sm }]}>
        <View style={{ flex: 1 }} />
        <Txt size={19} weight="bold">
          فاتورة الطلب
        </Txt>
      </View>

      <ScrollView contentContainerStyle={{ padding: SPACE.lg, gap: SPACE.md, paddingBottom: SPACE.xxl }}>
        <View ref={shot} collapsable={false} style={styles.paper}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}>
              <Icon name="flash" size={16} color={COLORS.bg} />
            </View>
            <View style={{ flex: 1 }}>
              <Txt size={16} weight="bold">
                فاتورة فلاش
              </Txt>
              <Txt size={11} color={COLORS.muted}>
                {order?.providers?.name || ''} · {formatDateTime(order?.created_at)}
              </Txt>
            </View>
          </View>

          <View style={styles.numberRow}>
            <Txt size={11} color={COLORS.muted}>
              رقم الفاتورة
            </Txt>
            <Txt size={12} weight="semi" dir="ltr">
              {number}
            </Txt>
          </View>

          <View style={styles.rule} />

          {items.map((item, index) => (
            <View key={`${item.title}-${index}`} style={styles.itemRow}>
              <Txt size={13} style={{ flex: 1 }} numberOfLines={2}>
                {item.qty} × {item.title}
              </Txt>
              <Txt size={13} weight="semi">
                {money(Number(item.price) * item.qty)}
              </Txt>
            </View>
          ))}

          <View style={styles.rule} />

          <View style={styles.itemRow}>
            <Txt size={12} color={COLORS.muted}>
              الطلبات
            </Txt>
            <Txt size={12}>{money(subtotal)}</Txt>
          </View>
          <View style={styles.itemRow}>
            <Txt size={12} color={COLORS.muted}>
              التوصيل
            </Txt>
            <Txt size={12}>{money(deliveryFee)}</Txt>
          </View>
          <View style={styles.itemRow}>
            <Txt size={15} weight="bold">
              الإجمالي كاش
            </Txt>
            <Txt size={15} weight="bold" color={COLORS.orange}>
              {money(total)}
            </Txt>
          </View>

          <Txt size={10} color={COLORS.muted} style={{ marginTop: SPACE.md }}>
            فلوس الطلب بتتقبض كاش من العميل، وفلاش مش بتمسكها.
          </Txt>
        </View>

        <View style={{ flexDirection: 'row', gap: SPACE.sm }}>
          <View style={{ flex: 1 }}>
            <Button label="شارك" variant="outline" onPress={share} />
          </View>
          <View style={{ flex: 1 }}>
            <Button label="اطبع" variant="outline" onPress={print} loading={busy} />
          </View>
          <View style={{ flex: 1 }}>
            <Button label="احفظ صورة" variant="outline" onPress={saveImage} loading={busy} />
          </View>
        </View>

        {note ? (
          <Txt size={12} color={COLORS.ok} align="center">
            {note}
          </Txt>
        ) : null}
        {error ? (
          <Txt size={12} color={COLORS.danger} align="center">
            {error}
          </Txt>
        ) : null}

        <Button label="رجوع للطلبات" onPress={() => router.replace('/orders')} />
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
  paper: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACE.lg,
    gap: SPACE.xs,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  brandMark: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACE.sm,
  },
  rule: { height: 1, backgroundColor: COLORS.line, marginVertical: SPACE.sm },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACE.md,
    paddingVertical: 3,
  },
});
