"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { privateFileLimit, requireCustomer } from "@/lib/contracting";

const email = z.string().trim().email().max(254);
const password = z.string().min(1).max(1024);

export async function customerLogin(form: FormData) {
  const credentials = z.object({ email, password }).safeParse(Object.fromEntries(form));
  if (!credentials.success || !isSupabaseConfigured()) redirect("/cliente?erro=login");
  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInWithPassword(credentials.data);
  if (error) redirect("/cliente?erro=login");
  redirect("/cliente");
}

export async function customerLogout() {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabase();
    await supabase.auth.signOut({ scope: "local" });
  }
  redirect("/cliente");
}

export async function updateCustomerContact(form: FormData) {
  const { supabase } = await requireCustomer();
  const value = (name: string) => String(form.get(name) ?? "").trim();
  const digits = (name: string) => value(name).replace(/\D/g, "");
  const { error } = await supabase.rpc("customer_update_contact", {
    p_phone: digits("phone"), p_whatsapp: digits("whatsapp"),
    p_address: {
      postal_code: digits("postal_code"), street: value("street"), street_number: value("street_number"),
      complement: value("complement"), neighborhood: value("neighborhood"), city: value("city"), state: value("state"),
    },
  });
  redirect(error ? "/cliente?erro=contato" : "/cliente?ok=1");
}

export async function uploadCustomerDocument(id: string, form: FormData) {
  const { supabase, user, customer } = await requireCustomer();
  if (!z.uuid().safeParse(id).success) redirect("/cliente?erro=arquivo");
  const { data: document } = await supabase.from("customer_documents")
    .select("id").eq("id", id).eq("customer_id", customer.id).eq("status", "requested").maybeSingle();
  if (!document) redirect("/cliente?erro=arquivo");

  const file = form.get("document");
  const accepted = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
  if (!(file instanceof File) || !file.size || file.size > privateFileLimit || !accepted.includes(file.type)) {
    redirect("/cliente?erro=arquivo");
  }

  await supabase.storage.from("customer-documents").upload(`${user.id}/${id}`, file, { upsert: false });
  // A retry can finish a previous upload. The RPC checks that the private object exists.
  const { error } = await supabase.rpc("customer_submit_document", { p_id: id });
  redirect(error ? "/cliente?erro=arquivo" : "/cliente?ok=1");
}
