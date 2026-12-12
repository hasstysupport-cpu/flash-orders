// Server-side data reads for the panel. Everything goes through the service
// role client because the admin panel reads across all users, orders and rides;
// RLS still protects the mobile app, which never sees this key.

import { createAdminClient } from './supabase/server';

// A failed query must never look like an empty list: two screens tonight showed
// «مفيش ...» while the rows were there and the query had been refused. Reads go
// through here and throw, so the panel's error boundary can say the screen is
// broken instead of quiet.
async function read(query, fallback = []) {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data ?? fallback;
}

export async function counts() {
  const supabase = createAdminClient();

  const tables = [
    'profiles',
    'providers',
    'listings',
    'orders',
    'rides',
    'service_requests',
    'areas',
    'categories',
    'push_tokens',
  ];

  const entries = await Promise.all(
    tables.map(async (table) => {
      const { count } = await supabase.from(table).select('*', { count: 'exact', head: true });
      return [table, count || 0];
    }),
  );

  const { count: pendingProviders } = await supabase
    .from('providers')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'pending');

  const { count: openOrders } = await supabase
    .from('orders')
    .select('*', { count: 'exact', head: true })
    .in('status', ['placed', 'accepted', 'preparing', 'on_the_way']);

  return { ...Object.fromEntries(entries), pendingProviders: pendingProviders || 0, openOrders: openOrders || 0 };
}

export async function lastSevenDays() {
  const supabase = createAdminClient();
  const since = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
  since.setHours(0, 0, 0, 0);

  const { data } = await supabase
    .from('orders')
    .select('created_at, total')
    .gte('created_at', since.toISOString())
    .limit(2000);

  const buckets = new Map();
  for (let index = 0; index < 7; index += 1) {
    const day = new Date(since.getTime() + index * 24 * 60 * 60 * 1000);
    buckets.set(day.toISOString().slice(0, 10), { day: day.toISOString().slice(0, 10), orders: 0, total: 0 });
  }

  for (const row of data || []) {
    const key = String(row.created_at).slice(0, 10);
    const bucket = buckets.get(key);
    if (!bucket) continue;
    bucket.orders += 1;
    bucket.total += Number(row.total || 0);
  }

  return [...buckets.values()];
}

export async function listProviders({ type, status } = {}) {
  const supabase = createAdminClient();
  let query = supabase
    .from('providers')
    .select('id, name, type, status, rating, rating_count, is_open, is_bot, phone, created_at, areas(name), categories(name)')
    .order('created_at', { ascending: false })
    .limit(200);

  if (type) query = query.eq('type', type);
  if (status) query = query.eq('status', status);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

export async function getProviderDetail(id) {
  const supabase = createAdminClient();

  const { data: provider } = await supabase
    .from('providers')
    .select('id, name, type, status, bio, phone, rating, rating_count, is_open, is_bot, delivery_fee, min_order, base_price, lat, lng, location_source, created_at, areas(name), categories(name)')
    .eq('id', id)
    .maybeSingle();

  if (!provider) return null;

  const { data: listings } = await supabase
    .from('listings')
    .select('id, title, price, available, kind')
    .eq('provider_id', id)
    .order('sort');

  const { data: orders } = await supabase
    .from('orders')
    .select('id, status, total, created_at')
    .eq('provider_id', id)
    .order('created_at', { ascending: false })
    .limit(10);

  return { provider, listings: listings || [], orders: orders || [] };
}

export async function listUsers() {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, phone, role, is_bot, created_at')
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) throw new Error(error.message);
  return data || [];
}

export async function listOrders() {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('orders')
    .select('id, status, total, payment, address_note, created_at, providers!orders_provider_id_fkey(name), areas(name), couriers:providers!orders_courier_id_fkey(name)')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) throw new Error(error.message);
  return data || [];
}

export async function listRides() {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('rides')
    .select('id, status, vehicle, pickup_text, drop_text, offered_price, final_price, created_at, providers(name)')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) throw new Error(error.message);
  return data || [];
}

export async function listRequests() {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('service_requests')
    .select('id, kind, status, description, preferred_time, created_at, providers(name), areas(name)')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) throw new Error(error.message);
  return data || [];
}

export async function listAreas() {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('areas')
    .select('id, name, parent, zone, lat, lng, active')
    .order('zone')
    .order('name');

  if (error) throw new Error(error.message);
  return data || [];
}

export async function listCategories() {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('categories')
    .select('id, kind, name, icon, sort')
    .order('kind')
    .order('sort');

  if (error) throw new Error(error.message);
  return data || [];
}

