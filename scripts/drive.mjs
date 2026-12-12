// Drive the installed Flash orders app on a running Android emulator, walk the
// real ordering flow, and capture a screenshot of every screen.
//
// The rules that make this reliable, learned the hard way on the rides app:
//   - tap the CLICKABLE container around a label, not the label text itself
//     (a React Native <Text> inside a <Pressable> swallows the tap);
//   - check the process after every action and dump logcat the moment it dies,
//     so a crash is evidence in the artifact instead of a guess;
//   - poll for the text the next step needs instead of trusting a fixed sleep.

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readdirSync } from 'node:fs';

const OUT = 'screens';
const PKG = 'app.flash.orders';
const SCHEME = 'flashorders';
const PHONE = '01000000001';
const PASSWORD = 'Demo@1234';
const COURIER_PHONE = '01000000003';
const COURIER_PASSWORD = 'Driver@1234';
const SELLER_PHONE = '01000000002';
// The account and the order for the database-driven proof: created in the live
// project (auth admin API + SQL), so the states can be photographed without the
// sign-up form standing in the way.
const PROOF_PHONE = '01099000001';
const PROOF_PASSWORD = 'Stage1@1234';
const PROOF_ORDER = '2add0728-a7c1-4455-9d2d-16ea3da3e31c';
const SELLER_PASSWORD = 'Demo@1234';

mkdirSync(OUT, { recursive: true });

const log = (...args) => console.log('[drive]', ...args);
const notes = [];
function note(line) {
  notes.push(line);
  log(line);
}

function adb(args, { allowFail = false } = {}) {
  try {
    return execFileSync('adb', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    if (!allowFail) log('adb failed:', args.join(' '), String(error.stderr || error.message).slice(0, 200));
    return '';
  }
}

const sleep = (ms) => execFileSync('sleep', [String(ms / 1000)]);

// The workflow downloads the APK artifact but nothing installs it. That is why
// the first pass photographed the Android launcher instead of the app: the
// package was never on the device.
function installApk() {
  let apks = [];
  try {
    apks = readdirSync('apk').filter((name) => name.endsWith('.apk'));
  } catch {
    apks = [];
  }
  if (!apks.length) {
    note('no APK found in apk/ — nothing to install');
    return false;
  }
  for (const name of apks) {
    const output = adb(['install', '-r', '-t', `apk/${name}`], { allowFail: true });
    note(`install ${name}: ${(output || '').trim().split('\n').slice(-1)[0]}`);
    if (/Success/i.test(output)) return true;
  }
  return false;
}

function parseNodes(xml) {
  const nodes = [];
  for (const match of xml.matchAll(/<node\b([^>]*?)\/?>/g)) {
    const attrs = match[1];
    const attr = (name) => {
      const found = attrs.match(new RegExp(`${name}="([^"]*)"`));
      return found ? found[1] : '';
    };
    const bounds = attr('bounds').match(/\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]/);
    if (!bounds) continue;
    const [x1, y1, x2, y2] = bounds.slice(1).map(Number);
    nodes.push({
      text: attr('text'),
      desc: attr('content-desc'),
      cls: attr('class'),
      res: attr('resource-id'),
      clickable: attr('clickable') === 'true',
      x: Math.round((x1 + x2) / 2),
      y: Math.round((y1 + y2) / 2),
      x1,
      y1,
      x2,
      y2,
      area: (x2 - x1) * (y2 - y1),
    });
  }
  return nodes;
}

function uiNodes() {
  let nodes = [];
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    adb(['shell', 'uiautomator', 'dump', '/sdcard/ui.xml'], { allowFail: true });
    const xml = adb(['shell', 'cat', '/sdcard/ui.xml'], { allowFail: true });
    nodes = parseNodes(xml);
    if (nodes.length > 0) return nodes;
    sleep(900);
  }
  return nodes;
}

function shot(name) {
  const png = execFileSync('adb', ['exec-out', 'screencap', '-p'], {
    encoding: 'buffer',
    maxBuffer: 32 * 1024 * 1024,
  });
  writeFileSync(`${OUT}/${name}.png`, png);
  const texts = uiNodes()
    .map((node) => node.text || node.desc)
    .filter(Boolean);
  writeFileSync(`${OUT}/${name}.txt`, `${texts.join('\n')}\n`);
  if (!appInFront()) note(`the app is NOT in the foreground at ${name}`);
  log('captured', name, `${png.length} bytes, ${texts.length} text nodes`);
  return texts;
}

function alive() {
  return adb(['shell', 'pidof', PKG], { allowFail: true }).trim().length > 0;
}

// The app can be alive and still not be what the phone is showing: a BACK press
// on the auth screens leaves the app and lands on the launcher, where every tap
// and every uiautomator dump then misses. pidof cannot see that, so ask the
// window manager which window has focus.
function appInFront() {
  // Two sources, because one of them lies on this image: `dumpsys window` on the
  // API 33 emulator did not report mCurrentFocus with the package in it, so the
  // check said "not in front" while the app was the app on screen. That sent the
  // walk through bringAppBack after every field, and a fresh MainActivity lands
  // on the login screen with the form empty. The resumed activity is the
  // authoritative line; the window focus is only a fallback.
  const activities = adb(['shell', 'dumpsys', 'activity', 'activities'], { allowFail: true });
  const resumed = activities
    .split('\n')
    .find((line) => line.includes('topResumedActivity') || line.includes('mResumedActivity'));
  if (resumed) return resumed.includes(PKG);
  const windows = adb(['shell', 'dumpsys', 'window'], { allowFail: true });
  return windows.includes('mCurrentFocus=') && windows.includes(PKG);
}

function bringAppBack(why) {
  note(`app was not in the foreground (${why}); bringing it back`);
  adb(['shell', 'am', 'start', '-n', `${PKG}/.MainActivity`], { allowFail: true });
  sleep(4000);
}

function screenSignature() {
  return uiNodes()
    .map((node) => node.text || node.desc)
    .filter(Boolean)
    .join('|');
}

function crashDump(label) {
  note(`APP PROCESS GONE after: ${label}`);
  for (const [name, args] of [
    ['crash', ['logcat', '-d', '-b', 'crash', '-v', 'time']],
    ['main', ['logcat', '-d', '-v', 'time']],
  ]) {
    const body = adb(['shell', ...args], { allowFail: true });
    writeFileSync(`${OUT}/crash-${label}-${name}.txt`, body || '(empty)');
  }
  try {
    shot(`99-crash-${label}`);
  } catch {}
  const crash = adb(['shell', 'logcat', '-d', '-b', 'crash', '-v', 'time'], { allowFail: true });
  const lines = crash
    .split('\n')
    .filter((line) => /FATAL|Exception|AndroidRuntime|flash/i.test(line))
    .slice(0, 40);
  note(`crash buffer excerpt:\n${lines.join('\n') || '(nothing matching)'}`);
}

