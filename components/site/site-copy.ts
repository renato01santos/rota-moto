import type { CompanySettings, ModalityKind } from "@/lib/domain";

export const commercialOptions = [
  {
    kind: "sale",
    title: "Compra à vista",
    description: "Escolha a sua moto e consulte as condições para fechar a compra.",
    action: "Ver opções de compra",
  },
  {
    kind: "rental",
    title: "Locação tradicional",
    description: "Pilote com pagamentos semanais e escolha o período ideal para a sua rotina.",
    action: "Ver planos de locação",
  },
  {
    kind: "rent_to_own",
    title: "Locação com opção de compra",
    description: "Use a moto durante o plano e exerça a opção de compra conforme o contrato.",
    action: "Ver planos com opção de compra",
  },
] satisfies { kind: ModalityKind; title: string; description: string; action: string }[];

export function companyLocation(company: CompanySettings) {
  return [company.city, company.state].filter(Boolean).join(" / ");
}

