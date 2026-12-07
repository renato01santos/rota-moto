import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { demoCompany, demoMotorcycles } from "./demo";
import type { CompanySettings, Motorcycle } from "./domain";
import { getSupabaseConfig } from "./supabase/config";

function getPublicClient() {
  const config = getSupabaseConfig();
  if (!config) return null;
  return createClient(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
}

export const getInventory = cache(async (): Promise<Motorcycle[]> => {
  const db = getPublicClient();
  if (!db) return demoMotorcycles;

  const result = await db.rpc("public_inventory");
  if (result.error || !Array.isArray(result.data)) {
    console.error("Falha ao carregar catálogo:", result.error?.code);
    throw new Error("Não foi possível carregar o catálogo.");
  }
  return result.data;
});

export async function getMotorcycle(slug: string) {
  return (await getInventory()).find((motorcycle) => motorcycle.slug === slug);
}

export const getCompanySettings = cache(async (): Promise<CompanySettings> => {
  const db = getPublicClient();
  if (!db) return demoCompany;
  const result = await db.rpc("public_company_settings");
  if (result.error) {
    console.error("Falha ao carregar configurações públicas:", result.error.code);
    throw new Error("Não foi possível carregar as informações da empresa.");
  }
  return result.data ?? demoCompany;
});