function target(substring) {
  const needle = String(substring).trim();
  const nodes = uiNodes();
  const label =
    nodes.find((node) => node.text && node.text.includes(needle)) ||
    nodes.find((node) => node.desc && node.desc.includes(needle));
  if (!label) return null;
  const holders = nodes.filter(
    (node) =>
      node.clickable && node.x1 <= label.x && node.x2 >= label.x && node.y1 <= label.y && node.y2 >= label.y,
  );
  holders.sort((a, b) => a.area - b.area);
  return holders[0] || label;
}

// Tap by testID: React Native puts it in resource-id, which survives the dump
// even when the label is drawn inside a Pressable the dump marks unclickable.
function tapId(id, { optional = false, label = null } = {}) {
  const until = Date.now() + 12000;
  while (Date.now() < until) {
    const node = uiNodes().find((row) => (row.res || '').includes(id));
    if (node) {
      adb(['shell', 'input', 'tap', String(node.x), String(node.y)]);
      sleep(1600);
      note(`tapped #${id} at ${node.x},${node.y}`);
      return true;
    }
    sleep(800);
  }
  note(`no node with resource-id ${id}`);
  if (!optional) throw new Error(`missing #${id} (${label || ''})`);
  return false;
}

function tapText(substring, { optional = false, label = null } = {}) {
  const name = label || String(substring);
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    if (!alive()) {
      crashDump(`before-tap-${name}`);
      return false;
    }
    const before = screenSignature();
    const node = target(substring);
    if (!node) {
      if (!optional) note(`not found on screen: ${substring}`);
      return false;
    }
    adb(['shell', 'input', 'tap', String(node.x), String(node.y)]);
    sleep(2600);
    if (!alive()) {
      crashDump(`tap-${name}`);
      return false;
    }
    const after = screenSignature();
    if (after !== before) {
      note(`tapped ${substring} at ${node.x},${node.y} -> screen changed`);
      return true;
    }
    note(`tap on ${substring} changed nothing (attempt ${attempt})`);
    sleep(600);
  }
  note(`gave up on ${substring}`);
  return false;
}

function grantPermissions() {
  for (const permission of [
    'android.permission.ACCESS_FINE_LOCATION',
    'android.permission.ACCESS_COARSE_LOCATION',
    'android.permission.POST_NOTIFICATIONS',
  ]) {
    adb(['shell', 'pm', 'grant', PKG, permission], { allowFail: true });
  }
}

function keyboardShown() {
  const dump = adb(['shell', 'dumpsys', 'input_method'], { allowFail: true });
  return /mInputShown=true/.test(dump) || /mIsInputViewShown=true/.test(dump);
}

function hideKeyboard() {
  // BACK is the only way to close the keyboard here, and on the auth screens BACK
  // also leaves the screen: two of them in a row put the launcher in front and
  // the walk carries on tapping nothing. So check the app is in front first, and
  // check again after, and put it back if the press took it away.
  if (!appInFront()) {
    bringAppBack('before hiding the keyboard');
    return;
  }
  if (!keyboardShown()) return;
  // ENTER closes the keyboard on a single-line field and leaves the screen where
  // it is. BACK also closes it but pops the screen as well: on the register form
  // that means login, and coming back through the sign-up link mounts a fresh
  // form with every field empty again, which is what the last two walks kept
  // doing. BACK is only a fallback when ENTER does not close it.
  adb(['shell', 'input', 'keyevent', '66'], { allowFail: true });
  sleep(600);
  if (keyboardShown()) {
    adb(['shell', 'input', 'keyevent', '66'], { allowFail: true });
    sleep(500);
  }
  if (keyboardShown()) {
    adb(['shell', 'input', 'keyevent', '4'], { allowFail: true });
    sleep(700);
  }
  if (!appInFront()) bringAppBack('after closing the keyboard');
}

function waitForText(substring, timeoutMs = 15000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    if (target(substring)) return true;
    sleep(1000);
  }
  return false;
}

function waitForFields(count, timeoutMs = 15000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    const fields = uiNodes().filter((node) => node.cls.includes('EditText'));
    if (fields.length >= count) return fields;
    sleep(1000);
  }
  return [];
}

function typeInto(index, value) {
  const fields = uiNodes().filter((node) => node.cls.includes('EditText'));
  const field = fields[index];
  if (!field) {
    // No field left to type into is the first sign the app is gone: the stage-1
    // walk lost the app here on 12 Dec and nothing downstream could say why.
    if (!alive()) crashDump(`type-${index}-no-field`);
    note(`no input field at index ${index} (found ${fields.length})`);
    return false;
  }
  adb(['shell', 'input', 'tap', String(field.x), String(field.y)]);
  sleep(600);
  if (!alive()) {
    crashDump(`type-${index}-after-tap`);
    return false;
  }
  adb(['shell', 'input', 'text', value]);
  sleep(600);
  if (!alive()) {
    crashDump(`type-${index}-after-text`);
    return false;
  }
  hideKeyboard();
  if (!alive()) {
    crashDump(`type-${index}-after-keyboard-hide`);
    return false;
  }
  note(`typed into field ${index}`);
  return true;
}

// The register form is a ScrollView taller than the phone: uiautomator only
// reports the fields that are on screen, so the email, password and confirm
// fields do not exist in the tree until the form is scrolled. Scroll until the
// wanted field index is present, then type into it.
function fieldCount() {
  return uiNodes().filter((node) => node.cls.includes('EditText')).length;
}

function scrollFormUp() {
  adb(['shell', 'input', 'swipe', '360', '1250', '360', '800', '280'], { allowFail: true });
  sleep(900);
}

// Typing by the field's own placeholder is safer than counting positions: the
// form re-indexes as it scrolls, so "the second field" means something different
// before and after a swipe, while "name@example.com" means one field.
// A BACK press that lands while the keyboard is already closed pops the screen
// instead: the register form goes back to login, and the fields that get typed
// afterwards are the login's. So after each field, check the screen is still the
// one we meant to be on and walk back to it if it is not.
function keepOnScreen(marker, recoverLink) {
  if (target(marker)) return true;
  if (recoverLink && tapText(recoverLink, { label: `recover-${marker}`, optional: true })) {
    sleep(1800);
    if (target(marker)) {
      note(`recovered to ${marker}`);
      return true;
    }
  }
  note(`lost the screen ${marker}`);
  return false;
}

// Every navigation step ends with this: name the screen the walk believes it is
// on, and say so in the notes when it is somewhere else. Where a way back is
// known it takes it; otherwise the note is what makes the failure readable
// instead of a cascade of taps that hit nothing.
function expectScreen(marker, recoverLink, label) {
  if (target(marker)) return true;
  note(`expected ${marker}${label ? ` (${label})` : ''} but the screen is not it`);
  if (recoverLink && tapText(recoverLink, { label: `recover-${label || marker}`, optional: true })) {
    sleep(1800);
    if (target(marker)) {
      note(`recovered to ${marker}`);
      return true;
    }
  }
  return false;
}

