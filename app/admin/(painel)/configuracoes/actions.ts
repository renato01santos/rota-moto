'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireAdmin } from '@/app/admin/auth';

const color = z.string().regex(/^#[\da-fA-F]{6}$/);
const logo = z.string().trim().max(500).refine((value) => {
  if (!value) return true;
  if (value.startsWith('/images/') && !value.includes('\\')) return true;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
});
const email = z.union([z.literal(''), z.string().trim().email().max(254)]);
const whatsapp = z.string().trim().max(30).refine((value) => !value || /^[+().\s\d-]+$/.test(value)).transform((value) => value.replace(/\D/g, '')).refine(
  (value) => !value || /^[1-9]\d{10,14}$/.test(value),
);

const settings = z.object({
  name: z.string().trim().min(2).max(120),
  legal_name: z.string().trim().max(160),
  tax_id: z.string().trim().max(24),
  logo_url: logo,
  primary_color: color,
  accent_color: color,
  email,
  phone: z.string().trim().max(30),
  whatsapp,
  city: z.string().trim().min(2).max(80),
  state: z.string().regex(/^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$/),
  address: z.string().trim().max(250),
  privacy_policy: z.string().trim().max(20000),
  terms_of_use: z.string().trim().max(20000),
  retention_days: z.coerce.number().int().min(1).max(3650),
});

export async function saveSettings(formData: FormData) {
  const { supabase } = await requireAdmin();
  const parsed = settings.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect('/admin/configuracoes?erro=dados');

  const { error } = await supabase.from('company_settings').upsert({
    id: true,
    ...parsed.data,
  });
  if (error) redirect('/admin/configuracoes?erro=salvar');

  revalidatePath('/', 'layout');
  redirect('/admin/configuracoes?salvo=1');
}

export async function setSimulation(form: FormData) {
  const { supabase } = await requireAdmin();
  const data = z.object({ motorcycle:z.uuid(), mode:z.enum(["simulation","real"]) }).safeParse(Object.fromEntries(form));
  if (!data.success) redirect("/admin/configuracoes?simulacao=erro");
  const { error } = await supabase.rpc("admin_mark_simulation", {
    p_motorcycle:data.data.motorcycle, p_simulation:data.data.mode==="simulation",
  });
  redirect(error ? "/admin/configuracoes?simulacao=erro" : "/admin/configuracoes?simulacao=salva");
}
