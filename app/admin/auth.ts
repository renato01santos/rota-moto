import 'server-only';

import { cache } from 'react';
import { redirect } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createServerSupabase } from '@/lib/supabase/server';

export const getAdmin = cache(async () => {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: admin, error } = await supabase.rpc('is_admin');
  if (error || !admin) return null;

  return { supabase, user };
});

export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect('/admin/login');

  return admin;
}