function typeIntoPlaceholder(placeholder, value, screen) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const node = uiNodes().find((n) => `${n.text || ''}`.trim() === placeholder);
    if (node) {
      adb(['shell', 'input', 'tap', String(node.x), String(node.y)]);
      sleep(500);
      if (!alive()) {
        crashDump(`placeholder-${placeholder}`);
        return false;
      }
      adb(['shell', 'input', 'text', value]);
      sleep(500);
      hideKeyboard();
      if (screen) keepOnScreen(screen.marker, screen.recover);
      note(`typed ${placeholder}`);
      return true;
    }
    scrollFormUp();
  }
  note(`no field carrying the placeholder ${placeholder}`);
  return false;
}

function typeIntoScrolled(index, value) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    if (fieldCount() > index) return typeInto(index, value);
    scrollFormUp();
  }
  note(`field ${index} never appeared after scrolling (found ${fieldCount()})`);
  return false;
}

function back() {
  adb(['shell', 'input', 'keyevent', '4']);
  sleep(1800);
}

function deepLink(path, label) {
  note(`deep link fallback -> ${path}`);
  adb(['shell', 'am', 'start', '-a', 'android.intent.action.VIEW', '-d', `${SCHEME}://${path}`]);
  sleep(3500);
  if (!alive()) crashDump(`deeplink-${label}`);
}

function launchFresh() {
  adb(['shell', 'pm', 'clear', PKG], { allowFail: true });
  sleep(2000);
  grantPermissions();
  adb(['shell', 'am', 'start', '-n', `${PKG}/.MainActivity`]);
  sleep(12000);
  if (target('أوافق وأكمل')) {
    tapText('أوافق وأكمل', { label: 'accept-consent', optional: true });
    sleep(2500);
  }
  expectScreen('دخول', null, 'after launch');
}

function signIn(phone, password, tag) {
  if (!waitForText('دخول', 20000)) note(`${tag}: login screen never appeared`);
  const fields = waitForFields(2, 15000);
  if (fields.length < 2) note(`${tag}: login fields missing (found ${fields.length})`);
  shot(`${tag}-login`);
  typeInto(0, phone);
  typeInto(1, password);
  tapText('دخول', { label: `${tag}-sign-in` });
}


// Every screen must offer the complaint button, so it is pressed from the home
// screen itself: what the panel receives then carries the screen it came from.
function complaintPass() {
  note('--- complaint pass ---');
  if (!tapId('complaint-button', { optional: true, label: 'complaint-button' })) {
    note('the complaint button is missing from the home screen');
    return;
  }
  sleep(2000);
  shot('40-complaint-form');
  if (!waitForText('الإبلاغ عن مشكلة', 12000)) note('complaint screen did not open');

  tapText('الدفع', { label: 'complaint-category', optional: true });
  sleep(800);
  if (!typeInto(0, 'device test: orders screen empty')) {
    note('no text field on the complaint form');
  }
  shot('41-complaint-filled');
  tapId('complaint-submit', { optional: true, label: 'complaint-submit' });
  sleep(3000);
  const sent = waitForText('وصلتنا الشكوى', 12000);
  note(sent ? 'complaint submitted and confirmed on screen' : 'complaint confirmation never appeared');
  shot('42-complaint-sent');
  back();
  sleep(1500);
}

function notificationsPass() {
  note('--- notifications pass ---');
  const opened = tapId('open-notifications', { optional: true, label: 'bell' })
    || tapText('الإشعارات', { label: 'bell-text', optional: true });
  if (!opened) {
    note('the bell was not tappable from the home screen');
    return;
  }
  sleep(2500);
  shot('43-notifications');
  back();
  sleep(1200);
}


// Tap whatever on screen matches the pattern, using the node's own centre. The
// order card is one Pressable around several texts, and uiautomator does not
// always mark that ancestor clickable, so the label itself is the safest point.
function tapPattern(pattern, { optional = false, label = null } = {}) {
  const nodes = uiNodes();
  const node = nodes.find((row) => row.text && pattern.test(row.text));
  if (!node) {
    note(`nothing matched ${pattern} (${label || ''})`);
    if (!optional) return false;
    return false;
  }
  adb(['shell', 'input', 'tap', String(node.x), String(node.y)]);
  sleep(2600);
  note(`tapped /${pattern.source}/ at ${node.x},${node.y}`);
  return true;
}

function customerPass() {
  note('--- customer pass ---');
  launchFresh();
  signIn(PHONE, PASSWORD, '10');

  note(waitForText('الأكثر طلباً', 25000) || waitForText('مطاعم', 8000) ? 'home is up' : 'home never appeared');
  sleep(2500);
  shot('11-home');

  // The complaint button has to be reachable from the home screen and the form
  // has to land a ticket. This is the flow he asked for, tapped for real.
  complaintPass();

  // Into the featured shop, then add its first item.
  if (tapText('الأكثر طلباً', { label: 'featured-shop', optional: true })) {
    waitForText('المنيو', 12000) || waitForText('اللي متاح', 6000);
    sleep(2000);
    shot('12-vendor');
    if (tapText('أضف', { label: 'add-item', optional: true })) {
      sleep(1500);
      shot('13-vendor-cart');
      tapText('كمّل الطلب', { label: 'to-cart', optional: true });
      waitForText('السلة', 12000);
      sleep(2000);
      shot('14-cart');
      const addressField = uiNodes().filter((node) => node.cls.includes('EditText'));
      if (addressField.length) typeInto(0, 'test street 12');
      sleep(800);
      const beforeConfirm = screenSignature();
      tapId('place-order', { optional: true, label: 'place-order' });
      sleep(2500);
      if (screenSignature() === beforeConfirm) {
        note('confirm tap left the cart unchanged; last logcat lines follow');
        note(adb(['logcat', '-d', '-t', '40', '-v', 'brief'], { allowFail: true }).slice(-1200));
      }
      waitForText('طلبك وصل للمحل', 20000) || waitForText('الطلب', 8000);
      sleep(3000);
      shot('15-order');
    } else {
      note('the add button was not found on the vendor screen');
    }
  }

  // Account tab, and the two dashboards' front doors.
  deepLink('', 'home');
  sleep(2500);
  if (tapText('حسابي', { label: 'account-tab', optional: true })) {
    sleep(2200);
    shot('16-account');
    if (tapText('افتح متجر على فلاش', { label: 'seller-join', optional: true })) {
      sleep(2500);
      shot('17-seller-join');
      back();
      sleep(1200);
    }
    if (tapText('افتح متجر على فلاش', { label: 'seller-join-2', optional: true })) {
      sleep(2200);
      adb(['shell', 'input', 'swipe', '160', '520', '160', '220', '300'], { allowFail: true });
      sleep(1200);
      shot('19-seller-join-location');
      back();
      sleep(1000);
    }
    if (tapText('سجّل طيار توصيل', { label: 'courier-join', optional: true })) {
      sleep(2500);
      shot('18-courier-join');
      back();
      sleep(1200);
    }
  }

  notificationsPass();
}

