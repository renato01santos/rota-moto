import type { Metadata } from "next";
import Link from "next/link";
import { SiteLegal } from "@/components/site/site-legal";
import { getCompanySettings } from "@/lib/inventory";

export const metadata: Metadata = { title: "Política de privacidade" };

export default async function Privacy() {
  const company = await getCompanySettings();

  return (
    <SiteLegal title="Política de privacidade" content={company.privacy_policy}>
      <p>Esta página descreve como a {company.name} utiliza os dados fornecidos nas solicitações de compra e locação.</p>
      <section>
        <h2>Dados da solicitação</h2>
        <p>O formulário pede dados de identificação, contato, endereço e informações necessárias à análise da modalidade selecionada. A equipe poderá solicitar documentos adicionais durante a análise.</p>
      </section>
      <section>
        <h2>Uso e conservação dos dados</h2>
        <p>Os dados são usados para registrar e analisar a proposta e entrar em contato quando você autoriza. A conservação depende da situação da proposta e das obrigações aplicáveis.</p>
      </section>
      <section>
        <h2>Seus direitos e canais de contato</h2>
        <p>Você pode solicitar acesso, correção ou exclusão de dados conforme a legislação aplicável. Consulte os canais da equipe na <Link href="/#contato">seção de contato</Link>.</p>
      </section>
    </SiteLegal>
  );
}
