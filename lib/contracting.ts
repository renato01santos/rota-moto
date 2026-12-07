import "server-only";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function getCustomerSession() {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: customer, error } = await supabase.from("customers")
    .select("id,full_name,email,phone,whatsapp,postal_code,street,street_number,complement,neighborhood,city,state").eq("user_id", user.id).maybeSingle();
  if (error) throw new Error("Não foi possível consultar o cadastro.");
  return { supabase, user, customer };
}

export async function requireCustomer() {
  const session = await getCustomerSession();
  if (!session?.customer) redirect("/cliente");
  return { ...session, customer: session.customer };
}

export const contractStatuses: Record<string, string> = {
  draft: "Rascunho", awaiting_signature: "Aguardando assinatura", signed: "Assinado",
  active: "Ativo", completed: "Concluído", canceled: "Cancelado",
};

export const documentStatuses: Record<string, string> = {
  requested: "Solicitado", submitted: "Em análise", approved: "Aprovado", rejected: "Reprovado",
};

export const proposalStatusLabels: Record<string, string> = {
  new: "Recebida", in_review: "Em análise", awaiting_documents: "Aguardando documentos",
  approved: "Aprovada", rejected: "Reprovada", awaiting_signature: "Aguardando assinatura",
  converted: "Convertida em contrato", canceled: "Cancelada",
};

export const privateFileLimit = 4 * 1024 * 1024;
