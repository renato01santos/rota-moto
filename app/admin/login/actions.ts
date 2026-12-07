'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createServerSupabase } from '@/lib/supabase/server';

const credentials = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(1024),
});

export async function signIn(formData: FormData) {
  if (!isSupabaseConfigured()) redirect('/admin/login');

  const parsed = credentials.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });
  if (!parsed.success) redirect('/admin/login?erro=credenciais');

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) redirect('/admin/login?erro=credenciais');

  const { data: admin, error: profileError } = await supabase.rpc('is_admin');
  if (profileError || !admin) {
    await supabase.auth.signOut({ scope: 'local' });
    redirect('/admin/login?erro=acesso');
  }

  redirect('/admin');
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabase();
    await supabase.auth.signOut({ scope: 'local' });
  }

  redirect('/admin/login');
}
