import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ClipboardList } from "lucide-react";
import { ProposalForm } from "@/components/proposal/proposal-form";
import { getMotorcycle } from "@/lib/inventory";
import { isProposalConfigured, isSupabaseConfigured } from "@/lib/supabase/config";
import "./proposal.css";

export const metadata: Metadata = {
  title: "Manifestação de interesse",
};

type ProposalPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ProposalPage({ searchParams }: ProposalPageProps) {
  const { moto, modalidade, plano } = await searchParams;
  const motorcycle = typeof moto === "string" ? await getMotorcycle(moto) : undefined;
  const modality = motorcycle?.modalities.find(
    (option) => option.kind === modalidade && option.enabled,
  );
  const plan = modality?.kind !== "sale" && typeof plano === "string"
    ? modality?.plans.find((option) => option.id === plano)
    : undefined;

  const backToDetails = motorcycle ? `/catalogo/${motorcycle.slug}` : "/catalogo";
  const selectionAvailable = motorcycle?.status === "available" &&
    modality && (modality.kind === "sale"
      ? (modality.promotional_price ?? modality.sale_price) !== null
      : Boolean(plan));

  return (
    <div className="proposal-shell">
      <Link href={backToDetails} className="proposal-back">
        <ArrowLeft size={16} aria-hidden />
        {motorcycle ? "Voltar aos detalhes" : "Voltar ao catálogo"}
      </Link>
      {motorcycle && modality && selectionAvailable ? (
        <>
          <header className="proposal-heading">
            <p className="proposal-eyebrow">Proposta comercial</p>
            <h1>Manifeste seu interesse</h1>
            <p>Confira a proposta e envie seus dados para nossa equipe analisar a solicitação.</p>
          </header>
          <ProposalForm
            key={[modality.id, modality.terms_version, plan?.id, plan?.terms_version].join(":")}
            motorcycle={motorcycle}
            modality={modality}
            plan={plan}
            canSubmit={isProposalConfigured()}
            isDemo={!isSupabaseConfigured()}
          />
        </>
      ) : (
        <section className="proposal-card proposal-unavailable">
          <span className="proposal-card-icon"><ClipboardList size={22} aria-hidden /></span>
          <h1>Escolha uma moto e uma modalidade</h1>
          <p>A seleção pode ter mudado. Consulte as opções disponíveis para continuar.</p>
          <Link href={backToDetails} className="proposal-primary">
            {motorcycle ? "Ver planos disponíveis" : "Ver motocicletas"}
            <ArrowRight size={17} aria-hidden />
          </Link>
        </section>
      )}
    </div>
  );
}
