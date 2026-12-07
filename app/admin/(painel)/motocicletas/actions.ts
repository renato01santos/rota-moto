"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/app/admin/auth";
import {
  fieldValue,
  imageBucket,
  imageFormats,
  imageMaxBytes,
  linesValue,
  monetaryMax,
  numberValue,
  publicSlug,
  states,
} from "./data";

const basePath = "/admin/motocicletas";
const fleetStatuses = ["available", "reserved", "rented", "sold", "maintenance", "unavailable"] as const;
const amount = z.number().min(0).max(monetaryMax).multipleOf(0.01).nullable();
const optionalText = z.string().max(2_000).nullable();
const shortText = z.string().max(120);

const motorcycleSchema = z.object({
  slug: z.string().min(3).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  fleet_code: z.string().min(1).max(40),
  brand: z.string().min(1).max(80),
  model: z.string().min(1).max(100),
  version: shortText,
  manufacture_year: z.number().int().min(1900).max(2200),
  model_year: z.number().int().min(1900).max(2200),
  mileage: z.number().int().min(0).max(9_999_999),
  displacement: z.number().int().min(1).max(9_999),
  fuel: shortText,
  color: shortText,
  condition: shortText,
  city: z.string().min(1).max(100),
  state: z.enum(states),
  description: z.string().max(5_000),
  benefits: z.array(z.string().max(160)).max(30),
  status: z.enum(fleetStatuses),
  plate: z.string().max(12).nullable(),
  renavam: z.string().max(20).nullable(),
  chassis: z.string().max(25).nullable(),
  acquisition_date: z.string().date().nullable(),
  acquisition_cost: amount,
  asset_value: amount,
  fipe_value: amount,
  preparation_cost: amount,
  documentation_status: optionalText,
  insurance_info: optionalText,
  tracker_info: optionalText,
  notes: optionalText,
}).refine((values) => values.model_year >= values.manufacture_year);

function result(path: string, kind: "erro" | "sucesso", code: string): never {
  redirect(`${path}?${kind}=${code}`);
}

function refreshFleet() {
  revalidatePath("/");
  revalidatePath("/catalogo");
  revalidatePath("/catalogo/[slug]", "page");
  revalidatePath(basePath);
  revalidatePath("/admin/planos");
}

export async function saveMotorcycle(id: string | null, formData: FormData) {
  const { supabase } = await requireAdmin();
  if (id !== null && !z.string().uuid().safeParse(id).success) redirect(basePath);
  const target = id ? `${basePath}/${id}` : `${basePath}/nova`;
  const input = (name: string) => fieldValue(formData, name);
  const optional = (name: string) => input(name) || null;
  const vehicleSlug = publicSlug(`${input("brand")}-${input("model")}-${input("model_year")}`)
    .slice(0, 78).replace(/-+$/, "");
  const fleetSlug = publicSlug(input("fleet_code")) || "frota";
  const parsed = motorcycleSchema.safeParse({
    slug: input("slug") || `${vehicleSlug}-${fleetSlug}`,
    fleet_code: input("fleet_code"),
    brand: input("brand"),
    model: input("model"),
    version: input("version"),
    manufacture_year: numberValue(formData, "manufacture_year"),
    model_year: numberValue(formData, "model_year"),
    mileage: numberValue(formData, "mileage"),
    displacement: numberValue(formData, "displacement"),
    fuel: input("fuel") || "Flex",
    color: input("color"),
    condition: input("condition"),
    city: input("city"),
    state: input("state"),
    description: input("description"),
    benefits: linesValue(formData, "benefits"),
    status: input("status"),
    plate: optional("plate")?.toUpperCase() ?? null,
    renavam: optional("renavam"),
    chassis: optional("chassis")?.toUpperCase() ?? null,
    acquisition_date: optional("acquisition_date"),
    acquisition_cost: numberValue(formData, "acquisition_cost"),
    asset_value: numberValue(formData, "asset_value"),
    fipe_value: numberValue(formData, "fipe_value"),
    preparation_cost: numberValue(formData, "preparation_cost"),
    documentation_status: optional("documentation_status"),
    insurance_info: optional("insurance_info"),
    tracker_info: optional("tracker_info"),
    notes: optional("notes"),
  });

  if (!parsed.success) result(target, "erro", "dados");
  const mutation = id
    ? supabase.from("motorcycles").update(parsed.data).eq("id", id)
    : supabase.from("motorcycles").insert(parsed.data);
  const { data, error } = await mutation.select("id").single();
  if (error || !data) {
    if (error?.message === "vehicle_has_reservation") result(target, "erro", "reservada");
    result(target, "erro", error?.code === "23505" ? "duplicado" : "salvar");
  }

  refreshFleet();
  result(`${basePath}/${data.id}`, "sucesso", id ? "atualizada" : "criada");
}

