// Every database read and write the app does. Screens stay presentational and
// this file stays the only place that knows table names.
//
// Each helper throws an Error with a readable message on failure so screens can
// put it straight into their error state.

import { supabase } from './supabase';
import { DELIVERY_FEES } from './constants';

async function run(query) {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

// --- lookups ---------------------------------------------------------------

export function getAreas() {
  return run(supabase.from('areas').select('id, name, zone, lat, lng').eq('active', true).order('zone').order('name'));
}

export function getCategories(kind) {
  return run(supabase.from('categories').select('id, kind, name, icon, sort').eq('kind', kind).order('sort'));
}

export function getProviders({ type, areaId, categoryId, search } = {}) {
  let query = supabase
    .from('providers')
    .select('id, name, type, bio, cover_url, rating, rating_count, area_id, delivery_fee, min_order, base_price, vehicle_type, subjects, stages, is_open, category_id')
    .eq('status', 'approved')
    .order('rating', { ascending: false })
    .limit(60);

  if (type) query = query.eq('type', type);
  if (areaId) query = query.eq('area_id', areaId);
  if (categoryId) query = query.eq('category_id', categoryId);
  if (search) query = query.ilike('name', `%${search}%`);

  return run(query);
}

export async function getProvider(id) {
  const provider = await run(
    supabase
      .from('providers')
      .select('id, owner_id, name, type, bio, cover_url, rating, rating_count, area_id, phone, delivery_fee, min_order, base_price, vehicle_type, subjects, stages, is_open, status, category_id, areas(name)')
      .eq('id', id)
      .maybeSingle(),
  );

  if (!provider) throw new Error('المقدم مش موجود');

  const [listings, reviews] = await Promise.all([
    run(
      supabase
        .from('listings')
        .select('id, title, description, price, image_url, available, kind')
        .eq('provider_id', id)
        .order('sort'),
    ),
    run(
      supabase
        .from('reviews')
        .select('id, rating, comment, created_at')
        .eq('provider_id', id)
        .order('created_at', { ascending: false })
        .limit(6),
    ),
  ]);

  return { provider, listings, reviews };
}

export function getListing(id) {
  return run(
    supabase
      .from('listings')
      .select('id, provider_id, title, description, price, image_url, available, kind, providers(id, name, type, delivery_fee, min_order, is_open)')
      .eq('id', id)
      .maybeSingle(),
  );
}

export function getNearbyDrivers() {
  return run(
    supabase
      .from('driver_locations')
      .select('driver_id, lat, lng, heading, is_online, providers!inner(name, vehicle_type, status)')
      .eq('is_online', true)
      .limit(40),
  );
}

// --- orders ----------------------------------------------------------------

export async function createOrder({ customerId, providerId, items, areaId, addressNote, deliveryFee, discount = 0, promoCode = null }) {
  const subtotal = items.reduce((sum, item) => sum + Number(item.price) * item.qty, 0);
  const fee = Number(deliveryFee ?? 0);
  const off = Math.min(Number(discount ?? 0), subtotal);

  const order = await run(
    supabase
      .from('orders')
      .insert({
        customer_id: customerId,
        provider_id: providerId,
        status: 'placed',
        subtotal,
        delivery_fee: fee,
        total: Math.max(0, subtotal + fee - off),
        discount: off,
        promo_code: promoCode,
        area_id: areaId,
        address_note: addressNote,
        payment: 'cash',
      })
      .select()
      .single(),
  );

  await run(
    supabase.from('order_items').insert(
      items.map((item) => ({
        order_id: order.id,
        listing_id: item.listingId,
        title: item.title,
        price: item.price,
        qty: item.qty,
      })),
    ),
  );

  return order;
}

export function getOrder(id) {
  return run(
    supabase
      .from('orders')
      .select('id, status, subtotal, delivery_fee, total, address_note, created_at, provider_id, area_id, providers!orders_provider_id_fkey(name, phone), order_items(title, price, qty), areas(name)')
      .eq('id', id)
      .maybeSingle(),
  );
}

export function getMyOrders(customerId) {
  return run(
    supabase
      .from('orders')
      .select('id, status, total, created_at, providers!orders_provider_id_fkey(name), order_items(title, qty)')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false })
      .limit(30),
  );
}

export function deliveryFeeForZone(zone) {
  return DELIVERY_FEES[zone] ?? DELIVERY_FEES[2];
}

// --- rides -----------------------------------------------------------------

// The rider may suggest a price of his own when he sends the request. It is his
// number, not the platform's: nothing here computes or defaults a fare.
export async function createRide({ customerId, vehicle, pickup, drop, suggestedPrice }) {
  return run(
    supabase
      .from('rides')
      .insert({
        customer_id: customerId,
        vehicle,
        pickup_lat: pickup.lat,
        pickup_lng: pickup.lng,
        pickup_text: pickup.text || null,
        drop_lat: drop.lat,
        drop_lng: drop.lng,
        drop_text: drop.text || null,
        offered_price: Number(suggestedPrice) > 0 ? Number(suggestedPrice) : 0,
        status: 'requested',
      })
      .select()
      .single(),
  );
}

export function getRide(id) {
  return run(
    supabase
      .from('rides')
      .select('id, status, vehicle, pickup_lat, pickup_lng, pickup_text, drop_lat, drop_lng, drop_text, offered_price, final_price, driver_id, created_at, driver_pinged_at, customer_pinged_at, providers(name, vehicle_type)')
      .eq('id', id)
      .maybeSingle(),
  );
}

export function getRideOffers(rideId) {
  return run(
    supabase
      .from('ride_offers')
      .select('id, price, eta_min, driver_id, created_at, providers(name, rating, vehicle_type)')
      .eq('ride_id', rideId)
      .order('price'),
  );
}

export function getMyRides(customerId) {
  return run(
    supabase
      .from('rides')
      .select('id, status, final_price, offered_price, created_at, pickup_text, drop_text')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false })
      .limit(30),
  );
}

export function acceptRideOffer(rideId, offer) {
  return run(
    supabase
      .from('rides')
      .update({ status: 'accepted', driver_id: offer.driver_id, final_price: offer.price })
      .eq('id', rideId)
      .eq('status', 'requested')
      .select()
      .maybeSingle(),
  );
}

