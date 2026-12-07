import { z } from "zod";

const cpfPattern = /^(?:\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/;
const phonePattern = /^(?:\+?[\d ()-]+)$/;
export const brazilianStates = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG",
  "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
] as const;

export function onlyDigits(value: string) {
  return value.replace(/\D/g, "");
}

export function isValidCpf(value: string) {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

  const calculateDigit = (prefixLength: number) => {
    const sum = [...cpf.slice(0, prefixLength)].reduce(
      (total, digit, index) => total + Number(digit) * (prefixLength + 1 - index),
      0,
    );
    return ((sum * 10) % 11) % 10;
  };

  return calculateDigit(9) === Number(cpf[9]) && calculateDigit(10) === Number(cpf[10]);
}

function isValidPhone(value: string) {
  if (!phonePattern.test(value)) return false;
  const digits = onlyDigits(value);
  return /^(?:55)?[1-9]\d[2-9]\d{7,8}$/.test(digits);
}

function textField(label: string, maximum: number, minimum = 1) {
  return z.string().trim().min(minimum, label).max(maximum, `Use até ${maximum} caracteres.`);
}

const phone = z.string().trim().max(24).refine(isValidPhone, "Informe um telefone com DDD válido.");

export const proposalCustomerSchema = z.object({
  full_name: textField("Informe seu nome completo.", 150, 3).refine(
    (value) => /\S\s+\S/.test(value), "Informe nome e sobrenome.",
  ),
  cpf: z.string().trim().refine((value) => cpfPattern.test(value) && isValidCpf(value), "Informe um CPF válido."),
  birth_date: z.iso.date("Informe uma data de nascimento válida.").refine((value) => {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
    return value >= "1900-01-01" && value < today;
  }, "Informe uma data de nascimento válida."),
  phone,
  whatsapp: phone,
  email: z.string().trim().toLowerCase().max(254).pipe(z.email("Informe um e-mail válido.")),
  postal_code: z.string().trim().regex(/^\d{5}-?\d{3}$/, "Informe um CEP válido."),
  street: textField("Informe o logradouro.", 180),
  street_number: textField("Informe o número.", 30),
  complement: z.string().trim().max(120, "Use até 120 caracteres.").nullish(),
  neighborhood: textField("Informe o bairro.", 120),
  city: textField("Informe a cidade.", 120),
  state: z.string().refine((value) => brazilianStates.some((state) => state === value), "Selecione a UF."),
  profession: textField("Informe sua profissão.", 120),
  occupation: textField("Informe a ocupação atual.", 120),
  purpose: textField("Informe a finalidade de uso.", 500),
  use_type: z.enum(["personal", "professional"], { error: "Selecione um tipo de uso." }),
  monthly_income: z.number().min(0, "Informe um valor igual ou maior que zero.").max(9_999_999).nullish(),
  has_cnh_a: z.boolean({ error: "Informe se você possui CNH A válida." }),
  privacy_accepted: z.boolean().refine((value) => value, "Confirme a ciência da Política de Privacidade."),
  contact_authorized: z.boolean().refine((value) => value, "Autorize o contato sobre a solicitação."),
});

export const proposalRequestSchema = z.object({
  motorcycleId: z.uuid(),
  kind: z.enum(["sale", "rental", "rent_to_own"]),
  planId: z.uuid().nullish(),
  submissionId: z.uuid().optional(),
  termsVersion: z.string().regex(/^[a-f0-9]{32}(?::[a-f0-9]{32})?$/, "Atualize a oferta para continuar."),
  customer: proposalCustomerSchema,
}).refine(({ kind, planId }) => kind === "sale" ? !planId : Boolean(planId), {
  path: ["planId"],
  message: "Selecione o plano desejado.",
});

export type ProposalCustomer = z.infer<typeof proposalCustomerSchema>;
