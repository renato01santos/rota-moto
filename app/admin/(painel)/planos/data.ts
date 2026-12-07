export const modalityLabels = {
  sale: "Compra à vista",
  rental: "Locação tradicional",
  rent_to_own: "Locação com opção de compra",
} as const;

export type ModalityKind = keyof typeof modalityLabels;
export const maximumPayments = 1000;

export type PlanFrequency = "weekly" | "monthly";

export interface AdminModality {
  id: string;
  kind: ModalityKind;
  enabled: boolean;
  sale_price: number | null;
  promotional_price: number | null;
  payment_terms: string;
  documentation_terms: string;
  transfer_terms: string;
}

export interface AdminPlan {
  id: string;
  modality_id: string;
  name: string;
  description: string;
  payment_count: number;
  frequency: PlanFrequency;
  payment_amount: number;
  deposit: number;
  initial_fee: number;
  residual: number;
  minimum_weeks: number;
  mileage_limit: number | null;
  circulation_area: string;
  included_services: string[];
  owner_responsibilities: string;
  customer_responsibilities: string;
  acquisition_terms: string;
  early_exit_terms: string;
  conditions: string;
  starts_at: string | null;
  ends_at: string | null;
  active: boolean;
}

const planMoney = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const planCalendar = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Belem", dateStyle: "short" });

export function priceText(amount: number) {
  return planMoney.format(amount);
}

export function marabaDate(timestamp: string | null | undefined) {
  return timestamp ? planCalendar.format(new Date(timestamp)) : "";
}
