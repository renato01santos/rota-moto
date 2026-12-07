"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/app/admin/auth";
import { fieldValue, linesValue, monetaryMax, numberValue } from "../motocicletas/data";
import { maximumPayments, type ModalityKind } from "./data";

const uuid = z.string().uuid();
const kinds = z.enum(["sale", "rental", "rent_to_own"]);
const positiveAmount = z.number().min(0.01).max(monetaryMax).multipleOf(0.01);
const nonnegativeAmount = z.number().min(0).max(monetaryMax).multipleOf(0.01);
const terms = z.string().max(5_000);

const saleSchema = z.object({
  enabled: z.boolean(),
  sale_price: positiveAmount.nullable(),
  promotional_price: positiveAmount.nullable(),
  payment_terms: terms,
  documentation_terms: terms,
  transfer_terms: terms,
}).refine(({ enabled, sale_price, promotional_price }) => {
  if (enabled && sale_price === null) return false;
  return promotional_price === null || (sale_price !== null && promotional_price < sale_price);
});

const planSchema = z.object({
  name: z.string().min(1).max(120),
  description: terms,
  payment_count: z.number().int().min(1).max(maximumPayments),
  frequency: z.enum(["weekly", "monthly"]),
  payment_amount: positiveAmount,
  deposit: nonnegativeAmount,
  initial_fee: nonnegativeAmount,
  residual: nonnegativeAmount,
  minimum_weeks: z.number().int().min(1).max(10_000),
  mileage_limit: z.number().int().min(1).max(9_999_999).nullable(),
  circulation_area: z.string().max(300),
  included_services: z.array(z.string().max(160)).max(30),
  owner_responsibilities: terms,
  customer_responsibilities: terms,
  acquisition_terms: terms,
  early_exit_terms: terms,
  conditions: terms,
  starts_at: z.string().date().nullable(),
  ends_at: z.string().date().nullable(),
  active: z.boolean(),
}).refine(({ starts_at, ends_at }) => !starts_at || !ends_at || starts_at <= ends_at);

function result(id: string, kind: "erro" | "sucesso", code: string): never {
  redirect(`/admin/planos/${id}?${kind}=${code}`);
}

function refreshPlans(id: string) {
  revalidatePath("/");
  revalidatePath("/catalogo");
  revalidatePath("/catalogo/[slug]", "page");
  revalidatePath("/admin/planos");
  revalidatePath(`/admin/planos/${id}`);
}

export async function saveModality(motorcycleId: string, kind: ModalityKind, formData: FormData) {
  const { supabase } = await requireAdmin();
  if (!uuid.safeParse(motorcycleId).success || !kinds.safeParse(kind).success) redirect("/admin/planos");

  const enabled = formData.has("enabled");
  const input = (name: string) => fieldValue(formData, name);
  let saleFields;
  if (kind === "sale") {
    const parsed = saleSchema.safeParse({
      enabled,
      sale_price: numberValue(formData, "sale_price"),
      promotional_price: numberValue(formData, "promotional_price"),
      payment_terms: input("payment_terms"),
      documentation_terms: input("documentation_terms"),
      transfer_terms: input("transfer_terms"),
    });
    if (!parsed.success) result(motorcycleId, "erro", "venda-dados");
    saleFields = parsed.data;
  }

  const { error } = await supabase.from("motorcycle_modalities").upsert({
    motorcycle_id: motorcycleId,
    kind,
    enabled,
    ...saleFields,
  }, { onConflict: "motorcycle_id,kind" });

  if (error) result(motorcycleId, "erro", "modalidade");
  refreshPlans(motorcycleId);
  result(motorcycleId, "sucesso", "modalidade");
}

export async function savePlan(motorcycleId: string, modalityId: string, planId: string | null, formData: FormData) {
  const { supabase } = await requireAdmin();
  if (!uuid.safeParse(motorcycleId).success || !uuid.safeParse(modalityId).success) redirect("/admin/planos");
  if (planId && !uuid.safeParse(planId).success) result(motorcycleId, "erro", "plano-dados");

  const { data: modality, error: modalityError } = await supabase.from("motorcycle_modalities")
    .select("id,kind").eq("id", modalityId).eq("motorcycle_id", motorcycleId).neq("kind", "sale").single();
  if (modalityError || !modality) result(motorcycleId, "erro", "modalidade");

  const input = (name: string) => fieldValue(formData, name);
  const rentToOwn = modality.kind === "rent_to_own";
  const parsed = planSchema.safeParse({
    name: fieldValue(formData, "name"),
    description: input("description"),
    payment_count: numberValue(formData, "payment_count"),
    frequency: fieldValue(formData, "frequency"),
    payment_amount: numberValue(formData, "payment_amount"),
    deposit: numberValue(formData, "deposit") ?? 0,
    initial_fee: numberValue(formData, "initial_fee") ?? 0,
    residual: rentToOwn ? numberValue(formData, "residual") ?? 0 : 0,
    minimum_weeks: numberValue(formData, "minimum_weeks") ?? 1,
    mileage_limit: numberValue(formData, "mileage_limit"),
    circulation_area: input("circulation_area"),
    included_services: linesValue(formData, "included_services"),
    owner_responsibilities: input("owner_responsibilities"),
    customer_responsibilities: input("customer_responsibilities"),
    acquisition_terms: rentToOwn ? input("acquisition_terms") : "",
    early_exit_terms: input("early_exit_terms"),
    conditions: input("conditions"),
    starts_at: input("starts_at") || null,
    ends_at: input("ends_at") || null,
    active: formData.has("active"),
  });
  if (!parsed.success) result(motorcycleId, "erro", "plano-dados");

  const values = {
    ...parsed.data,
    starts_at: parsed.data.starts_at ? `${parsed.data.starts_at}T00:00:00-03:00` : null,
    ends_at: parsed.data.ends_at ? `${parsed.data.ends_at}T23:59:59-03:00` : null,
  };

  const mutation = planId
    ? supabase.from("rental_plans").update(values).eq("id", planId).eq("modality_id", modalityId)
    : supabase.from("rental_plans").insert({ ...values, modality_id: modalityId });
  const { data, error } = await mutation.select("id").single();
  if (error || !data) result(motorcycleId, "erro", "plano-salvar");

  refreshPlans(motorcycleId);
  result(motorcycleId, "sucesso", "plano");
}