export async function setMotorcyclePublication(id: string, published: boolean) {
  const { supabase } = await requireAdmin();
  if (!z.string().uuid().safeParse(id).success) redirect(basePath);
  const target = `${basePath}/${id}`;
  const { data, error } = await supabase.from("motorcycles")
    .update({ published }).eq("id", id).is("archived_at", null).select("id").single();
  if (error || !data) result(target, "erro", "publicacao");
  refreshFleet();
  result(target, "sucesso", published ? "publicada" : "despublicada");
}

export async function setMotorcycleArchive(id: string, archived: boolean) {
  const { supabase } = await requireAdmin();
  if (!z.string().uuid().safeParse(id).success) redirect(basePath);
  const target = `${basePath}/${id}`;
  const mutation = supabase.from("motorcycles")
    .update({ archived_at: archived ? new Date().toISOString() : null, published: false })
    .eq("id", id);
  const update = archived ? mutation.is("archived_at", null) : mutation.not("archived_at", "is", null);
  const { data, error } = await update.select("id").single();
  if (error || !data) {
    result(target, "erro", error?.message === "vehicle_has_reservation" ? "reservada" : "arquivamento");
  }
  refreshFleet();
  result(target, "sucesso", archived ? "arquivada" : "restaurada");
}

function externalPhotoUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

const photoDetails = z.object({
  alt: z.string().min(1).max(160),
  position: z.number().int().min(0).max(999),
  illustrative: z.boolean(),
});

export async function saveMotorcycleImage(id: string, imageId: string | null, formData: FormData) {
  const { supabase } = await requireAdmin();
  if (!z.string().uuid().safeParse(id).success) redirect(basePath);
  const target = `${basePath}/${id}`;
  const parsed = photoDetails.safeParse({
    alt: fieldValue(formData, "alt"),
    position: numberValue(formData, "position"),
    illustrative: formData.has("illustrative"),
  });
  if (!parsed.success) result(target, "erro", "foto-dados");

  if (imageId) {
    if (!z.string().uuid().safeParse(imageId).success) result(target, "erro", "foto-dados");
    const { data, error } = await supabase.from("motorcycle_images")
      .update(parsed.data).eq("id", imageId).eq("motorcycle_id", id).select("id").single();
    if (error || !data) result(target, "erro", "foto-salvar");
    refreshFleet();
    result(target, "sucesso", "foto-salva");
  }

  const file = formData.get("file");
  const photoUrl = fieldValue(formData, "url");
  let uploadPath: string | undefined;
  let url = externalPhotoUrl(photoUrl);

  if (file instanceof File && file.size > 0) {
    if (photoUrl) result(target, "erro", "foto-origem");
    const extension = imageFormats[file.type as keyof typeof imageFormats];
    if (!extension || file.size > imageMaxBytes) result(target, "erro", "foto-arquivo");
    uploadPath = `${id}/${randomUUID()}.${extension}`;
    const { error } = await supabase.storage.from(imageBucket).upload(uploadPath, file, {
      contentType: file.type,
      upsert: false,
    });
    if (error) result(target, "erro", "foto-upload");
    url = supabase.storage.from(imageBucket).getPublicUrl(uploadPath).data.publicUrl;
  }

  if (!url || url.length > 2_048) result(target, "erro", "foto-origem");
  const { error } = await supabase.from("motorcycle_images").insert({
    ...parsed.data,
    motorcycle_id: id,
    url,
  });

  if (error) {
    if (uploadPath) await supabase.storage.from(imageBucket).remove([uploadPath]);
    result(target, "erro", "foto-salvar");
  }

  refreshFleet();
  result(target, "sucesso", "foto-salva");
}

export async function removeMotorcycleImage(id: string, imageId: string) {
  const { supabase } = await requireAdmin();
  if (!z.string().uuid().safeParse(id).success) redirect(basePath);
  const target = `${basePath}/${id}`;
  if (!z.string().uuid().safeParse(imageId).success) result(target, "erro", "foto-dados");
  const { data: image, error } = await supabase.from("motorcycle_images")
    .delete().eq("id", imageId).eq("motorcycle_id", id).select("url").single();

  if (error || !image) result(target, "erro", "foto-remover");

  const directory = supabase.storage.from(imageBucket).getPublicUrl(`${id}/`).data.publicUrl;
  if (image.url.startsWith(directory)) {
    const filename = image.url.slice(directory.length);
    if (/^[0-9a-f-]{36}\.(?:jpg|png|webp|avif)$/.test(filename)) {
      const { error: storageError } = await supabase.storage.from(imageBucket).remove([`${id}/${filename}`]);
      if (storageError) {
        refreshFleet();
        result(target, "erro", "foto-armazenamento");
      }
    }
  }

  refreshFleet();
  result(target, "sucesso", "foto-removida");
}