export async function botStatus() {
  const supabase = createAdminClient();
  return read(supabase.from('bot_status').select('id, heartbeat, info').eq('id', 1).maybeSingle(), null);
}

export async function tokenCounts() {
  const supabase = createAdminClient();
  const { count: total } = await supabase.from('push_tokens').select('*', { count: 'exact', head: true });
  return { total: total || 0 };
}

export async function listPromos() {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('promos')
    .select('id, title, subtitle, kicker, image_url, icon, bg_color, target_type, target_id, target_path, active, sort, starts_at, ends_at, created_at')
    .order('sort');

  if (error) throw new Error(error.message);
  return data || [];
}

// Everything a banner is allowed to point at, so the panel can offer real
// choices instead of asking someone to type a UUID.
export async function listPromoTargets() {
  const supabase = createAdminClient();
  const [providers, categories] = await Promise.all([
    supabase.from('providers').select('id, name, type').eq('status', 'approved').order('name').limit(500),
    supabase.from('categories').select('id, name, kind').order('kind').order('name'),
  ]);

  return { providers: providers.data || [], categories: categories.data || [] };
}

// --- orders app: couriers and plans ---------------------------------------

export async function listCouriers() {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('providers')
    .select('id, name, status, phone, vehicle_type, created_at, areas(name), driver_locations(lat, lng, is_online, updated_at)')
    .eq('type', 'driver')
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) throw new Error(error.message);
  return data || [];
}

export async function listPlans() {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('plans')
    .select('id, code, name, price, period, commission_pct, active')
    .order('price');

  if (error) throw new Error(error.message);

  const rows = data || [];
  const withCounts = await Promise.all(
    rows.map(async (plan) => {
      const { count } = await supabase
        .from('providers')
        .select('*', { count: 'exact', head: true })
        .eq('plan_id', plan.id);
      return { ...plan, sellers: count || 0 };
    }),
  );

  const { count: unassigned } = await supabase
    .from('providers')
    .select('*', { count: 'exact', head: true })
    .is('plan_id', null)
    .neq('type', 'driver');

  return { plans: withCounts, unassigned: unassigned || 0 };
}

// What the platform actually earns, from the two models he chose: a percentage
// of every delivered order for a commission seller, and a flat monthly price for
// a subscriber. Cash of the order itself never passes through the platform.
export async function platformEarnings() {
  const supabase = createAdminClient();
  const since = new Date();
  since.setDate(1);
  since.setHours(0, 0, 0, 0);

  const { data: delivered } = await supabase
    .from('orders')
    .select('id, total, provider_id, created_at, providers(name, plan_id, plans(code, price, commission_pct))')
    .eq('status', 'delivered')
    .gte('created_at', since.toISOString())
    .limit(1000);

  const rows = delivered || [];
  const commission = rows.reduce((sum, order) => {
    const plan = order.providers?.plans;
    if (!plan || plan.code !== 'commission') return sum;
    return sum + (Number(order.total || 0) * Number(plan.commission_pct || 0)) / 100;
  }, 0);

  const { data: subscribers } = await supabase
    .from('providers')
    .select('id, plans(code, price)')
    .eq('status', 'approved')
    .limit(1000);

  const monthly = (subscribers || []).reduce((sum, row) => {
    if (row.plans?.code !== 'monthly') return sum;
    return sum + Number(row.plans.price || 0);
  }, 0);

  return { commission, monthly, deliveredThisMonth: rows.length };
}

export async function courierBoard() {
  const supabase = createAdminClient();
  const since = new Date();
  since.setHours(0, 0, 0, 0);

  const { count: online } = await supabase
    .from('driver_locations')
    .select('*', { count: 'exact', head: true })
    .eq('is_online', true);

  const { data: today } = await supabase
    .from('orders')
    .select('id, delivery_fee, total, courier_id, status')
    .gte('created_at', since.toISOString())
    .limit(500);

  const rows = today || [];
  return {
    online: online || 0,
    taken: rows.filter((row) => row.courier_id).length,
    delivered: rows.filter((row) => row.status === 'delivered').length,
    open: rows.filter((row) => !row.courier_id && ['placed', 'accepted', 'preparing'].includes(row.status)).length,
  };
}