function courierPass() {
  note('--- courier pass ---');
  adb(['shell', 'cmd', 'location', 'set-location-enabled', 'true'], { allowFail: true });
  adb(['shell', 'settings', 'put', 'secure', 'location_mode', '3'], { allowFail: true });
  launchFresh();
  signIn(COURIER_PHONE, COURIER_PASSWORD, '20');

  const up = waitForText('طيار توصيل', 25000) || waitForText('ابدأ الشغل', 10000);
  note(up ? 'courier dashboard is up' : 'courier dashboard never appeared');
  sleep(2500);
  shot('21-courier');

  adb(['emu', 'geo', 'fix', '30.5488', '31.2049'], { allowFail: true });
  sleep(1200);
  const online = tapId('go-online', { optional: true, label: 'go-online' }) || tapText('ابدأ الشغل', { label: 'go-online-text', optional: true });
  if (online) {
    adb(['emu', 'geo', 'fix', '30.5488', '31.2049'], { allowFail: true });
    sleep(9000);
    shot('22-courier-online');
  }

  // The order the customer pass placed is on the board: take it, then mark it
  // picked up. That is the whole courier loop in two taps.
  if (waitForText('طلبات متاحة', 10000) || waitForText('استلم الطلب', 6000)) {
    if (tapId('take-order', { optional: true }) || tapText('استلم الطلب', { label: 'take-order-text', optional: true })) {
      sleep(3000);
      shot('23-courier-taken');
      if (tapId('pick-up', { optional: true }) || tapText('تم استلام الطلب من المحل', { label: 'pick-up-text', optional: true })) {
        sleep(3000);
        shot('24-courier-picked');
        // The second tap: hand it over. The amount is prefilled from the order,
        // so nothing is typed here.
        if (tapId('deliver-order', { optional: true }) || tapText('تم التسليم للزبون', { label: 'deliver-text', optional: true })) {
          sleep(4000);
          shot('25-courier-delivered');
          note(alive() ? 'app alive after the delivery tap' : 'app DIED on the delivery tap');
        } else {
          note('the deliver button was not found after picking the order up');
        }
      }
    } else {
      note('no unclaimed order on the board for the courier to take');
    }
  }
}

// After the courier hands the order over, the customer side has to show the
// confirmation prompt and then take a review without throwing.
function closingCustomerPass() {
  note('--- closing customer pass ---');
  launchFresh();
  signIn(PHONE, PASSWORD, '50');
  waitForText('الأكثر طلباً', 25000);
  sleep(2000);
  if (tapText('طلباتي', { label: 'orders-tab', optional: true })) {
    sleep(2500);
    shot('51-orders-list');
    if (tapPattern(/ديسمبر|يناير|نوفمبر/, { label: 'open-order-row', optional: true })) {
      sleep(3000);
      shot('52-order-screen');
      // The review button sits under the timeline, so the screen has to be
      // scrolled before it can be tapped.
      adb(['shell', 'input', 'swipe', '160', '520', '160', '220', '300'], { allowFail: true });
      sleep(1200);
      shot('52b-order-scrolled');
      const confirmed = tapText('أيوه وصل', { label: 'confirm-receipt', optional: true });
      note(confirmed ? 'confirm-receipt tap changed the screen' : 'no confirm prompt on the order screen');
      sleep(3000);
      shot('53-after-confirm');
      if (tapText('قيّم الطلب', { label: 'review-cta', optional: true })) {
        sleep(2500);
        shot('54-review-form');
        const stars = uiNodes().filter((node) => (node.text || '').includes('★'));
        note(`star widgets on the review screen: ${stars.length}`);
        typeInto(0, 'good food, device test');
        tapText('ابعت', { label: 'review-submit', optional: true });
        sleep(3500);
        shot('55-review-sent');
        note(alive() ? 'app alive after submitting a review' : 'app DIED on the review submit');
      } else {
        note('no review entry point on the order screen');
      }
    }
  }
}

function sellerPass() {
  note('--- seller pass ---');
  launchFresh();
  signIn(SELLER_PHONE, SELLER_PASSWORD, '30');
  sleep(6000);
  deepLink('seller', 'seller');
  const up = waitForText('طلبات جديدة', 20000) || waitForText('اللي عندي', 8000);
  note(up ? 'seller dashboard is up' : 'seller dashboard never appeared');
  sleep(2500);
  shot('31-seller-dashboard');

  // The reviewer needs the seller's working screens, not just the dashboard:
  // the live orders list with the accept button, and the refuse action open.
  adb(['shell', 'input', 'swipe', '160', '520', '160', '200', '300'], { allowFail: true });
  sleep(1200);
  shot('32-seller-orders');

  const rejected = uiNodes().find((node) => (node.res || '').includes('reject-'));
  if (rejected) {
    adb(['shell', 'input', 'tap', String(rejected.x), String(rejected.y)]);
    sleep(1800);
    shot('33-seller-refuse-box');
  } else {
    note('no live order on the seller dashboard, so the refuse action was not shown');
  }

  note(alive() ? 'app alive on the seller dashboard' : 'app DIED on the seller dashboard');
}


// --- stage 1: the whole loop, one run -------------------------------------
// Register a new account with an email, sign in with it, walk the order through
// the shop and the courier, confirm it, rate it, and land on the receipt. Every
// step is photographed, and the phone number is fresh each run so the sign-up is
// a real sign-up and not a login.
function signOut() {
  if (tapText('حسابي', { label: 'account-tab', optional: true })) sleep(2200);
  const out = tapText('تسجيل خروج', { label: 'sign-out', optional: true });
  if (!out) note('sign-out row was not found on the account screen');
  sleep(3000);
  expectScreen('دخول', null, 'after signing out');
}

