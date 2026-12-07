'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireAdmin } from '@/app/admin/auth';

const statusUpdate = z.object({
  id: z.string().uuid(),
  status: z.enum(['new', 'in_review', 'awaiting_documents', 'approved', 'rejected', 'awaiting_signature', 'canceled']),
  notes: z.string().trim().max(4000),
  reserve: z.boolean(),
});

export async function updateProposal(id: string, formData: FormData) {
  const { supabase } = await requireAdmin();
  if (!z.string().uuid().safeParse(id).success) redirect('/admin/propostas');

  const path = '/admin/propostas/' + id;
  const parsed = statusUpdate.safeParse({
    id,
    status: formData.get('status'),
    notes: formData.get('notes'),
    reserve: formData.get('reserve') === 'on',
  });
  if (!parsed.success) redirect(path + '?erro=dados');

  const { error } = await supabase.rpc('admin_update_proposal', {
    p_id: parsed.data.id,
    p_status: parsed.data.status,
    p_internal_notes: parsed.data.notes,
    p_reserve: parsed.data.reserve,
  });

  if (error) redirect(path + '?erro=atualizacao');

  revalidatePath('/admin/propostas');
  revalidatePath('/admin');
  revalidatePath('/', 'layout');
  redirect(path + '?salvo=1');
}

export async function closeExternalDeal(id: string, form: FormData) {
  const { supabase } = await requireAdmin();
  if (!z.uuid().safeParse(id).success) redirect('/admin/propostas');
  const path = '/admin/propostas/' + id;
  const parsed = z.object({
    channel: z.enum(['whatsapp','in_person']),
    start: z.iso.date(),
    amount: z.string().trim().regex(/^\d{1,10}(?:[.,]\d{1,2})?$/).transform(value => Number(value.replace(',', '.')))
      .pipe(z.number().min(0.01).max(9999999999.99)),
    agreed: z.literal('on'),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect(path + '?erro=fechamento_dados');
  const { error } = await supabase.rpc('admin_close_external_deal', {
    p_id: id, p_channel: parsed.data.channel, p_start: parsed.data.start, p_amount: parsed.data.amount,
  });
  if (error) redirect(path + '?erro=fechamento');
  revalidatePath('/admin', 'layout');
  revalidatePath('/', 'layout');
  redirect(path + '?salvo=fechado');
}