// Everything the map page draws, in one round trip: the couriers and where they
// last reported, the stores with the point of their area (providers have no
// coordinates of their own in this schema), the areas, and the orders in flight.
export async function mapData() {
  const supabase = createAdminClient();

  const [couriers, locations, providers, areas, orders, landmarks] = await Promise.all([
    supabase.from('providers').select('id, name, status, phone, type').eq('type', 'driver').limit(300),
    supabase.from('driver_locations').select('driver_id, lat, lng, is_online, updated_at').limit(500),
    supabase.from('providers').select('id, name, type, status, lat, lng, confidence, verified, coord_precision, address_text, imported_at, areas(name, lat, lng)').neq('type', 'driver').limit(600),
    supabase.from('areas').select('id, name, zone, lat, lng, verified, confidence, kind, geometry, geometry_source, source_url, source_name').limit(200),
    supabase
      .from('orders')
      .select('id, status, total, created_at, courier_id, providers!orders_provider_id_fkey(name), areas(name)')
      .in('status', ['placed', 'accepted', 'preparing', 'on_the_way'])
      .limit(100),
    supabase.from('landmarks').select('id, name, kind, area_text, lat, lng, confidence, verified').limit(400),
  ]);

  const byDriver = new Map((locations.data || []).map((row) => [row.driver_id, row]));
  const activeByCourier = new Map();
  for (const order of orders.data || []) {
    if (order.courier_id) activeByCourier.set(order.courier_id, order);
  }

  const courierRows = (couriers.data || []).map((row) => {
    const location = byDriver.get(row.id) || null;
    const active = activeByCourier.get(row.id) || null;
    return {
      id: row.id,
      name: row.name,
      phone: row.phone,
      status: row.status,
      lat: location?.lat ?? null,
      lng: location?.lng ?? null,
      online: Boolean(location?.is_online),
      updatedAt: location?.updated_at ?? null,
      trip: active ? { id: active.id, status: active.status, shop: active.providers?.name || '' } : null,
    };
  });

  return {
    centre: { lat: 31.2049412, lng: 30.5487811 },
    couriers: courierRows,
    stores: (providers.data || []).map((row) => ({
      id: row.id,
      name: row.name,
      type: row.type,
      status: row.status,
      // A place's own point when the data has one; otherwise the centre of its
      // area, and the row says which of the two it is.
      lat: row.lat ?? row.areas?.lat ?? null,
      lng: row.lng ?? row.areas?.lng ?? null,
      point: row.lat && row.lng ? 'own' : row.areas ? 'area_centre' : 'none',
      confidence: row.confidence ?? null,
      verified: Boolean(row.verified),
      imported: Boolean(row.imported_at),
      address: row.address_text ?? null,
      area: row.areas?.name ?? null,
    })),
    areas: areas.data || [],
    landmarks: (landmarks.data || []).filter((row) => row.lat && row.lng),
    orders: (orders.data || []).map((row) => ({
      id: row.id,
      status: row.status,
      total: row.total,
      shop: row.providers?.name || '',
      area: row.areas?.name || '',
      courierId: row.courier_id,
      createdAt: row.created_at,
    })),
  };
}

// --- complaints ------------------------------------------------------------
// Every complaint any role filed, newest first, with who filed it. No reply is
// expected on the phone side, so the status is the whole answer.

export async function listComplaints(status) {
  const supabase = createAdminClient();
  let query = supabase
    .from('complaints')
    .select('id, user_id, role, screen, category, body, photo_url, status, admin_note, admin_reply, replied_at, close_reason, assigned_to, created_at, updated_at, profiles!complaints_user_id_fkey(full_name, phone, role)')
    .order('created_at', { ascending: false })
    .limit(200);
  if (status) query = query.eq('status', status);
  return read(query);
}

// --- support inbox ---------------------------------------------------------
// The ticket thread the phone side opens. The panel answers here; a complaint
// never shows up in this list, they are two different queues on purpose.

export async function listSupportTickets() {
  const supabase = createAdminClient();
  return read(
    supabase
      .from('support_tickets')
      .select('id, user_id, order_id, subject, status, created_at, updated_at, profiles!support_tickets_user_id_fkey(full_name, phone, role)')
      .order('updated_at', { ascending: false })
      .limit(100),
  );
}

export async function listSupportMessages(ticketIds) {
  if (!ticketIds?.length) return [];
  const supabase = createAdminClient();
  return read(
    supabase
      .from('support_messages')
      .select('id, ticket_id, sender_role, body, photo_url, created_at')
      .in('ticket_id', ticketIds)
      .order('created_at'),
  );
}

// --- settings --------------------------------------------------------------
// The numbers the whole product reads: commission, the courier offer window,
// the shop response window and how long order data is kept. The panel edits
// them, the database functions read them, so a change needs no rebuild.

export async function listSettings() {
  const supabase = createAdminClient();
  return read(supabase.from('app_settings').select('key, value, label, unit, updated_at').order('key'));
}