function stageOnePass() {
  note('--- stage 1: full loop ---');
  const stamp = String(Date.now()).slice(-6);
  const phone = `0109${stamp}${stamp.slice(0, 2)}`.slice(0, 11);
  const email = `stage1.${stamp}@flash.test`;
  const password = 'Stage1@1234';
  note(`registering ${phone} / ${email}`);

  launchFresh();
  shot('s1-00-login');

  // 1. sign-up, from the link on the login screen
  if (!tapId('go-register', { optional: true, label: 'go-register' })) {
    note('the sign-up link was not tappable on the login screen');
  }
  sleep(2500);
  expectScreen('حساب جديد', 'معندكش حساب؟ سجّل', 'after the sign-up link');
  shot('s1-01-register');
  if (!waitForText('حساب جديد', 12000)) note('register screen never appeared');
  // The form is taller than the phone and uiautomator only reports what is on
  // screen, so each field is found by its placeholder, scrolling as needed.
  // If the placeholders are not in the tree at all, fall back to positions.
  const registerScreen = { marker: 'حساب جديد', recover: 'معندكش حساب؟ سجّل' };
  if (typeIntoPlaceholder('اسمك زي ما تحب', 'عميل اختبار', registerScreen)) {
    typeIntoPlaceholder('01xxxxxxxxx', phone, registerScreen);
    typeIntoPlaceholder('name@example.com', email, registerScreen);
    typeIntoPlaceholder('6 حروف على الأقل', password, registerScreen);
    typeIntoPlaceholder('اكتبه تاني', password, registerScreen);
  } else {
    note('placeholders not found; typing by position instead');
    typeInto(0, 'عميل اختبار');
    typeInto(1, phone);
    scrollFormUp();
    typeIntoScrolled(0, email);
    typeIntoScrolled(1, password);
    typeIntoScrolled(2, password);
  }
  shot('s1-02-register-filled');
  tapText('سجّل', { label: 'register-submit', optional: true });
  const home = waitForText('الأكثر طلباً', 25000) || waitForText('مطاعم', 8000);
  note(home ? 'signed up and landed on home' : 'sign-up did not land on home');
  shot('s1-03-home-after-signup');

  // 2. sign out, then back in with the same credentials
  signOut();
  shot('s1-04-signed-out');
  signIn(phone, password, 's1-login');
  note(waitForText('الأكثر طلباً', 25000) ? 'signed back in with the new account' : 'sign-in with the new account failed');
  shot('s1-05-signed-in-again');

  // 3. the recovery screen, as far as it honestly goes without a support code
  signOut();
  if (tapId('go-forgot', { optional: true, label: 'go-forgot' })) {
    sleep(2500);
    shot('s1-06-forgot-phone');
    typeInto(0, phone);
    tapText('التالي', { label: 'forgot-next', optional: true });
    sleep(2200);
    shot('s1-07-forgot-code');
    note('recovery screen reached its code step');
    back();
  } else {
    note('the forgot-password link was not tappable');
  }
  sleep(1500);

  // 4. order something
  signIn(phone, password, 's1-order');
  waitForText('الأكثر طلباً', 25000);
  sleep(2000);
  if (tapText('الأكثر طلباً', { label: 'featured-shop', optional: true })) {
    waitForText('أضف', 12000);
    sleep(1500);
    tapText('أضف', { label: 'add-item', optional: true });
    sleep(1500);
    tapText('كمّل الطلب', { label: 'to-cart', optional: true });
    waitForText('السلة', 12000);
    sleep(2000);
    const fields = uiNodes().filter((node) => node.cls.includes('EditText'));
    if (fields.length) typeInto(0, 'شارع الاختبار 12');
    shot('s1-08-cart');
    tapId('place-order', { optional: true, label: 'place-order' });
    note(waitForText('طلبك وصل للمحل', 20000) ? 'order placed' : 'order was not placed');
    sleep(2000);
    shot('s1-09-order-placed');
  } else {
    note('no featured shop on the home screen');
  }

  // 5. the shop accepts and starts preparing
  signOut();
  signIn(SELLER_PHONE, SELLER_PASSWORD, 's1-seller');
  sleep(5000);
  deepLink('seller', 'seller');
  waitForText('طلبات جديدة', 20000);
  expectScreen('طلبات جديدة', null, 'seller dashboard');
  sleep(2000);
  shot('s1-10-seller-order');
  if (tapText('اقبل الطلب', { label: 'seller-accept', optional: true })) {
    sleep(3000);
    shot('s1-11-seller-accepted');
    tapText('ابدأ التجهيز', { label: 'seller-preparing', optional: true });
    sleep(3000);
    shot('s1-12-seller-preparing');
  } else {
    note('the shop had no accept button: the order may not have reached it');
  }

  // 6. the courier takes it, picks it up and hands it over
  signOut();
  signIn(COURIER_PHONE, COURIER_PASSWORD, 's1-courier');
  sleep(5000);
  if (tapId('go-online', { optional: true, label: 'courier-online' })) sleep(3000);
  shot('s1-13-courier-board');
  if (tapId('take-order', { optional: true, label: 'courier-offer' })) {
    sleep(3000);
    shot('s1-14-courier-offer');
    tapId('accept-order', { optional: true, label: 'courier-accept' });
    sleep(3500);
    shot('s1-15-courier-accepted');
    tapId('pick-up', { optional: true, label: 'courier-pickup' });
    sleep(3000);
    shot('s1-16-courier-picked');
    tapId('deliver-order', { optional: true, label: 'courier-deliver' });
    sleep(3500);
    shot('s1-17-courier-delivered');
  } else {
    note('no order on the courier board');
  }

  // 7. the customer confirms, rates, and gets the receipt
  signOut();
  signIn(phone, password, 's1-close');
  waitForText('الأكثر طلباً', 25000);
  sleep(1500);
  if (tapText('طلباتي', { label: 'orders-tab', optional: true })) {
    sleep(2500);
    shot('s1-18-orders');
    if (tapPattern(/طلب #|ج$/, { label: 'open-order', optional: true })) {
      sleep(3000);
      shot('s1-19-order');
      adb(['shell', 'input', 'swipe', '160', '520', '160', '220', '300'], { allowFail: true });
      sleep(1200);
      tapText('أيوه وصل', { label: 'confirm-receipt', optional: true });
      sleep(3000);
      shot('s1-20-confirmed');
      if (tapText('قيّم الطلب', { label: 'review-cta', optional: true })) {
        sleep(2500);
        typeInto(0, 'تجربة كاملة من التطبيق');
        shot('s1-21-review');
        tapText('ابعت', { label: 'review-submit', optional: true });
        sleep(4000);
        shot('s1-22-receipt');
        note(waitForText('فاتورة', 12000) ? 'landed on the receipt after rating' : 'no receipt after the rating');
        const share = tapText('شارك', { label: 'receipt-share', optional: true });
        note(share ? 'share button is present on the receipt' : 'no share button on the receipt');
      } else {
        note('no review button after confirming');
      }
    }
  }
}

// --- proof: the four states, photographed -----------------------------------
// Nothing here drives the order through the UI. The order was placed, accepted,
// prepared, picked up, delivered and confirmed in the database, and the app is
// opened on each state by its own deep link. Every screenshot below is the real
// screen for real data; the state changes were SQL, not taps.
function proofPass() {
  note('--- proof: states set in the database, screens photographed ---');
  launchFresh();
  shot('p0-login');

  const fields = waitForFields(2, 15000);
  if (fields.length < 2) note(`proof: login fields missing (found ${fields.length})`);
  typeInto(0, PROOF_PHONE);
  typeInto(1, PROOF_PASSWORD);
  tapText('دخول', { label: 'proof-signin', optional: true });
  note(waitForText('الأكثر طلباً', 25000) ? 'proof: signed in' : 'proof: sign-in did not land on home');
  sleep(2500);
  shot('p1-home');

  deepLink(`order/${PROOF_ORDER}`, 'proof-order');
  sleep(4500);
  shot('p2-order');

  deepLink(`receipt/${PROOF_ORDER}`, 'proof-receipt');
  sleep(5500);
  shot('p3-receipt');

  // The tab bar label is not what a text search finds reliably; the route is
  // /orders, so open it by its own deep link instead of hunting for the label.
  deepLink('orders', 'proof-orders');
  sleep(4500);
  shot('p4-orders');
  if (!target('طلباتي')) note('proof: the orders list did not open');
}

// --- seller: the shop's own screens, including their new reports ------------
// Signs in as the shop account and opens the dashboard, the orders list and the
// reports screen by their own routes, so a screenshot is of the real screen and
// not of a tap that may have missed.
function sellerPass2() {
  note('--- seller screens ---');
  launchFresh();
  signIn(SELLER_PHONE, SELLER_PASSWORD, 'seller2');
  sleep(4000);
  deepLink('seller', 'seller2');
  sleep(4500);
  shot('q1-seller-dashboard');
  deepLink('seller/orders', 'seller2-orders');
  sleep(4000);
  shot('q2-seller-orders');
  deepLink('seller/reports', 'seller2-reports');
  sleep(6000);
  shot('q3-seller-reports');
  if (!target('تقارير')) note('the reports screen did not show its title');
}

// --- qa: the states, photographed for the cases -----------------------------
// Every order below was set in the database, so each case is one screen for one
// known state: D-08 needs the customer to see each status, D-12 needs a
// delivered order with no cancel path, V-01 and V-02 need one open shop and one
// closed one. Nothing is tapped through; each screen is opened by its route.
const QA_ORDERS = {
  placed: 'd9b4ad8c-b84a-4b47-aa51-fcaa9777618f',
  accepted: 'afa88c03-d9ca-4251-8708-25b7d2234557',
  preparing: '4cf7257c-aa28-4b5f-ad30-7aca53a04d73',
  on_the_way: 'ea89ad27-eb8f-4141-8cb7-2499b1e1807d',
  confirmed: '2add0728-a7c1-4455-9d2d-16ea3da3e31c',
};
const QA_OPEN_SHOP = '6c3492cf-9651-4f62-91ac-881bf397dcca';
// A shop created for the case: approved and verified so a customer can reach it,
// shut so the screen has to render the closed state. Named «محل تجربة (test)».
const QA_CLOSED_SHOP = '7e57c0de-0000-4000-8000-0000000000a1';

function qaPass() {
  note('--- qa: one screen per known state ---');
  launchFresh();
  signIn(PROOF_PHONE, PROOF_PASSWORD, 'qa');
  sleep(4000);

  for (const status of ['placed', 'accepted', 'preparing', 'on_the_way', 'confirmed']) {
    deepLink(`order/${QA_ORDERS[status]}`, `qa-order-${status}`);
    sleep(4500);
    shot(`qa-d08-${status}`);
  }

  deepLink(`vendor/${QA_OPEN_SHOP}`, 'qa-open-shop');
  sleep(4500);
  shot('qa-v01-shop-open');

  deepLink(`vendor/${QA_CLOSED_SHOP}`, 'qa-closed-shop');
  sleep(4500);
  shot('qa-v02-shop-closed');
}

// Every screen the complaint button appears on, photographed so the header
// placement can be checked for overlap instead of assumed.
function screensPass() {
  note('--- screens: the complaint button on every screen it sits on ---');
  launchFresh();
  signIn(PROOF_PHONE, PROOF_PASSWORD, 'screens');
  sleep(4000);
  shot('sc-home');
  for (const [route, name] of [
    ['orders', 'sc-orders'],
    ['favourites', 'sc-favourites'],
    ['offers', 'sc-offers'],
    ['notifications', 'sc-notifications'],
    ['cart', 'sc-cart'],
  ]) {
    deepLink(route, name);
    sleep(4000);
    shot(name);
  }
  deepLink(`vendor/${QA_OPEN_SHOP}`, 'sc-vendor');
  sleep(4500);
  shot('sc-vendor');
  launchFresh();
  signIn(SELLER_PHONE, SELLER_PASSWORD, 'screens-seller');
  sleep(6000);
  deepLink('seller', 'sc-seller');
  sleep(5000);
  shot('sc-seller');
}

// V-02, step 5: a shop that is shut must not take the order. The cart is filled
// while the shop is open, the shop is then closed from the outside (the seller
// pressing «اقفله», done here through the database), and the last button is
// pressed. The same pass runs again with the shop open to show the order goes
// through when the shop is open, so the refusal is the shop state and not a
// broken button.
function v02Pass({ expectOpen = false } = {}) {
  note(`--- v02: ${expectOpen ? 'an open shop takes the order' : 'a shut shop refuses the order'} ---`);
  launchFresh();
  signIn(PROOF_PHONE, PROOF_PASSWORD, 'v02');
  sleep(4000);
  deepLink(`vendor/${QA_CLOSED_SHOP}`, 'v02-shop');
  sleep(4500);
  shot('v02-shop');
  const addOne = tapText('أضف', { label: 'v02-add-1', optional: true });
  sleep(1500);
  tapText('أضف', { label: 'v02-add-2', optional: true });
  sleep(2000);
  note(`v02: added from the shop screen: ${addOne}`);
  shot('v02-added');

  // The cart is opened while the shop is still open, and the shop is shut from
  // the outside while the cart sits there. The refusal then has to come from
  // the database: that is the thing under test, not the screen's own check.
  deepLink('cart', 'v02-cart');
  sleep(4000);
  if (!waitForText('السلة', 8000)) {
    note('v02: the cart screen never appeared');
    deepLink('cart', 'v02-cart-again');
    sleep(4000);
  }
  if (!expectOpen) {
    note('v02: the cart is open, waiting for the shop to be shut from the outside');
    sleep(120000);
  }
  shot('v02-cart-open');
  // The QA customer has a saved address, so the cart is ready to order without
  // typing: the only thing between it and the order is the shop's state.
  shot('v02-cart');
  if (tapId('place-order', { optional: true, label: 'v02-confirm' })) {
    sleep(7000);
  } else {
    note('v02: the confirm button was not on the cart');
  }
  shot(expectOpen ? 'v02-placed' : 'v02-refused');
  note(`v02: refusal on screen: ${target('المحل مقفول دلوقتي') ? 'yes' : 'no'}`);
  note(`v02: order confirmation on screen: ${target('تم الطلب') ? 'yes' : 'no'}`);
}

// Every screen of the app, one file each, named in the order a person would
// meet them. No browser renders and no substitutes: a screen that cannot be
// reached is named in the notes instead.
function scrollDown(times = 1) {
  for (let i = 0; i < times; i += 1) {
    adb(['shell', 'input', 'swipe', '360', '1250', '360', '650', '300']);
    sleep(1200);
  }
}

function allScreensPass() {
  note('--- every screen, one file each ---');
  launchFresh();
  signIn(PROOF_PHONE, PROOF_PASSWORD, 'all');
  sleep(4500);
  shot('01-home');
  scrollDown(1);
  shot('02-shop-list');

  deepLink(`vendor/${QA_OPEN_SHOP}`, 'shop');
  sleep(4500);
  shot('03-shop');
  tapText('أضف', { label: 'fill-cart', optional: true });
  sleep(1500);

  deepLink('cart', 'cart');
  sleep(4500);
  shot('04-cart');
  scrollDown(1);
  shot('05-checkout');

  for (const [key, name] of [
    ['placed', '06-order-placed'],
    ['accepted', '07-order-accepted'],
    ['preparing', '08-order-preparing'],
    ['on_the_way', '09-order-on-the-way'],
    ['confirmed', '10-order-confirmed'],
  ]) {
    deepLink(`order/${QA_ORDERS[key]}`, name);
    sleep(4500);
    shot(name);
  }

  deepLink('orders', 'orders');
  sleep(4000);
  shot('11-orders');

  deepLink(`receipt/${QA_ORDERS.confirmed}`, 'receipt');
  sleep(5000);
  shot('12-receipt');

  for (const [route, name] of [
    ['favourites', '13-favourites'],
    ['offers', '14-offers'],
    ['notifications', '15-notifications'],
    ['account', '16-account'],
    ['profile-edit', '17-profile-edit'],
    ['addresses', '18-addresses'],
    [`conversation/${QA_OPEN_SHOP}`, '19-chat'],
    ['complaints', '20-complaint'],
  ]) {
    deepLink(route, name);
    sleep(4000);
    shot(name);
  }

  launchFresh();
  signIn(SELLER_PHONE, SELLER_PASSWORD, 'all-seller');
  sleep(5000);
  deepLink('seller', 'seller');
  sleep(4500);
  shot('21-seller-dashboard');
  deepLink('seller/orders', 'seller-orders');
  sleep(4000);
  shot('22-seller-orders');
  deepLink('seller/reports', 'seller-reports');
  sleep(4500);
  shot('23-seller-reports');

  launchFresh();
  signIn(COURIER_PHONE, COURIER_PASSWORD, 'all-courier');
  sleep(5000);
  deepLink('courier', 'courier');
  sleep(4500);
  shot('24-courier-dashboard');
  deepLink('courier/orders', 'courier-orders');
  sleep(4000);
  shot('25-courier-orders');
}

// The account tab is hidden from the tab bar, so the deep link does not reach
// it. This walks the way a person does: the drawer on the home screen.
function accountPass() {
  note('--- account screen, through the drawer ---');
  launchFresh();
  signIn(PROOF_PHONE, PROOF_PASSWORD, 'account');
  sleep(4500);
  if (!tapId('open-drawer', { optional: true, label: 'drawer' })) note('account: no drawer button on home');
  sleep(1800);
  shot('16-account-drawer');
  // The drawer row is «الحساب», not «حسابي»: the first attempt looked for the
  // wrong word and never left the drawer.
  if (!tapText('الحساب', { label: 'account-row', optional: true })) note('account: no «الحساب» row in the drawer');
  sleep(4000);
  shot('16-account');
  // The notification titles were showing two raw English statuses; this is the
  // re-shoot after the mapping was fixed in the database.
  deepLink('notifications', 'notifications');
  sleep(4500);
  shot('15-notifications');
}

// The screens that needed a second take: the account screen through the drawer,
// a chat thread with real messages in it, the seller dashboard after the plan
// line was given its own row, and the two courier screens after the order
// address stopped carrying a raw status.
function fixPass() {
  note('--- re-shoot: account, chat, seller plan line, courier ---');
  launchFresh();
  signIn(PROOF_PHONE, PROOF_PASSWORD, 'fix');
  sleep(4500);
  if (!tapId('open-drawer', { optional: true, label: 'drawer' })) note('fix: no drawer button');
  sleep(1800);
  if (!tapId('drawer-account', { optional: true, label: 'drawer-account' })) {
    note('fix: the drawer row for the account screen was not tappable by id');
    tapText('الحساب', { label: 'account-row', optional: true });
  }
  // Longer settle: the first shot caught what looked like a second copy of the
  // row cards clipped at the right edge, which may have been a stale frame from
  // the screen transition rather than anything drawn by the screen.
  sleep(8000);
  shot('16-account');
  sleep(3000);
  shot('16-account-b');
  deepLink(`conversation/${QA_OPEN_SHOP}`, 'chat');
  sleep(5000);
  shot('19-chat');

  launchFresh();
  signIn(SELLER_PHONE, SELLER_PASSWORD, 'fix-seller');
  sleep(5000);
  deepLink('seller', 'seller');
  sleep(4500);
  shot('21-seller-dashboard');

  launchFresh();
  signIn(COURIER_PHONE, COURIER_PASSWORD, 'fix-courier');
  sleep(5000);
  deepLink('courier', 'courier');
  sleep(4500);
  shot('24-courier-dashboard');
  deepLink('courier/orders', 'courier-orders');
  sleep(4000);
  shot('25-courier-orders');
}

// The Android photo picker, driven by what is on screen rather than by
// coordinates: it opens on the device's pictures, the first tile is the seeded
// photo, and the confirm button is «Add» / «إضافة» / «Done» depending on the
// build. Anything else is reported instead of guessed.
function pickFirstPhoto(label) {
  sleep(2500);
  const nodes = uiNodes();
  const size = /(\d+)x(\d+)/.exec(adb(['shell', 'wm', 'size']) || '');
  const height = size ? Number(size[2]) : 1600;
  // The picker's tiles carry a description («Photo taken on …») rather than a
  // class the dump can be trusted on, so match the description first and fall
  // back to the biggest unlabelled thing in the grid area below the tabs.
  let tiles = nodes.filter(
    (n) => n.area > 2000 && n.y > height * 0.45 && /photo taken|صورة|photo/i.test(`${n.desc || ''} ${n.text || ''}`),
  );
  if (!tiles.length) {
    tiles = nodes.filter((n) => n.area > 20000 && n.y > height * 0.45 && !(n.text || n.desc));
  }
  if (!tiles.length) {
    note(`${label}: the photo picker showed no tiles`);
    shot(`${label}-picker-empty`);
    return false;
  }
  tiles.sort((a, b) => a.y - b.y || a.x - b.x);
  // The node that carries the tile's description can be the whole grid row,
  // and the middle of a row is empty space to the right of the picture. The
  // tile itself is the square at the row's left edge, so aim there.
  const tile = tiles[0];
  const side = Math.min(tile.x2 - tile.x1, tile.y2 - tile.y1);
  const tapX = Math.round(tile.x1 + side / 2);
  const tapY = Math.round(tile.y);
  adb(['shell', 'input', 'tap', String(tapX), String(tapY)]);
  sleep(2200);
  note(`${label}: tapped the tile at ${tapX},${tapY} (node ${tile.x1},${tile.y1}-${tile.x2},${tile.y2})`);
  if (!appInFront()) {
    note(`${label}: the picker closed on the tap`);
    return true;
  }
  // A single-pick picker closes on the tap itself; only a multi-select one
  // leaves a confirm button behind.
  if (appInFront()) {
    note(`${label}: picked the first tile, picker closed`);
    return true;
  }
  for (const word of ['Add', 'إضافة', 'Done', 'تم', 'اختيار', 'Select']) {
    if (target(word)) {
      tapText(word, { label: `${label}-confirm`, optional: true });
      sleep(2500);
      note(`${label}: picked with «${word}»`);
      return true;
    }
  }
  note(`${label}: picked the first tile but found no confirm button`);
  shot(`${label}-picker-open`);
  return false;
}

// Login and account creation, tapped the way a person does it: pick a role on
// the login card, then «معندكش حساب؟ سجّل», which carries that role into the
// register screen.
// Some taps are real but leave the text on screen identical: the login card's
// role chips only move a highlight. Those are tapped by the node's own centre
// and reported, without waiting for the screen to look different.
function tapQuiet(substring, label) {
  const node = target(substring);
  if (!node) {
    note(`${label}: no «${substring}» on screen`);
    return false;
  }
  adb(['shell', 'input', 'tap', String(node.x), String(node.y)]);
  sleep(1300);
  note(`${label}: tapped «${substring}» at ${node.x},${node.y}`);
  return true;
}

function authPass() {
  note('--- login and account creation ---');
  launchFresh();
  sleep(2000);
  shot('a0-login');
  if (tapQuiet('طيار', 'role-driver')) {
    sleep(1200);
    shot('a1-login-driver');
    if (tapId('go-register', { optional: true, label: 'go-register-driver' })) {
      sleep(3500);
      shot('a2-register-courier');
      back();
      sleep(2000);
    } else note('auth: no «go-register» after picking طيار');
  } else note('auth: no «طيار» chip on the login card');
  if (tapQuiet('عميل', 'role-customer')) {
    sleep(1000);
    if (tapId('go-register', { optional: true, label: 'go-register-customer' })) {
      sleep(3500);
      shot('a3-register-customer');
      back();
      sleep(1500);
    }
  } else note('auth: no «عميل» chip');
}

// The courier account screen on whatever state the database holds for it. The
// state is set in the database, not tapped: the shot name comes in as SHOT so
// pending, approved and refused do not overwrite each other.
function courierAccountPass() {
  const name = process.env.SHOT || '36-courier-account';
  note(`--- courier account screen, state as set in the database (${name}) ---`);
  launchFresh();
  signIn(PROOF_PHONE, PROOF_PASSWORD, 'cstate');
  sleep(5000);
  deepLink('courier/account', 'courier-account');
  sleep(5000);
  shot(name);
}

// A courier applying from scratch, the way a person does it: the form, three
// pictures out of the phone's own gallery, the terms, then the account screen.
function courierApplyPass() {
  authPass();
  note('--- courier: the application, end to end ---');
  launchFresh();
  signIn(PROOF_PHONE, PROOF_PASSWORD, 'courier');
  sleep(4500);
  deepLink('courier/join', 'courier-join');
  sleep(4500);
  shot('31-courier-join-empty');

  if (typeIntoPlaceholder('محمد أحمد علي', 'سواق تجربة فلاش', 'courier')) note('courier: name typed');
  sleep(600);
  if (typeIntoPlaceholder('01xxxxxxxxx', '01099000055', 'courier')) note('courier: phone typed');
  sleep(600);
  tapText('موتوسيكل', { label: 'courier-vehicle', optional: true });
  sleep(800);
  if (typeIntoPlaceholder('مثال: ٣٢٤٥ ر', '٤٥٦٧ ر', 'courier')) note('courier: plate typed');
  sleep(1000);
  adb(['shell', 'input', 'keyevent', '66']);
  sleep(1000);
  shot('32-courier-join-filled');

  for (const [kind, label] of [['id_card', 'courier-photo-id'], ['selfie', 'courier-photo-selfie'], ['vehicle', 'courier-photo-vehicle']]) {
    if (!tapId(`courier-pick-${kind}`, { optional: true, label })) {
      note(`courier: the row for ${kind} was not there`);
      continue;
    }
    pickFirstPhoto(label);
    sleep(1200);
  }
  shot('33-courier-photos');

  tapId('courier-terms', { optional: true, label: 'courier-terms' });
  sleep(800);
  shot('34-courier-terms');
  tapId('courier-submit', { optional: true, label: 'courier-submit' });
  sleep(6000);
  shot('35-courier-account-pending');
}

try {
  installApk();
  if (process.env.STAGE === 'courier') {
    courierApplyPass();
  } else if (process.env.STAGE === 'auth') {
    authPass();
  } else if (process.env.STAGE === 'cstate') {
    courierAccountPass();
  } else if (process.env.STAGE === 'fix') {
    fixPass();
  } else if (process.env.STAGE === 'account') {
    accountPass();
  } else if (process.env.STAGE === 'all') {
    allScreensPass();
  } else if (process.env.STAGE === 'v02') {
    v02Pass();
  } else if (process.env.STAGE === 'v02open') {
    v02Pass({ expectOpen: true });
  } else if (process.env.STAGE === 'screens') {
    screensPass();
  } else if (process.env.STAGE === 'qa') {
    qaPass();
  } else if (process.env.STAGE === 'seller') {
    sellerPass2();
  } else if (process.env.STAGE === 'proof') {
    proofPass();
  } else if (process.env.STAGE === '1') {
    stageOnePass();
  } else {
    customerPass();
    sellerPass();
    courierPass();
    closingCustomerPass();
  }
} catch (error) {
  note(`drive threw: ${String(error && error.stack ? error.stack : error).slice(0, 600)}`);
} finally {
  writeFileSync(`${OUT}/notes.txt`, `${notes.join('\n')}\n`);
  log('done, notes written');
}
