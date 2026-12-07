export const motorcycleStates = {
  available: "Disponível",
  reserved: "Reservada",
  rented: "Alugada",
  sold: "Vendida",
  maintenance: "Em manutenção",
  unavailable: "Indisponível",
} as const;

export type MotorcycleState = keyof typeof motorcycleStates;

export interface AdminMotorcycle {
  id: string;
  slug: string;
  fleet_code: string;
  brand: string;
  model: string;
  version: string;
  manufacture_year: number;
  model_year: number;
  mileage: number;
  displacement: number;
  fuel: string;
  color: string;
  condition: string;
  city: string;
  state: string;
  description: string;
  benefits: string[];
  status: MotorcycleState;
  published: boolean;
  archived_at: string | null;
  plate: string | null;
  renavam: string | null;
  chassis: string | null;
  acquisition_date: string | null;
  acquisition_cost: number | null;
  asset_value: number | null;
  fipe_value: number | null;
  preparation_cost: number | null;
  documentation_status: string | null;
  insurance_info: string | null;
  tracker_info: string | null;
  notes: string | null;
}

export interface AdminMotorcycleImage {
  id: string;
  url: string;
  alt: string;
  position: number;
  illustrative: boolean;
}

export const states = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS",
  "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC",
  "SP", "SE", "TO",
] as const;

export const monetaryMax = 9_999_999_999.99;

export const imageBucket = "motorcycle-images";
export const imageMaxBytes = 4 * 1024 * 1024;

export const imageFormats = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
} as const;

export function fieldValue(data: FormData, name: string) {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export function numberValue(data: FormData, name: string) {
  const value = fieldValue(data, name);
  return value === "" ? null : Number(value);
}

export function linesValue(data: FormData, name: string) {
  return fieldValue(data, name).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

export function publicSlug(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