// The two sides of a ride never see each other's number. This is the ping that
// replaces the call: a timestamp on the ride the other screen polls.
export function pingRide(rideId, side) {
  const field = side === 'driver' ? 'driver_pinged_at' : 'customer_pinged_at';
  return run(
    supabase
      .from('rides')
      .update({ [field]: new Date().toISOString() })
      .eq('id', rideId)
      .select()
      .maybeSingle(),
  );
}

export function cancelRide(id) {
  return run(supabase.from('rides').update({ status: 'cancelled' }).eq('id', id).select().maybeSingle());
}

export function getDriverLocation(driverId) {
  return run(
    supabase
      .from('driver_locations')
      .select('lat, lng, heading, updated_at')
      .eq('driver_id', driverId)
      .maybeSingle(),
  );
}

// --- service requests ------------------------------------------------------

export function createServiceRequest({ customerId, providerId, kind, description, preferredTime, areaId }) {
  return run(
    supabase
      .from('service_requests')
      .insert({
        customer_id: customerId,
        provider_id: providerId,
        kind,
        description,
        preferred_time: preferredTime,
        area_id: areaId,
        status: 'sent',
      })
      .select()
      .single(),
  );
}

export function getMyRequests(customerId) {
  return run(
    supabase
      .from('service_requests')
      .select('id, kind, description, preferred_time, status, created_at, providers(name, type)')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false })
      .limit(30),
  );
}

// --- reviews ---------------------------------------------------------------

export function addReview({ customerId, providerId, rating, comment }) {
  return run(
    supabase
      .from('reviews')
      .upsert(
        { customer_id: customerId, provider_id: providerId, rating, comment },
        { onConflict: 'customer_id,provider_id' },
      )
      .select()
      .maybeSingle(),
  );
}

// --- provider mode ---------------------------------------------------------

export function getMyProvider(ownerId) {
  return run(
    supabase
      .from('providers')
      .select('id, name, type, status, rating, rating_count, is_open, bio, phone, area_id, category_id, cover_url, delivery_fee, min_order, base_price')
      .eq('owner_id', ownerId)
      .order('created_at')
      .limit(1)
      .maybeSingle(),
  );
}

export function createProviderApplication({ ownerId, type, name, bio, phone, areaId, categoryId, vehicleType, lat, lng }) {
  return run(
    supabase
      .from('providers')
      .insert({
        owner_id: ownerId,
        type,
        name,
        bio,
        phone,
        area_id: areaId,
        category_id: categoryId,
        vehicle_type: vehicleType ?? null,
        lat: lat ?? null,
        lng: lng ?? null,
        // where the location came from matters to the panel: a seller's own
        // device fix is not the same as an admin typing coordinates in
        location_source: lat != null && lng != null ? 'seller_device' : null,
        status: 'pending',
      })
      .select()
      .single(),
  );
}

// --- courier application ----------------------------------------------------
// The same application the rides app takes from a driver: his details, his
// vehicle and plate, and three pictures that go into the private identity
// bucket. The row is written as pending and the panel moves it; the app never
// sets its own status.

async function uploadIdentityPhoto(userId, uri, kind) {
  const response = await fetch(uri);
  const buffer = await response.arrayBuffer();
  const extension = (uri.split('.').pop() || 'jpg').split('?')[0].toLowerCase().slice(0, 4);
  const path = `${userId}/driver/${kind}-${Date.now()}.${extension}`;
  const { error } = await supabase.storage.from('identity').upload(path, buffer, {
    contentType: extension === 'png' ? 'image/png' : 'image/jpeg',
    upsert: false,
  });
  if (error) throw new Error(error.message);
  return path;
}

export async function submitCourierApplication({
  userId,
  fullName,
  phone,
  vehicle,
  plate,
  areaId,
  idCardUri,
  selfieUri,
  vehicleUri,
}) {
  const now = new Date().toISOString();
  const [idCardPath, selfiePath, vehiclePath] = await Promise.all([
    uploadIdentityPhoto(userId, idCardUri, 'id-card'),
    uploadIdentityPhoto(userId, selfieUri, 'selfie'),
    uploadIdentityPhoto(userId, vehicleUri, 'vehicle'),
  ]);

  const existing = await run(
    supabase
      .from('providers')
      .select('id')
      .eq('owner_id', userId)
      .eq('type', 'driver')
      .maybeSingle(),
  );

  const row = {
    owner_id: userId,
    type: 'driver',
    name: fullName,
    full_name: fullName,
    phone: phone || null,
    vehicle_type: vehicle,
    plate: plate || null,
    area_id: areaId ?? null,
    status: 'pending',
    submitted_at: now,
    terms_accepted_at: now,
    is_open: false,
  };

  let providerId = existing?.id;
  if (providerId) {
    const { error } = await supabase.from('providers').update(row).eq('id', providerId);
    if (error) throw new Error(error.message);
  } else {
    const data = await run(supabase.from('providers').insert(row).select('id').single());
    providerId = data.id;
  }

  const { error: docsError } = await supabase.from('driver_documents').upsert(
    [
      { provider_id: providerId, kind: 'id_card', path: idCardPath, status: 'pending', reject_reason: null, uploaded_at: now },
      { provider_id: providerId, kind: 'selfie', path: selfiePath, status: 'pending', reject_reason: null, uploaded_at: now },
      { provider_id: providerId, kind: 'vehicle', path: vehiclePath, status: 'pending', reject_reason: null, uploaded_at: now },
    ],
    { onConflict: 'provider_id,kind' },
  );
  if (docsError) throw new Error(docsError.message);

  return providerId;
}

export function getMyCourierDocuments(providerId) {
  return run(
    supabase
      .from('driver_documents')
      .select('id, kind, path, status, reject_reason, uploaded_at, reviewed_at')
      .eq('provider_id', providerId),
  );
}

// One picture replaced on its own; the account goes back into the queue and the
// admin's old note is cleared.
export async function reuploadCourierDocument({ userId, providerId, kind, uri }) {
  const now = new Date().toISOString();
  const path = await uploadIdentityPhoto(userId, uri, kind.replace('_', '-'));
  const { error } = await supabase
    .from('driver_documents')
    .update({ path, status: 'pending', reject_reason: null, uploaded_at: now, reviewed_at: null })
    .eq('provider_id', providerId)
    .eq('kind', kind);
  if (error) throw new Error(error.message);
  const { error: providerError } = await supabase
    .from('providers')
    .update({ status: 'pending', reject_reason: null, submitted_at: now })
    .eq('id', providerId);
  if (providerError) throw new Error(providerError.message);
  return true;
}

