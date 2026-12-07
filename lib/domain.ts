export type ModalityKind = "sale" | "rental" | "rent_to_own";
export type MotorcycleStatus = "available" | "reserved" | "rented" | "sold" | "maintenance" | "unavailable";

export interface MotorcycleImage {
  id: string;
  url: string;
  alt: string;
  position: number;
  illustrative: boolean;
}

export interface RentalPlan {
  id: string;
  terms_version?: string;
  name: string;
  description: string | null;
  payment_count: number;
  frequency: "weekly" | "monthly";
  payment_amount: number;
  deposit: number;
  initial_fee: number;
  residual: number;
  minimum_weeks: number | null;
  mileage_limit: number | null;
  circulation_area: string | null;
  included_services: string[];
  owner_responsibilities: string | null;
  customer_responsibilities: string | null;
  acquisition_terms: string | null;
  early_exit_terms: string | null;
  conditions: string | null;
  starts_at: string | null;
  ends_at: string | null;
  active: boolean;
}

export interface MotorcycleModality {
  id: string;
  terms_version?: string;
  kind: ModalityKind;
  enabled: boolean;
  sale_price: number | null;
  promotional_price: number | null;
  payment_terms: string | null;
  documentation_terms: string | null;
  transfer_terms: string | null;
  plans: RentalPlan[];
}

export interface Motorcycle {
  id: string;
  slug: string;
  brand: string;
  model: string;
  version: string | null;
  manufacture_year: number;
  model_year: number;
  mileage: number;
  displacement: number | null;
  fuel: string | null;
  color: string | null;
  condition: string | null;
  city: string;
  state: string;
  description: string | null;
  benefits: string[];
  status: MotorcycleStatus;
  images: MotorcycleImage[];
  modalities: MotorcycleModality[];
}

export interface CompanySettings {
  name: string;
  logo_url: string | null;
  accent_color: string;
  primary_color: string;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  city: string;
  state: string;
  address: string | null;
  privacy_policy: string | null;
  terms_of_use: string | null;
  retention_days: number;
}

export const modalityLabels = {
  sale: "Compra à vista",
  rental: "Locação tradicional",
  rent_to_own: "Locação com opção de compra",
} satisfies Record<ModalityKind, string>;

export const motorcycleStatusLabels = {
  available: "Disponível",
  reserved: "Reservada",
  rented: "Alugada",
  sold: "Vendida",
  maintenance: "Em manutenção",
  unavailable: "Indisponível",
} satisfies Record<MotorcycleStatus, string>;

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const numberFormat = new Intl.NumberFormat("pt-BR");

export function formatMoney(amount: number) {
  return currency.format(amount);
}

export function formatNumber(value: number) {
  return numberFormat.format(value);
}

export function calculatePlan(plan: Pick<RentalPlan, "payment_amount" | "payment_count" | "frequency" | "deposit" | "initial_fee" | "residual">) {
  const payment = Math.round(plan.payment_amount * 100);
  const deposit = Math.round(plan.deposit * 100);
  const fee = Math.round(plan.initial_fee * 100);
  const residual = Math.round(plan.residual * 100);
  const totalRent = payment * plan.payment_count;
  const annual = payment * (plan.frequency === "weekly" ? 52 : 12);

  return {
    weekly: annual / 52 / 100,
    daily: annual / 52 / 7 / 100,
    monthly: annual / 12 / 100,
    firstPayment: payment / 100,
    initial: (payment + fee + deposit) / 100,
    totalRent: totalRent / 100,
    residual: residual / 100,
    acquisitionTotal: (totalRent + fee + residual) / 100,
    nonRefundableInitial: (payment + fee) / 100,
  };
}

export function formatWhatsApp(number: string | null | undefined) {
  const digits = number?.replace(/\D/g, "");
  if (!digits || digits.length < 10 || digits.length > 15) return null;
  const international = digits.length <= 11 ? `55${digits}` : digits;
  return `https://wa.me/${international}`;
}
