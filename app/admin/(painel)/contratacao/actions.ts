"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/app/admin/auth";
import { privateFileLimit } from "@/lib/contracting";

export async function archiveSignedCopy(id: string, form: FormData) {
  const { supabase } = await requireAdmin();
  if (!z.uuid().safeParse(id).success) redirect("/admin/contratacao");
  const path = `/admin/contratacao?contrato=${id}`;
  const file = form.get("document");
  if (!(file instanceof File) || !file.size || file.size > privateFileLimit || file.type !== "application/pdf") {
    redirect(path + "&erro=arquivo");
  }
  if (new TextDecoder().decode(await file.slice(0, 5).arrayBuffer()) !== "%PDF-") redirect(path + "&erro=arquivo");

  const { data: contract, error: contractError } = await supabase.from("contracts")
    .select("id,status,closing_channel").eq("id", id).maybeSingle();
  if (contractError || !contract || (!contract.closing_channel && !["signed","active","completed"].includes(contract.status))) {
    redirect(path + "&erro=cadastro");
  }
  const { data: existing, error: lookupError } = await supabase.from("contract_archives").select("id").eq("id", id).maybeSingle();
  if (lookupError || existing) redirect(path + "&erro=cadastro");

  const object = `${id}/arquivo-${randomUUID()}.pdf`;
  const storage = supabase.storage.from("contracts");
  const { error: uploadError } = await storage.upload(object, file, { upsert: false });
  if (uploadError) redirect(path + "&erro=upload");

  const { error: recordError } = await supabase.rpc("admin_archive_signed_copy", { p_contract: id, p_path: object });
  if (recordError) {
    const { data: recorded, error } = await supabase.from("contract_archives").select("storage_path").eq("id", id).maybeSingle();
    if (!error && recorded?.storage_path === object) redirect(path + "&salvo=1");
    if (!error) await storage.remove([object]);
    redirect(path + "&erro=upload");
  }
  redirect(path + "&salvo=1");
}