export function updateMyProvider(id, patch) {
  return run(supabase.from('providers').update(patch).eq('id', id).select().maybeSingle());
}

// Everything the shop has ever been asked for, live and finished, with the
// customer on it so the seller can see who he is serving.
export function getSellerOrders(providerId) {
  return run(
    supabase
      .from('orders')
      .select(
        'id, status, total, delivery_fee, collected_total, address_note, created_at, customer_id,' +
          ' profiles!orders_customer_id_fkey(full_name, phone),' +
          ' order_items(title, qty, price)',
      )
      .eq('provider_id', providerId)
      .order('created_at', { ascending: false })
      .limit(200),
  );
}

// The customers behind those orders. Built from the orders themselves rather
// than a cached list, so it can never disagree with what was actually ordered.
export async function getSellerCustomers(providerId) {
  const orders = await run(
    supabase
      .from('orders')
      .select('id, customer_id, total, created_at, status, profiles!orders_customer_id_fkey(full_name, phone)')
      .eq('provider_id', providerId)
      .order('created_at', { ascending: false })
      .limit(500),
  );

  const byCustomer = new Map();
  for (const order of orders || []) {
    if (!order.customer_id) continue;
    const entry = byCustomer.get(order.customer_id) || {
      customerId: order.customer_id,
      name: order.profiles?.full_name || 'عميل',
      phone: order.profiles?.phone || '',
      orders: 0,
      spent: 0,
      lastOrder: order.created_at,
    };
    entry.orders += 1;
    entry.spent += Number(order.total || 0);
    if (order.created_at > entry.lastOrder) entry.lastOrder = order.created_at;
    byCustomer.set(order.customer_id, entry);
  }

  return [...byCustomer.values()].sort((a, b) => (a.lastOrder < b.lastOrder ? 1 : -1));
}

export function getSellerCustomerOrders(providerId, customerId) {
  return run(
    supabase
      .from('orders')
      .select('id, status, total, created_at, order_items(title, qty, price)')
      .eq('provider_id', providerId)
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false })
      .limit(50),
  );
}

// The thread between one shop and one customer. Messages live on orders, so the
// thread is every message on any order that customer placed with this shop.
// The customer's own list of threads: one per shop he has ordered from, with
// the last message so the list is useful without opening each one.
export async function getMyConversations(userId) {
  const orders = await run(
    supabase
      .from('orders')
      .select('id, provider_id, created_at, providers!orders_provider_id_fkey(name)')
      .eq('customer_id', userId)
      .order('created_at', { ascending: false })
      .limit(200),
  );

  const byShop = new Map();
  for (const order of orders || []) {
    if (!order.provider_id) continue;
    const entry = byShop.get(order.provider_id) || {
      providerId: order.provider_id,
      shopName: order.providers?.name || 'محل',
      orderId: order.id,
      orderIds: [],
      lastMessage: '',
      lastAt: null,
    };
    entry.orderIds.push(order.id);
    if (!entry.orderId) entry.orderId = order.id;
    byShop.set(order.provider_id, entry);
  }

  const threads = [...byShop.values()];
  if (!threads.length) return [];

  const allOrderIds = threads.flatMap((thread) => thread.orderIds);
  const messages = await run(
    supabase
      .from('order_messages')
      .select('order_id, body, created_at')
      .in('order_id', allOrderIds)
      .order('created_at', { ascending: false }),
  );

  const orderToShop = new Map();
  for (const thread of threads) {
    for (const id of thread.orderIds) orderToShop.set(id, thread.providerId);
  }
  for (const message of messages || []) {
    const shopId = orderToShop.get(message.order_id);
    const thread = byShop.get(shopId);
    if (!thread) continue;
    if (!thread.lastAt) {
      thread.lastMessage = message.body;
      thread.lastAt = message.created_at;
    }
  }

  return threads;
}

export async function getShopThread(providerId, customerId) {
  const orders = await run(
    supabase.from('orders').select('id').eq('provider_id', providerId).eq('customer_id', customerId).limit(100),
  );
  const ids = (orders || []).map((row) => row.id);
  if (!ids.length) return [];
  return run(
    supabase
      .from('order_messages')
      .select('id, order_id, sender_id, sender_role, body, created_at')
      .in('order_id', ids)
      .order('created_at'),
  );
}

export function getProviderOrders(providerId) {
  return run(
    supabase
      .from('orders')
      .select('id, status, total, address_note, created_at, order_items(title, qty, price), areas(name)')
      .eq('provider_id', providerId)
      .order('created_at', { ascending: false })
      .limit(40),
  );
}

export function setOrderStatus(id, status) {
  return run(supabase.from('orders').update({ status }).eq('id', id).select().maybeSingle());
}

export function getProviderRequests(providerId) {
  return run(
    supabase
      .from('service_requests')
      .select('id, kind, description, preferred_time, status, created_at, areas(name)')
      .eq('provider_id', providerId)
      .order('created_at', { ascending: false })
      .limit(40),
  );
}

export function setRequestStatus(id, status) {
  return run(supabase.from('service_requests').update({ status }).eq('id', id).select().maybeSingle());
}

export function getProviderListings(providerId) {
  return run(
    supabase
      .from('listings')
      .select('id, title, description, price, image_url, available, kind, sort')
      .eq('provider_id', providerId)
      .order('sort'),
  );
}

export function upsertListing(listing) {
  if (listing.id) {
    const { id, ...patch } = listing;
    return run(supabase.from('listings').update(patch).eq('id', id).select().maybeSingle());
  }
  return run(supabase.from('listings').insert(listing).select().maybeSingle());
}

export function deleteListing(id) {
  return run(supabase.from('listings').delete().eq('id', id).select().maybeSingle());
}

export function getEarnings(providerId) {
  return run(
    supabase
      .from('orders')
      .select('total, status, created_at')
      .eq('provider_id', providerId)
      .eq('status', 'delivered')
      .order('created_at', { ascending: false })
      .limit(100),
  );
}

