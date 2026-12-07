"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";

const activate = z.object({
  proposta: z.uuid(),
  token_hash: z.string().regex(/^[a-zA-Z0-9_-]{32,200}$/),
  password: z.string().min(12).max(72).refine(value => new TextEncoder().encode(value).length <= 72),
  confirmation: z.string(),
}).refine(value => value.password === value.confirmation);

export async function acceptInvite(_: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const parsed = activate.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Confira se as senhas coincidem e têm pelo menos 12 caracteres." };
  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.verifyOtp({ type: "invite", token_hash: parsed.data.token_hash });
  if (error) return { error: "O convite foi usado ou expirou. Solicite ajuda à Rota Moto." };
  const { error: linkError } = await supabase.rpc("customer_accept_invite", { p_proposal: parsed.data.proposta });
  if (linkError) {
    await supabase.auth.signOut({ scope: "local" });
    return { error: "A proposta não está disponível para esta conta. Contate a Rota Moto." };
  }
  const { error: passwordError } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (passwordError) redirect("/cliente/convite/senha");
  redirect("/cliente?ok=1");
}
