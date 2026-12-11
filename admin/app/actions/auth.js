'use server';

import { redirect } from 'next/navigation';

import { createClient } from '@/lib/supabase/server';

const PHONE = /^01[0125]\d{8}$/;

export async function signIn(_previousState, formData) {
  const phone = String(formData.get('phone') || '').trim();
  const password = String(formData.get('password') || '');

  if (!PHONE.test(phone)) {
    return { error: 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015' };
  }
  if (password.length < 6) {
    return { error: 'الباسورد لازم 6 حروف أو أكتر' };
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email: `${phone}@minbaity.app`,
    password,
  });

  if (error) {
    return { error: 'الرقم أو الباسورد غلط' };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profile?.role !== 'admin') {
    await supabase.auth.signOut();
    return { error: 'الحساب ده مش حساب إدارة' };
  }

  redirect('/dashboard');
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
