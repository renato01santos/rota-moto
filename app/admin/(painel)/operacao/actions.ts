"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/app/admin/auth";
import { privateFileLimit } from "@/lib/contracting";

const uuid = z.uuid();
const amount = z.string().trim().regex(/^\d{1,10}(?:[.,]\d{1,2})?$/)
  .transform(value => Number(value.replace(",", "."))).pipe(z.number().min(.01).max(9999999999.99));
const payment = z.object({ id: uuid, request: uuid, amount, date: z.iso.date(), method: z.enum(["pix","cash","card","transfer","other"]) });
const expense = z.object({ request: uuid, motorcycle: z.union([uuid,z.literal("")]), category: z.enum(["maintenance","insurance","tax","fuel","other"]), description: z.string().trim().min(2).max(300), amount, date: z.iso.date() });
const deposit = z.object({ request: uuid, contract: uuid, type: z.enum(["received","refunded"]), amount, date: z.iso.date() });

function result(section: "pagamentos" | "financeiro", error?: string): never {
  redirect(`/admin/operacao/${section}?${error ? "erro=" + error : "salvo=1"}`);
}

export async function recordPayment(form: FormData) {
  const { supabase } = await requireAdmin();
  const parsed = payment.safeParse(Object.fromEntries(form));
  if (!parsed.success) result("pagamentos","dados");
  const data = parsed.data;
  const file = form.get("receipt");
  const bucket = supabase.storage.from("payment-receipts");
  let receipt: string | null = null;
  if (file instanceof File && file.size) {
    if (file.size > privateFileLimit || file.type !== "application/pdf" ||
      new TextDecoder().decode(await file.slice(0,5).arrayBuffer()) !== "%PDF-") result("pagamentos","arquivo");
    receipt = `${data.id}/${randomUUID()}.pdf`;
    const { error } = await bucket.upload(receipt,file,{upsert:false});
    if (error) result("pagamentos","arquivo");
  }
  const res = await supabase.rpc("admin_record_payment", {
    p_installment: data.id, p_request: data.request, p_amount: data.amount, p_paid_on: data.date, p_method: data.method, p_receipt: receipt,
  });
  if (receipt || res.error) {
    const { data: persisted, error } = await supabase.from("payments").select("receipt_path,installment_id,received_amount,method,paid_at").eq("request_id",data.request).maybeSingle();
    if (!error && receipt && persisted?.receipt_path !== receipt) await bucket.remove([receipt]);
    if (!error && persisted?.installment_id === data.id && Number(persisted.received_amount) === data.amount
      && persisted.method === data.method && persisted.paid_at.slice(0,10) === data.date) result("pagamentos");
  }
  result("pagamentos",res.error?.message === "amount_exceeds_balance" ? "saldo" : res.error ? "operacao" : undefined);
}

export async function recordExpense(form: FormData) {
  const { supabase } = await requireAdmin();
  const parsed = expense.safeParse(Object.fromEntries(form));
  if (!parsed.success) result("financeiro","dados");
  const d = parsed.data;
  const { error } = await supabase.rpc("admin_record_expense", {
    p_id:d.request,p_motorcycle:d.motorcycle || null,p_category:d.category,p_description:d.description,
    p_amount:d.amount,p_date:d.date,p_simulation:form.get("simulation")==="on",
  });
  result("financeiro",error ? "operacao" : undefined);
}

export async function recordDeposit(form: FormData) {
  const { supabase } = await requireAdmin();
  const parsed = deposit.safeParse(Object.fromEntries(form));
  if (!parsed.success) result("financeiro","dados");
  const d = parsed.data;
  const { error } = await supabase.rpc("admin_record_deposit",{
    p_id:d.request,p_contract:d.contract,p_action:d.type,p_amount:d.amount,p_date:d.date,
  });
  result("financeiro",error ? "caucao" : undefined);
}