// --- seller reports --------------------------------------------------------
//
// The shop's own numbers for a window, built from the orders themselves so a
// report can never disagree with the order list. Nothing is grouped in the
// database: one read of the window is enough for a shop's volume, and the
// screen stays a single round trip.
//
// What counts as sold: the order was delivered and the customer did not reject
// it. A cancelled or rejected order is counted, but as a loss, never as money.
// Commission is the amount stamped on the order when it was placed, so an old
// order never moves when the setting changes.
export async function getSellerReport(providerId, { from, to }) {
  const orders = await run(
    supabase
      .from('orders')
      .select(
        'id, status, subtotal, delivery_fee, total, discount, promo_code, commission_amount, collected_total, created_at, order_items(title, qty, price)',
      )
      .eq('provider_id', providerId)
      .gte('created_at', from)
      .lte('created_at', to)
      .order('created_at', { ascending: false })
      .limit(1000),
  );

  const rows = orders || [];
  const isSold = (row) => row.status === 'delivered' || row.status === 'confirmed';
  const isLost = (row) => row.status === 'cancelled' || row.status === 'rejected';

  const sold = rows.filter(isSold);
  const lost = rows.filter(isLost);
  const live = rows.filter((row) => !isSold(row) && !isLost(row));

  const gross = sold.reduce((sum, row) => sum + Number(row.total || 0), 0);
  const commission = sold.reduce((sum, row) => sum + Number(row.commission_amount || 0), 0);
  const discounts = sold.reduce((sum, row) => sum + Number(row.discount || 0), 0);
  const collected = sold.reduce((sum, row) => sum + Number(row.collected_total ?? row.total ?? 0), 0);

  // One bucket per day in the window, so a quiet day reads as a zero and not as
  // a missing day.
  const dayKey = (date) => {
    const pad = (value) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  };

  const days = [];
  const cursor = new Date(from);
  cursor.setHours(0, 0, 0, 0);
  const end = new Date(to);
  while (cursor <= end && days.length < 93) {
    days.push({ key: dayKey(cursor), label: String(cursor.getDate()), orders: 0, sales: 0 });
    cursor.setDate(cursor.getDate() + 1);
  }

  const byDay = new Map(days.map((day) => [day.key, day]));
  for (const row of rows) {
    if (isLost(row)) continue;
    const bucket = byDay.get(dayKey(new Date(row.created_at)));
    if (!bucket) continue;
    bucket.orders += 1;
    if (isSold(row)) bucket.sales += Number(row.total || 0);
  }

  // What actually sold, by name. Lines of an order the customer rejected are
  // left out on purpose: counting them would make a lost order look like demand.
  const items = new Map();
  for (const order of sold) {
    for (const line of order.order_items || []) {
      const title = line.title || 'صنف';
      const entry = items.get(title) || { title, qty: 0, revenue: 0 };
      entry.qty += Number(line.qty || 0);
      entry.revenue += Number(line.price || 0) * Number(line.qty || 0);
      items.set(title, entry);
    }
  }
  const topItems = [...items.values()].sort((a, b) => b.qty - a.qty).slice(0, 6);

  const promos = new Map();
  for (const order of sold) {
    if (!order.promo_code) continue;
    const entry = promos.get(order.promo_code) || { code: order.promo_code, orders: 0, discount: 0 };
    entry.orders += 1;
    entry.discount += Number(order.discount || 0);
    promos.set(order.promo_code, entry);
  }

  // A quarter is too long to draw one bar a day on a phone, so a long window is
  // folded into weeks; the screen says which it is showing.
  const series = [];
  const step = days.length > 62 ? 7 : 1;
  for (let index = 0; index < days.length; index += step) {
    const chunk = days.slice(index, index + step);
    series.push({
      key: chunk[0].key,
      label: chunk[0].label,
      orders: chunk.reduce((sum, day) => sum + day.orders, 0),
      sales: chunk.reduce((sum, day) => sum + day.sales, 0),
    });
  }

  return {
    from,
    to,
    granularity: step === 7 ? 'week' : 'day',
    counts: { all: rows.length, sold: sold.length, lost: lost.length, live: live.length },
    gross,
    commission,
    net: gross - commission,
    discounts,
    collected,
    average: sold.length ? gross / sold.length : 0,
    series,
    topItems,
    promos: [...promos.values()].sort((a, b) => b.orders - a.orders),
  };
}

// --- storage ---------------------------------------------------------------

export async function uploadImage(userId, uri, folder = 'listings') {
  const extension = (uri.split('.').pop() || 'jpg').split('?')[0].slice(0, 4);
  const path = `${userId}/${folder}/${Date.now()}.${extension}`;

  const response = await fetch(uri);
  const buffer = await response.arrayBuffer();

  const { error } = await supabase.storage
    .from('images')
    .upload(path, buffer, { contentType: 'image/jpeg', upsert: false });

  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from('images').getPublicUrl(path);
  return data.publicUrl;
}

// --- home banners and offers ----------------------------------------------

// Row level security already hides inactive banners and ones outside their
// date window, so the app just asks for the list in order.
export function getPromos() {
  return run(
    supabase
      .from('promos')
      .select('id, title, subtitle, kicker, image_url, icon, bg_color, target_type, target_id, target_path, sort')
      .order('sort'),
  );
}

// --- driver side -----------------------------------------------------------

export function getMyDriverProvider(userId) {
  return run(
    supabase
      .from('providers')
      .select('id, owner_id, name, type, status, vehicle_type, phone, is_bot')
      .eq('owner_id', userId)
      .eq('type', 'driver')
      .maybeSingle(),
  );
}

// Every ride still waiting for a driver. The rides policy lets any signed-in
// driver read these, which is how a request reaches the driver's screen.
// A request that is still waiting and still alive. Fifteen minutes is the whole
// life of a tuk-tuk request in a town this size; anything older is a dead row
// from a closed app, and showing it would be a fake job on the driver's screen.
const REQUEST_WINDOW_MIN = 15;

export function getOpenRides() {
  const since = new Date(Date.now() - REQUEST_WINDOW_MIN * 60 * 1000).toISOString();
  return run(
    supabase
      .from('rides')
      .select('id, customer_id, vehicle, pickup_lat, pickup_lng, pickup_text, drop_lat, drop_lng, drop_text, offered_price, created_at')
      .eq('status', 'requested')
      .gte('created_at', since)
      .order('created_at', { ascending: true })
      .limit(20),
  );
}

