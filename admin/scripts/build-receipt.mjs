// Builds the receipt as a small, text-based HTML page (and a PDF through Chrome)
// from a real order. It is meant to look like a cheque, not a list: the mark, the
// number, both parties, the items, the amounts, the date and the customer's own
// confirmation line, with a torn edge at the bottom.

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const order = JSON.parse(readFileSync(process.argv[2] || '/downloads/receipt-source.json', 'utf8'));
const OUT = process.argv[3] || '/downloads/receipt';
const money = (value) => `${Number(value || 0).toLocaleString('ar-EG')} ج`;
const when = new Date(order.created_at);
const date = when.toLocaleDateString('ar-EG', { day: '2-digit', month: 'long', year: 'numeric' });
const time = when.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
const number = `FL-${when.toISOString().slice(2, 10).replace(/-/g, '')}-${String(order.id).slice(0, 6).toUpperCase()}`;
const items = order.items || [];
const subtotal = Number(order.subtotal || 0);
const fee = Number(order.delivery_fee || 0);
const total = Number(order.total || subtotal + fee);

const html = `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<title>إيصال ${number}</title>
<style>
@font-face{font-family:Rubik;src:url("file:///downloads/flash-orders/admin/public/fonts/Rubik-Regular.ttf")}
@font-face{font-family:Rubik;font-weight:600;src:url("file:///downloads/flash-orders/admin/public/fonts/Rubik-SemiBold.ttf")}
@font-face{font-family:Rubik;font-weight:700;src:url("file:///downloads/flash-orders/admin/public/fonts/Rubik-Bold.ttf")}
*{margin:0;padding:0;box-sizing:border-box}
body{background:#0b0b0c;font-family:Rubik,system-ui,sans-serif;padding:24px;display:flex;justify-content:center}
.receipt{width:420px;background:#fff;color:#111;border-radius:14px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.5)}
.top{background:#B0131A;color:#fff;padding:18px 20px;display:flex;align-items:center;justify-content:space-between}
.brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:20px}
.bolt{width:30px;height:30px;border-radius:9px;background:#FDBD03;display:flex;align-items:center;justify-content:center;color:#B0131A;font-weight:700}
.badge{font-size:11px;background:rgba(255,255,255,.16);padding:4px 10px;border-radius:999px}
.body{padding:18px 20px 6px}
.row{display:flex;justify-content:space-between;gap:12px;font-size:13px;padding:5px 0}
.k{color:#6b6b6b}
.v{font-weight:600}
.sep{height:1px;background:#e6e6e6;margin:12px 0}
table{width:100%;border-collapse:collapse;font-size:13px}
th{text-align:right;color:#6b6b6b;font-weight:600;font-size:11px;padding-bottom:6px}
td{padding:6px 0;border-top:1px dashed #e6e6e6}
tfoot td{border-top:1px solid #ddd;font-weight:600}
.grand{background:#FDBD03;color:#111;display:flex;justify-content:space-between;padding:12px 20px;font-weight:700;font-size:16px;margin-top:8px}
.confirm{padding:14px 20px;font-size:12px;color:#333;line-height:1.7}
.check{display:inline-block;width:14px;height:14px;border:2px solid #B0131A;border-radius:4px;vertical-align:-2px;margin-left:6px}
.foot{padding:0 20px 18px;font-size:10.5px;color:#777;line-height:1.7}
.tear{height:18px;background:radial-gradient(circle at 8px -2px, transparent 8px, #fff 8px) repeat-x;background-size:16px 18px}
</style></head><body>
<div class="receipt">
  <div class="top">
    <div class="brand"><span class="bolt">⚡</span> فلاش</div>
    <span class="badge">إيصال استلام</span>
  </div>
  <div class="body">
    <div class="row"><span class="k">رقم الإيصال</span><span class="v">${number}</span></div>
    <div class="row"><span class="k">التاريخ</span><span class="v">${date} — ${time}</span></div>
    <div class="sep"></div>
    <div class="row"><span class="k">المحل</span><span class="v">${order.shop || '—'}</span></div>
    <div class="row"><span class="k">الطيار</span><span class="v">${order.courier || 'لسه ما اتسندش'}</span></div>
    <div class="row"><span class="k">العميل</span><span class="v">${order.customer || '—'}</span></div>
    <div class="row"><span class="k">المنطقة</span><span class="v">${order.area || '—'}</span></div>
    <div class="sep"></div>
    <table>
      <thead><tr><th>الصنف</th><th style="width:40px">كمية</th><th style="width:80px">السعر</th></tr></thead>
      <tbody>
        ${items.map((item) => `<tr><td>${item.title}</td><td>${item.qty}</td><td>${money(Number(item.price) * item.qty)}</td></tr>`).join('')}
      </tbody>
      <tfoot>
        <tr><td colspan="2">المجموع الفرعي</td><td>${money(subtotal)}</td></tr>
        <tr><td colspan="2">التوصيل</td><td>${money(fee)}</td></tr>
      </tfoot>
    </table>
  </div>
  <div class="grand"><span>الإجمالي المدفوع كاش</span><span>${money(total)}</span></div>
  <div class="confirm">
    <span class="check"></span> تم استلام الطلب وتم دفع المبلغ كامل — تأكيد العميل.
  </div>
  <div class="foot">
    فلاش منصة وسيطة بين البائع والعميل. السعر اتفاق بين الطرفين، والكاش بيتدفع للطيار على الأرض، وفلاش مش بتمسك فلوس.
    الإيصال ده إثبات استلام ودفع، مش فاتورة ضريبية.
  </div>
  <div class="tear"></div>
</div>
</body></html>`;

writeFileSync(`${OUT}.html`, html);
execFileSync('/usr/bin/google-chrome', [
  '--headless', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  '--window-size=470,760', `--screenshot=${OUT}.png`, `file://${OUT}.html`,
], { stdio: 'ignore' });
execFileSync('/usr/bin/google-chrome', [
  '--headless', '--disable-gpu', '--no-sandbox', '--no-pdf-header-footer',
  `--print-to-pdf=${OUT}.pdf`, `file://${OUT}.html`,
], { stdio: 'ignore' });

console.log('wrote', `${OUT}.html`, `${OUT}.png`, `${OUT}.pdf`);
console.log('number', number, 'total', total);
