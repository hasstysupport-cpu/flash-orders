'use server';

// Moving a rides-app ticket. The person who wrote it reads this status back on
// his phone, so a change here is the only thing that tells him somebody looked.

import { revalidatePath } from 'next/cache';

import { requireAdmin } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/server';

export async function setRideReportStatus(formData) {
  // A server action is its own endpoint: the panel layout does not run for it,
  // so the admin role is checked here, at the top of the action.
  await requireAdmin();
  const id = String(formData.get('id') || '');
  const status = String(formData.get('status') || '');
  const note = String(formData.get('note') || '').trim();
  if (!id || !['open', 'fixing', 'closed'].includes(status)) return;

  const supabase = createAdminClient();
  await supabase
    .from('support_reports')
    .update({ status, status_note: note || null })
    .eq('id', id);

  revalidatePath('/tickets');
  revalidatePath('/dashboard');
}