export function getDriverActiveRide(providerId) {
  return run(
    supabase
      .from('rides')
      .select('id, status, vehicle, pickup_lat, pickup_lng, pickup_text, drop_lat, drop_lng, drop_text, offered_price, final_price, customer_id, created_at')
      .eq('driver_id', providerId)
      .in('status', ['accepted', 'arriving', 'started'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  );
}

export function getDriverCompletedToday(providerId, sinceIso) {
  return run(
    supabase
      .from('rides')
      .select('id, final_price, offered_price, created_at')
      .eq('driver_id', providerId)
      .eq('status', 'completed')
      .gte('created_at', sinceIso)
      .limit(100),
  );
}

// The rider changes his own suggested price while the ride is still open, which
// is one half of the negotiation.
export function suggestRidePrice(rideId, price) {
  return run(
    supabase
      .from('rides')
      .update({ offered_price: Number(price) > 0 ? Number(price) : 0 })
      .eq('id', rideId)
      .eq('status', 'requested')
      .select()
      .maybeSingle(),
  );
}

// The other half: a driver names his own number, or replaces an earlier one.
export function sendRideOffer(rideId, driverId, price, etaMin = 5) {
  return run(
    supabase
      .from('ride_offers')
      .upsert(
        { ride_id: rideId, driver_id: driverId, price: Number(price), eta_min: etaMin },
        { onConflict: 'ride_id,driver_id' },
      )
      .select()
      .maybeSingle(),
  );
}

export function getMyOffers(driverId) {
  return run(supabase.from('ride_offers').select('ride_id, price').eq('driver_id', driverId));
}

// A driver taking the rider's own suggested number. The platform adds nothing
// to it and keeps none of it.
export function acceptRideAsDriver(rideId, providerId, price) {
  return run(
    supabase
      .from('rides')
      .update({ status: 'accepted', driver_id: providerId, final_price: price })
      .eq('id', rideId)
      .eq('status', 'requested')
      .select()
      .maybeSingle(),
  );
}

// --- deleting what we hold -------------------------------------------------
// Both run on the database, in one call, so a half deleted account cannot be
// left behind by a dropped connection.

export function deleteMyData() {
  return run(supabase.rpc('delete_my_data'));
}

export function deleteMyAccount() {
  return run(supabase.rpc('delete_my_account'));
}

export function setRideStatus(rideId, status) {
  return run(supabase.from('rides').update({ status }).eq('id', rideId).select().maybeSingle());
}

export function putDriverLocation(providerId, { lat, lng, heading, online }) {
  return run(
    supabase.from('driver_locations').upsert(
      {
        driver_id: providerId,
        lat,
        lng,
        heading: heading ?? null,
        is_online: online !== false,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'driver_id' },
    ),
  );
}

// The driver may see the customer's name and nothing else. The row itself stays
// closed by RLS, so the name comes back through a security-definer function that
// only answers for a ride assigned to the caller's own provider row.
// Demo convenience: a driver who signs up is approved straight away, so nobody
// has to sit in the admin panel during the demo. It only ever touches the
// caller's own driver row. Drop this call and the provider stays pending.
export function approveMyDriverProfile() {
  return run(supabase.rpc('approve_my_driver_profile'));
}

export function getRideCustomerName(rideId) {
  return run(supabase.rpc('ride_counterpart_name', { p_ride_id: rideId }));
}

// --- orders app: courier side ----------------------------------------------

// Every order nobody has picked up yet, newest first. This is the courier's
// board: the shop's name, the area, and the customer's own note.
export function getOpenOrdersForCourier() {
  return run(
    supabase
      .from('orders')
      .select('id, status, total, delivery_fee, address_note, created_at, providers!orders_provider_id_fkey(name, area_id), areas(name)')
      .is('courier_id', null)
      .in('status', ['placed', 'accepted', 'preparing'])
      .order('created_at', { ascending: true })
      .limit(30),
  );
}

// Everything a courier needs before he says yes: the shop with its location,
// the customer's area with its location, the note, and every line the customer
// ordered with its quantity.
export function getCourierOrderDetail(orderId) {
  return run(
    supabase
      .from('orders')
      .select(
        'id, status, subtotal, delivery_fee, total, collected_total, address_note, created_at, courier_id,' +
          ' providers!orders_provider_id_fkey(id, name, phone, lat, lng, area_id, areas(name)),' +
          ' areas(name, lat, lng),' +
          ' order_items(id, title, price, qty)',
      )
      .eq('id', orderId)
      .maybeSingle(),
  );
}

export function acceptOrderAsCourier(orderId, courierProviderId) {
  return run(
    supabase
      .from('orders')
      .update({ courier_id: courierProviderId })
      .eq('id', orderId)
      .is('courier_id', null)
      .select()
      .maybeSingle(),
  );
}

export function getCourierActiveOrder(courierId) {
  return run(
    supabase
      .from('orders')
      .select('id, status, total, delivery_fee, address_note, created_at, providers!orders_provider_id_fkey(name, phone), areas(name)')
      .eq('courier_id', courierId)
      .in('status', ['placed', 'accepted', 'preparing', 'on_the_way'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  );
}

// Everything he ever delivered, not just today: the courier's own history.
export function getCourierHistory(courierId) {
  return run(
    supabase
      .from('orders')
      .select(
        'id, status, total, delivery_fee, collected_total, created_at, address_note,' +
          ' providers!orders_provider_id_fkey(name), areas(name)',
      )
      .eq('courier_id', courierId)
      .in('status', ['delivered', 'confirmed', 'picked_up', 'on_the_way', 'awaiting_confirmation'])
      .order('created_at', { ascending: false })
      .limit(100),
  );
}

export function getCourierDelivered(courierId, sinceIso) {
  return run(
    supabase
      .from('orders')
      .select('id, total, delivery_fee, created_at')
      .eq('courier_id', courierId)
      .eq('status', 'delivered')
      .gte('created_at', sinceIso)
      .order('created_at', { ascending: false })
      .limit(100),
  );
}

// One order, with both sides of it: the shop and the courier who took it.
export function getOrderFull(id) {
  return run(
    supabase
      .from('orders')
      .select(
        'id, status, subtotal, delivery_fee, total, address_note, created_at, customer_id, provider_id, courier_id, areas(name, lat, lng), providers!orders_provider_id_fkey(id, name, phone), order_items(title, price, qty)',
      )
      .eq('id', id)
      .maybeSingle(),
  );
}

export function getCourierPublic(id) {
  return run(
    supabase
      .from('providers')
      .select('id, name, phone, vehicle_type')
      .eq('id', id)
      .maybeSingle(),
  );
}

// --- orders app: what a seller pays ----------------------------------------

export function getPlans() {
  return run(supabase.from('plans').select('id, code, name, price, period, commission_pct').eq('active', true).order('price'));
}

export function setMyPlan(providerId, planId) {
  return run(supabase.from('providers').update({ plan_id: planId }).eq('id', providerId).select().maybeSingle());
}

export function getMyPlan(providerId) {
  return run(
    supabase
      .from('providers')
      .select('id, plan_id, subscription_until, plans(code, name, price, period, commission_pct)')
      .eq('id', providerId)
      .maybeSingle(),
  );
}

// --- offers and promo codes ------------------------------------------------
//
// The banners the admin publishes, and the codes a seller or the platform
// issues. A code is checked here, not in the screen, so the discount the
// customer sees is the one the database agreed to.

export function getActivePromos() {
  return run(
    supabase
      .from('promos')
      .select('id, title, subtitle, kicker, image_url, icon, bg_color, target_type, target_path, target_id, starts_at, ends_at')
      .eq('active', true)
      .order('sort'),
  );
}

export async function findPromoCode(code, subtotal, providerId) {
  const clean = String(code || '').trim().toUpperCase();
  if (!clean) throw new Error('اكتب كود الخصم');

  const row = await run(
    supabase
      .from('promo_codes')
      .select('id, code, kind, value, min_order, max_uses, uses, provider_id, starts_at, ends_at, active')
      .eq('code', clean)
      .maybeSingle(),
  );

  if (!row || !row.active) throw new Error('الكود مش موجود أو متوقف');
  const now = Date.now();
  if (row.starts_at && new Date(row.starts_at).getTime() > now) throw new Error('الكود لسه ما بدأش');
  if (row.ends_at && new Date(row.ends_at).getTime() < now) throw new Error('الكود انتهى');
  if (row.max_uses !== null && row.uses >= row.max_uses) throw new Error('الكود خلص عدد مراته');
  if (row.provider_id && providerId && row.provider_id !== providerId) {
    throw new Error('الكود ده لمحل تاني');
  }
  if (Number(subtotal) < Number(row.min_order || 0)) {
    throw new Error('الكود يحتاج طلب ' + Number(row.min_order) + ' ج على الأقل');
  }

  const discount =
    row.kind === 'percent'
      ? Math.round((Number(subtotal) * Number(row.value)) / 100)
      : Math.min(Number(row.value), Number(subtotal));

  return { code: row.code, discount, kind: row.kind, value: Number(row.value) };
}

// --- notifications ---------------------------------------------------------
// The database writes a row on every order state change (see the migration), so
// the app only reads them and marks them read. No push token needed for the
// list to be right.

export function getNotifications(userId, limit = 40) {
  return run(
    supabase
      .from('notifications')
      .select('id, order_id, kind, title, body, read_at, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit),
  );
}

export async function unreadNotifications(userId) {
  const { count, error } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .is('read_at', null);
  if (error) return 0;
  return count || 0;
}

export function markNotificationRead(id) {
  return run(supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id));
}

export function markAllNotificationsRead(userId) {
  return run(
    supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', userId).is('read_at', null),
  );
}

// --- the order's own actions ----------------------------------------------
// Cancelling is only allowed before a courier takes the order; the database
// refuses anything else, so the app asks and reports what came back.

export async function cancelOrder(orderId, reason) {
  const { data } = await supabase.auth.getUser();
  return run(
    supabase
      .from('orders')
      .update({
        status: 'cancelled',
        cancel_reason: reason || null,
        cancelled_by: data?.user?.id ?? null,
      })
      .eq('id', orderId)
      .select('id, status, cancelled_at'),
  );
}

export function customerConfirmOrder(orderId) {
  return run(
    supabase
      .from('orders')
      .update({ status: 'confirmed', confirmed_at: new Date().toISOString() })
      .eq('id', orderId)
      .select('id, status, confirmed_at'),
  );
}

export function customerDisputeOrder(orderId, reason) {
  return run(
    supabase
      .from('orders')
      .update({ status: 'disputed', disputed_at: new Date().toISOString(), dispute_reason: reason || null })
      .eq('id', orderId)
      .select('id, status, disputed_at'),
  );
}

export function sellerAcceptOrder(orderId) {
  return run(supabase.from('orders').update({ status: 'accepted' }).eq('id', orderId).select('id, status'));
}

export function sellerRejectOrder(orderId, reason) {
  return run(
    supabase
      .from('orders')
      .update({ status: 'rejected', rejected_at: new Date().toISOString(), reject_reason: reason || null })
      .eq('id', orderId)
      .select('id, status'),
  );
}

// --- order chat -----------------------------------------------------------
export function getOrderMessages(orderId) {
  return run(
    supabase
      .from('order_messages')
      .select('id, sender_id, sender_role, body, reported, created_at')
      .eq('order_id', orderId)
      .order('created_at'),
  );
}

export function sendOrderMessage({ orderId, senderId, senderRole, body }) {
  return run(
    supabase
      .from('order_messages')
      .insert({ order_id: orderId, sender_id: senderId, sender_role: senderRole, body: body.trim() })
      .select('id, body, created_at')
      .single(),
  );
}

export function reportOrderMessage(id, reason) {
  return run(supabase.from('order_messages').update({ reported: true, report_reason: reason || null }).eq('id', id));
}

// --- favourites and saved addresses --------------------------------------

// A shop the customer saved, with the facts the list needs to be useful.
export function getFavouriteShops(userId) {
  return run(
    supabase
      .from('favourites')
      .select('id, provider_id, providers(id, name, type, rating, rating_count, delivery_fee, min_order, is_open, cover_url, areas(name))')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
  );
}

// An item he saved from a shop's menu.
export function getFavouriteItems(userId) {
  return run(
    supabase
      .from('favourite_items')
      .select('id, listing_id, provider_id, listings(id, title, price, image_url, available, provider_id), providers(name)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
  );
}

export async function toggleFavouriteItem({ userId, listingId, providerId }) {
  const existing = await run(
    supabase
      .from('favourite_items')
      .select('id')
      .eq('user_id', userId)
      .eq('listing_id', listingId)
      .maybeSingle(),
  );
  if (existing?.id) {
    await run(supabase.from('favourite_items').delete().eq('id', existing.id));
    return { saved: false };
  }
  await run(
    supabase.from('favourite_items').insert({ user_id: userId, listing_id: listingId, provider_id: providerId }),
  );
  return { saved: true };
}

export async function isFavouriteItem(userId, listingId) {
  const row = await run(
    supabase
      .from('favourite_items')
      .select('id')
      .eq('user_id', userId)
      .eq('listing_id', listingId)
      .maybeSingle(),
  );
  return Boolean(row?.id);
}

export function getFavourites(userId) {
  return run(
    supabase
      .from('favourites')
      .select('id, provider_id, created_at, providers(id, name, type, cover_url, rating, rating_count, delivery_fee, min_order, is_open)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
  );
}

export async function toggleFavourite(userId, providerId) {
  const existing = await run(
    supabase.from('favourites').select('id').eq('user_id', userId).eq('provider_id', providerId).maybeSingle(),
  );
  if (existing?.id) {
    await run(supabase.from('favourites').delete().eq('id', existing.id));
    return { saved: false };
  }
  await run(supabase.from('favourites').insert({ user_id: userId, provider_id: providerId }));
  return { saved: true };
}

export async function removeFavourite(userId, providerId) {
  await run(supabase.from('favourites').delete().eq('user_id', userId).eq('provider_id', providerId));
  return { saved: false };
}

export function getAddresses(userId) {
  return run(
    supabase
      .from('addresses')
      .select('id, label, area_id, lat, lng, address_text, notes, is_default, areas(name)')
      .eq('user_id', userId)
      .order('created_at'),
  );
}

export function saveAddress({ id, userId, label, areaId, lat, lng, addressText, notes, isDefault }) {
  const row = {
    user_id: userId,
    label: label || 'البيت',
    area_id: areaId || null,
    lat: lat ?? null,
    lng: lng ?? null,
    address_text: addressText,
    notes: notes || null,
    is_default: Boolean(isDefault),
  };
  if (id) return run(supabase.from('addresses').update(row).eq('id', id).select().single());
  return run(supabase.from('addresses').insert(row).select().single());
}

export function deleteAddress(id) {
  return run(supabase.from('addresses').delete().eq('id', id));
}

// --- reviews, photos and reactions ---------------------------------------
// A review belongs to a delivered order, carries up to a few photos, and can be
// reacted to once per person. The shop's average is recomputed by the database
// on every insert, update or delete, so nothing here writes a rating number.

export function getProviderReviews(providerId) {
  return run(
    supabase
      .from('reviews')
      .select('id, rating, comment, photos, created_at, customer_id, profiles(full_name), review_reactions(user_id, reaction)')
      .eq('provider_id', providerId)
      .eq('hidden', false)
      .order('created_at', { ascending: false })
      .limit(40),
  );
}

export function getOrderReview(orderId) {
  return run(supabase.from('reviews').select('id, rating, comment, photos').eq('order_id', orderId).maybeSingle());
}

// The photo goes to storage first; the row keeps the public URL. A failed upload
// is reported as itself instead of being swallowed into a review without a photo.
export async function uploadReviewPhoto(userId, uri) {
  const response = await fetch(uri);
  const blob = await response.arrayBuffer();
  const extension = (uri.split('.').pop() || 'jpg').split('?')[0].toLowerCase();
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const { error } = await supabase.storage.from('reviews').upload(path, blob, {
    contentType: extension === 'png' ? 'image/png' : 'image/jpeg',
    upsert: false,
  });
  if (error) throw new Error(error.message);
  const { data } = supabase.storage.from('reviews').getPublicUrl(path);
  return data.publicUrl;
}

export async function submitReview({ orderId, customerId, providerId, rating, comment, photos }) {
  // One review per order. A second visit to the screen is an edit, not a new
  // review, so the old row is updated instead of failing on the unique index.
  const existing = await supabase
    .from('reviews')
    .select('id')
    .eq('order_id', orderId)
    .maybeSingle();

  if (existing?.data?.id) {
    const { data, error } = await supabase
      .from('reviews')
      .update({
        rating,
        comment: comment?.trim() || null,
        photos: photos || [],
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.data.id)
      .select('id, rating, comment, photos')
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  const { data, error } = await supabase
    .from('reviews')
    .insert({
      order_id: orderId,
      customer_id: customerId,
      provider_id: providerId,
      rating,
      comment: comment?.trim() || null,
      photos: photos || [],
    })
    .select('id, rating, comment, photos')
    .single();
  if (error) throw new Error(error.message);
  return data;
}

// The receipt the database issues when an order is delivered. The row is the
// record; the screen just prints it.
export async function getReceipt(orderId) {
  return run(
    supabase
      .from('receipts')
      .select('id, order_id, number, subtotal, delivery_fee, discount, total, collected_total, issued_at')
      .eq('order_id', orderId)
      .maybeSingle(),
  );
}

// The receipt as a file. The phone prints the same document it shows, uploads it
// to the private receipts bucket under the customer's own folder, and the row
// keeps the path, so the receipt survives the screen and the panel can read it.
export async function saveReceiptPdf({ userId, orderId, uri }) {
  const response = await fetch(uri);
  const bytes = await response.arrayBuffer();
  const path = `${userId}/${orderId}.pdf`;

  const { error } = await supabase.storage
    .from('receipts')
    .upload(path, bytes, { contentType: 'application/pdf', upsert: true });
  if (error) throw new Error(error.message);

  const { data, error: attachError } = await supabase.rpc('receipt_attach_pdf', {
    p_order: orderId,
    p_path: path,
    p_size: bytes.byteLength,
  });
  if (attachError) throw new Error(attachError.message);

  return { path, size: bytes.byteLength, number: data };
}

export async function reactToReview(reviewId, userId, reaction) {
  const existing = await run(
    supabase.from('review_reactions').select('id, reaction').eq('review_id', reviewId).eq('user_id', userId).maybeSingle(),
  );
  if (existing?.id) {
    if (existing.reaction === reaction) {
      await run(supabase.from('review_reactions').delete().eq('id', existing.id));
      return { reaction: null };
    }
    await run(supabase.from('review_reactions').update({ reaction }).eq('id', existing.id));
    return { reaction };
  }
  await run(supabase.from('review_reactions').insert({ review_id: reviewId, user_id: userId, reaction }));
  return { reaction };
}

// --- support tickets ------------------------------------------------------
// A ticket is a thread: the customer opens it with a subject and a message, and
// an admin reply lands in the same thread and writes a notification.

export const SUPPORT_SUBJECTS = [
  'مشكلة في طلب',
  'مشكلة في الدفع',
  'مشكلة مع محل',
  'مشكلة مع طيار',
  'حسابي أو بياناتي',
  'اقتراح أو شكوى',
];

export function getMyTickets(userId) {
  return run(
    supabase
      .from('support_tickets')
      .select('id, subject, status, order_id, created_at, updated_at')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false }),
  );
}

export function getTicket(ticketId) {
  return run(
    supabase
      .from('support_tickets')
      .select('id, subject, status, order_id, user_id, created_at')
      .eq('id', ticketId)
      .maybeSingle(),
  );
}

export function getTicketMessages(ticketId) {
  return run(
    supabase
      .from('support_messages')
      .select('id, sender_role, body, photo_url, created_at')
      .eq('ticket_id', ticketId)
      .order('created_at'),
  );
}

export async function openTicket({ userId, subject, body, orderId, photoUrl }) {
  const ticket = await run(
    supabase
      .from('support_tickets')
      .insert({ user_id: userId, subject, order_id: orderId || null })
      .select('id')
      .single(),
  );
  await run(
    supabase
      .from('support_messages')
      .insert({ ticket_id: ticket.id, sender_id: userId, sender_role: 'customer', body: body.trim(), photo_url: photoUrl || null }),
  );
  return ticket;
}

export function replyToTicket({ ticketId, userId, body, photoUrl }) {
  return run(
    supabase
      .from('support_messages')
      .insert({
        ticket_id: ticketId,
        sender_id: userId,
        sender_role: 'customer',
        body: body.trim(),
        photo_url: photoUrl || null,
      })
      .select('id')
      .single(),
  );
}

// Support attachments live in their own private bucket: the sender and the admin
// can read it, nobody else.
export async function uploadSupportPhoto(userId, uri) {
  const response = await fetch(uri);
  const blob = await response.arrayBuffer();
  const extension = (uri.split('.').pop() || 'jpg').split('?')[0].toLowerCase();
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const { error } = await supabase.storage.from('support').upload(path, blob, {
    contentType: extension === 'png' ? 'image/png' : 'image/jpeg',
    upsert: false,
  });
  if (error) throw new Error(error.message);
  const { data } = await supabase.storage.from('support').createSignedUrl(path, 60 * 60 * 24 * 30);
  return data?.signedUrl || null;
}

// One tap hands the order over: the amount collected is recorded with the state.
export async function collectAndDeliver(orderId, { collectedTotal, deliveryFee }) {
  return run(
    supabase
      .from('orders')
      .update({
        status: 'awaiting_confirmation',
        delivered_at: new Date().toISOString(),
        collected_at: new Date().toISOString(),
        collected_total: collectedTotal,
        collected_delivery: deliveryFee ?? null,
      })
      .eq('id', orderId)
      .select('id, status, collected_total'),
  );
}

// --- complaints ------------------------------------------------------------
// A complaint is not the support chat. Nobody is waiting for an answer: the row
// lands in the panel as a ticket with a status, and the status is the answer.
// Any role can file one from any screen, so the row keeps the screen it came
// from and the role that filed it.

export const COMPLAINT_CATEGORIES = ['الطلب', 'المحل', 'الطيار', 'الأكل', 'الدفع', 'التطبيق', 'حاجة تانية'];

export function getMyComplaints(userId) {
  return run(
    supabase
      .from('complaints')
      .select('id, screen, category, body, photo_url, status, admin_reply, replied_at, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(30),
  );
}

export function submitComplaint({ userId, role, screen, category, body, photoUrl }) {
  const text = (body || '').trim();
  if (!text) throw new Error('اكتب إيه اللي حصل');
  return run(
    supabase
      .from('complaints')
      .insert({
        user_id: userId,
        role: role || 'customer',
        screen: screen || null,
        category: category || null,
        body: text,
        photo_url: photoUrl || null,
      })
      .select('id, status, created_at')
      .single(),
  );
}

// Complaint photos go in their own private bucket: the person who filed it and
// the admin can read it, nobody else.
export async function uploadComplaintPhoto(userId, uri) {
  const response = await fetch(uri);
  const blob = await response.arrayBuffer();
  const extension = (uri.split('.').pop() || 'jpg').split('?')[0].toLowerCase();
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const { error } = await supabase.storage.from('complaints').upload(path, blob, {
    contentType: extension === 'png' ? 'image/png' : 'image/jpeg',
    upsert: false,
  });
  if (error) throw new Error(error.message);
  const { data } = await supabase.storage.from('complaints').createSignedUrl(path, 60 * 60 * 24 * 30);
  return data?.signedUrl || null;
}

// --- delivery estimates -----------------------------------------------------
// The minutes come from a distance the database can measure and the speed of the
// vehicle that will carry the order. When there is no distance, the call returns
// nothing and the screens show the fee only, instead of a number nobody earned.
export async function getShopEta(providerId, areaId) {
  if (!providerId || !areaId) return null;
  const { data, error } = await supabase.rpc('shop_eta_for_area', { p_shop: providerId, p_area: areaId });
  if (error) return null;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || row.minutes_min == null) return null;
  return { min: row.minutes_min, max: row.minutes_max, km: Number(row.distance_km || 0) };
}

export async function getOrderEta(orderId) {
  if (!orderId) return null;
  const { data, error } = await supabase.rpc('order_eta', { p_order: orderId });
  if (error) return null;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || row.minutes_min == null) return null;
  return { min: row.minutes_min, max: row.minutes_max, km: Number(row.distance_km || 0), vehicle: row.vehicle };
}