// Who can own a complaint. The panel shows these names in the assign list.
export async function listAdmins() {
  const supabase = createAdminClient();
  return read(
    supabase.from('profiles').select('id, full_name, phone').eq('role', 'admin').order('full_name'),
  );
}

// One order, with the pieces the admin needs to answer «طلب رقم كذا فين؟»:
// items, the full address, who has it, and every status change with its time.
export async function getOrderDetail(id) {
  const supabase = createAdminClient();
  const order = await read(
    supabase
      .from('orders')
      .select(
        'id, status, subtotal, delivery_fee, total, discount, promo_code, payment, address_note, created_at, updated_at, cancelled_at, cancel_reason, rejected_at, reject_reason, confirmed_at, disputed_at, dispute_reason, courier_taken_at, picked_up_at, delivered_at, collected_total, commission_percent, commission_amount, customer:profiles!orders_customer_id_fkey(full_name, phone), providers!orders_provider_id_fkey(name, phone), couriers:providers!orders_courier_id_fkey(name, phone), areas(name), order_items(title, price, qty)',
      )
      .eq('id', id)
      .maybeSingle(),
    null,
  );
  if (!order) return null;

  const events = await read(
    supabase
      .from('order_events')
      .select('id, status, note, actor, created_at')
      .eq('order_id', id)
      .order('created_at'),
  );

  return { order, events };
}

// Filtering the orders list: status, a shop name, and an order number.
export async function listOrdersFiltered({ status, shop, number } = {}) {
  const supabase = createAdminClient();
  let query = supabase
    .from('orders')
    .select('id, status, total, payment, address_note, created_at, providers!orders_provider_id_fkey(name), areas(name), couriers:providers!orders_courier_id_fkey(name)')
    .order('created_at', { ascending: false })
    .limit(200);

  if (status) query = query.eq('status', status);
  if (number) query = query.eq('id', number);
  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const rows = data || [];
  if (!shop) return rows;
  return rows.filter((row) => (row.providers?.name || '').includes(shop));
}

// --- audit log -------------------------------------------------------------
// One row per thing an admin did, newest first. The table was created by hand in
// the live project before this page existed, so the read asks for `*` and the
// page only renders the columns it can rely on (time, who, action, note). An
// extra column nobody has written yet cannot break the screen.

export async function listAuditLog({ action = '', search = '', limit = 200 } = {}) {
  const supabase = createAdminClient();

  let query = supabase.from('admin_audit').select('*').order('created_at', { ascending: false }).limit(limit);
  if (action) query = query.eq('action', action);

  const rows = await read(query);

  // The actor is a profiles row, fetched separately rather than through an
  // embedded join: the foreign key's name in the live table is not something
  // this repo ever wrote down.
  const ids = [...new Set(rows.map((row) => row.actor_id).filter(Boolean))];
  const actors = ids.length
    ? await read(supabase.from('profiles').select('id, full_name, phone').in('id', ids))
    : [];
  const byId = new Map(actors.map((row) => [row.id, row]));

  // The search runs over the page already fetched, not the whole table: this is
  // a list of recent actions, and the page says so under the filter.
  const needle = search.trim().toLowerCase();
  const visible = needle
    ? rows.filter((row) =>
        [row.action, row.note, byId.get(row.actor_id)?.full_name, byId.get(row.actor_id)?.phone]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(needle)),
      )
    : rows;

  return { rows: visible, actors: byId, total: rows.length };
}

// The actions that actually appear in the log, so the filter offers what exists
// instead of a list this file guessed.
export async function listAuditActions() {
  const supabase = createAdminClient();
  const rows = await read(
    supabase.from('admin_audit').select('action').order('created_at', { ascending: false }).limit(500),
  );
  return [...new Set(rows.map((row) => row.action).filter(Boolean))].sort();
}

// --- promo codes -----------------------------------------------------------
// The codes the panel issues. The app reads the same table with the anon key and
// row level security (live codes only); here the service role sees everything,
// including the dead ones, because that is what an admin manages.

export async function listPromoCodes() {
  const supabase = createAdminClient();
  return read(
    supabase
      .from('promo_codes')
      .select(
        'id, code, kind, value, min_order, max_uses, uses, provider_id, starts_at, ends_at, active, note, created_at, providers(name)',
      )
      .order('created_at', { ascending: false })
      .limit(200),
  );
}

// A code belongs to one shop or to the whole platform. The list is every shop
// that can take orders, so nobody issues a code for a driver row.
export async function listPromoCodeShops() {
  const supabase = createAdminClient();
  return read(
    supabase
      .from('providers')
      .select('id, name, type, status')
      .neq('type', 'driver')
      .order('name')
      .limit(500),
  );
}
