# Flash orders: where it stands

Written 12 December 2026, 00:08, when work stopped on the orders app to move to
the rides app. Read this file first; it is meant to take two minutes.

Repo: `hasstysupport-cpu/flash-orders` (public). Last commit at the time of
writing: `b7dd4cf`. Backend: Supabase project `bbufyzatmeuhjmkoqrmc`. Panel:
`admin/` (Next.js). App: Expo Router, Arabic RTL, `src/app/`.

## Proven on a device (emulator, screens in `/downloads/fo-emu11`)

These were photographed on an emulator run of commit `008fa2d`:

- Customer signs in, orders from a shop, and the order screen shows the stepper.
- Complaint form submits and confirms on screen.
- Customer confirms receipt; the screen shows «الطلب وصل. بالهنا والشفا» with
  every step complete.
- Review submits and the screen returns with «حدّث التقييم».
- Seller dashboard shows the plan line at 10% commission and the 150 ج monthly
  option, plus the cash notice.

Everything below was written after that run and has **not** been on a device.

## Proven against the live backend (real HTTP, not the UI)

- Password recovery: admin issues a one-time code, the customer consumes it, the
  new password logs in, the old one stops working, and a spent code cannot be
  reused. Four issue rows and two use rows are in `admin_audit`.
- Chat round trip with row-level security: seller writes, customer reads,
  customer replies, seller reads both, and a courier not on the order reads
  zero rows. Fixed on the way: the seller screen wrote `sender_role = 'provider'`
  and the table's check constraint only allows customer, seller, courier.
- Complaints RLS, `app_settings` read by the rules, commission stamping,
  courier dispatch join, ETA functions, shop-window rejection.

## Built, not yet proven anywhere on a device

- Sign-up with name, phone, email and password; the login links that did nothing
  are now pressables; email is stored on `profiles.email`.
- Panel recovery code (users page) and the customer's phone → code → new
  password screen.
- Address header button and the «عناوين التوصيل» screen (typed address or device
  location, nearest area chosen from the areas we hold).
- One-line offers strip first under the header, then search, categories, shops.
- Favourites tab (shops and items) and the heart on menu items.
- Customer tab bar (الرئيسية، طلباتي، المفضلة، العروض) plus a side drawer.
- Courier tab shell (board, طلباتي, حسابي with earnings, الإعدادات) and the
  courier offer screen with a real OSRM route and an honest «مسافة مباشرة»
  fallback.
- Receipt screen after rating: share, print, save as image, and a «الفاتورة»
  button on the order.
- Map destination pin redrawn as inline SVG; vertical stepper connector rebuilt;
  tab bar and report button clear the gesture bar.

## Half-built

- The receipt is rendered on the phone. `receipts.pdf_path` is never written;
  there is no server-side PDF.
- Chat threads hang off orders, so a customer with no order cannot start one.
- The panel's shop-location form exists but has not been exercised in the UI.

## Never started

Seller reports, the audit-log page, the promo-code UI, the courier navigation
hand-off, the 51 QA cases in `qa/results.csv`, any iOS build, and the Play upload
keystore.

## Open decisions

1. Email recovery needs custom SMTP. Supabase's built-in mailer sends only to the
   project's own team addresses and is capped at 2 emails/hour, so the reset
   screen is honest that codes come from support.
2. Play Store needs an upload keystore; today the release build signs with the
   debug keystore (`signingConfigs.debug` in the generated gradle file).
3. Chat cut list, if time is short: the customer's entry from the shop page, then
   the 10-second refresh.

## If work resumes, do this first

Run the stage-1 device walk on a build of `b7dd4cf`: the android workflow, then
the emulator job, which runs `STAGE=1 node scripts/drive.mjs` at 720x1600 with
gesture navigation. It registers a new account with an email, signs in, opens
recovery, orders, runs the shop and courier legs, confirms, rates, and lands on
the receipt, photographing each step. Nothing above should be called working
until those screens have been read.
