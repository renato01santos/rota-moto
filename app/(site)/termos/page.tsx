import type { Metadata } from "next";
import { SiteLegal } from "@/components/site/site-legal";
import { getCompanySettings } from "@/lib/inventory";

export const metadata: Metadata = { title: "Termos de utilização" };

export default async function Terms() {
  const company = await getCompanySettings();

  return (
    <SiteLegal title="Termos de utilização" content={company.terms_of_use}>
      <p>O catálogo da {company.name} apresenta motocicletas, modalidades, preços e condições para consulta.</p>
      <section>
        <h2>Simulações e manifestação de interesse</h2>
        <p>O simulador apresenta valores conforme o plano selecionado. A manifestação de interesse gera um protocolo para análise e atendimento, sem cobrança ou contratação automática.</p>
      </section>
      <section>
        <h2>Seleção e disponibilidade</h2>
        <p>A contratação depende da disponibilidade do veículo, da análise da solicitação e da confirmação das condições entre as partes.</p>
      </section>
      <section>
        <h2>Opção de compra</h2>
        <p>A transferência de propriedade depende do cumprimento das condições contratuais e do exercício da opção de compra ao final do plano.</p>
      </section>
    </SiteLegal>
  );
}
