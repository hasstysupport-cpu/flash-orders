// Expo push from the admin server. Same rules as scripts/shared/push.mjs:
// batches of 100, receipts read, dead tokens removed.

import { createAdminClient } from './supabase/server';

const PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const CHUNK = 100;

const isExpoToken = (token) => typeof token === 'string' && /^Expo(nent)?PushToken\[[^\]]+\]$/.test(token);

export async function broadcast({ title, body, role = 'all' }) {
  const supabase = createAdminClient();

  let query = supabase.from('push_tokens').select('token, user_id');

  if (role !== 'all') {
    const { data: profiles } = await supabase.from('profiles').select('id').eq('role', role);
    const ids = (profiles || []).map((row) => row.id);
    if (ids.length === 0) return { sent: 0, removed: 0, reason: 'no users in that role' };
    query = query.in('user_id', ids);
  }

  const { data: rows, error } = await query;
  if (error) throw new Error(error.message);

  const tokens = [...new Set((rows || []).map((row) => row.token).filter(isExpoToken))];
  if (tokens.length === 0) return { sent: 0, removed: 0, reason: 'no registered devices' };

  let sent = 0;
  const dead = [];

  for (let index = 0; index < tokens.length; index += CHUNK) {
    const group = tokens.slice(index, index + CHUNK);

    const response = await fetch(PUSH_URL, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(
        group.map((to) => ({
          to,
          title,
          body,
          sound: 'default',
          channelId: 'default',
          priority: 'high',
        })),
      ),
    });

    if (!response.ok) continue;

    const payload = await response.json();
    const tickets = Array.isArray(payload?.data) ? payload.data : [];

    tickets.forEach((ticket, position) => {
      if (ticket?.status === 'ok') sent += 1;
      if (ticket?.details?.error === 'DeviceNotRegistered') dead.push(group[position]);
    });
  }

  if (dead.length > 0) {
    await supabase.from('push_tokens').delete().in('token', dead);
  }

  return { sent, removed: dead.length };
}
