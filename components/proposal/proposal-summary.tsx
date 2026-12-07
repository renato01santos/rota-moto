import Image from "next/image";
import { MapPin } from "lucide-react";
import {
  calculatePlan,
  formatMoney,
  modalityLabels,
  type Motorcycle,
  type MotorcycleModality,
  type RentalPlan,
} from "@/lib/domain";

export type ProposalSelection = {
  motorcycle: Motorcycle;
  modality: MotorcycleModality;
  plan?: RentalPlan;
};

export function ProposalSummary({ motorcycle, modality, plan }: ProposalSelection) {
  const image = motorcycle.images[0];
  const salePrice = modality.promotional_price ?? modality.sale_price;
  const amount = plan ? plan.payment_amount : salePrice;
  const interval = plan?.frequency === "monthly" ? "por mês" : "por semana";

  return (
    <aside className="proposal-card proposal-summary" aria-label="Resumo da seleção">
      {image && (
        <figure className="proposal-photo">
          <Image src={image.url} alt={image.alt} fill sizes="(max-width: 780px) 100vw, 360px" unoptimized />
          {image.illustrative && <figcaption>Imagem ilustrativa</figcaption>}
        </figure>
      )}
      <div className="proposal-summary-body">
        <p className="proposal-eyebrow">Sua seleção</p>
        <h2>{motorcycle.brand} {motorcycle.model}</h2>
        <p className="proposal-location">
          <MapPin size={16} aria-hidden />
          {motorcycle.city}/{motorcycle.state} · {motorcycle.model_year}
        </p>
        <dl className="proposal-summary-details">
          <div><dt>Modalidade</dt><dd>{modalityLabels[modality.kind]}</dd></div>
          {plan && <div><dt>Plano</dt><dd>{plan.name}</dd></div>}
          {amount !== null && (
            <div className="proposal-summary-price">
              <dt>{plan ? "Valor do pagamento" : "Valor à vista"}</dt>
              <dd>{formatMoney(amount)} {plan && <small>{interval}</small>}</dd>
            </div>
          )}
        </dl>
      </div>
    </aside>
  );
}

export function CommercialSummary({ motorcycle, modality, plan }: ProposalSelection) {
  const totals = plan ? calculatePlan(plan) : undefined;
  const purchasePrice = modality.promotional_price ?? modality.sale_price;
  const terms = plan
    ? [
        ["Condições gerais", plan.conditions],
        ["Área de circulação", plan.circulation_area],
        ["Serviços inclusos", plan.included_services?.join(", ")],
        ["Responsabilidades do locador", plan.owner_responsibilities],
        ["Responsabilidades do locatário", plan.customer_responsibilities],
        ["Condições para aquisição", modality.kind === "rent_to_own"
          ? plan.acquisition_terms || "A transferência da propriedade depende do cumprimento das condições contratuais e do exercício da opção de compra."
          : null],
        ["Encerramento antecipado", plan.early_exit_terms],
      ]
    : [
        ["Pagamento", modality.payment_terms],
        ["Documentação", modality.documentation_terms],
        ["Transferência", modality.transfer_terms],
      ];

  return (
    <>
      <dl className="proposal-commercial">
        <div><dt>Motocicleta</dt><dd>{motorcycle.brand} {motorcycle.model} · {motorcycle.model_year}</dd></div>
        <div><dt>Modalidade</dt><dd>{modalityLabels[modality.kind]}</dd></div>
        {plan && totals ? (
          <>
            <div><dt>Plano</dt><dd>{plan.name}</dd></div>
            <div>
              <dt>Frequência de pagamento</dt>
              <dd>{plan.frequency === "weekly" ? "Semanal" : "Mensal"}</dd>
            </div>
            <div><dt>Primeiro pagamento</dt><dd>{formatMoney(totals.firstPayment)}</dd></div>
            <div><dt>Caução reembolsável</dt><dd>{formatMoney(plan.deposit)}</dd></div>
            {plan.initial_fee > 0 && <div><dt>Taxa inicial</dt><dd>{formatMoney(plan.initial_fee)}</dd></div>}
            <div><dt>Valor inicial necessário</dt><dd>{formatMoney(totals.initial)}</dd></div>
            {plan.minimum_weeks != null && <div><dt>Prazo mínimo</dt><dd>{plan.minimum_weeks} {plan.minimum_weeks === 1 ? "semana" : "semanas"}</dd></div>}
            {plan.mileage_limit != null && <div><dt>Limite de quilometragem</dt><dd>{plan.mileage_limit.toLocaleString("pt-BR")} km</dd></div>}
            {modality.kind === "rent_to_own" && (
              <>
                <div><dt>Número de pagamentos</dt><dd>{plan.payment_count}</dd></div>
                <div><dt>Total de aluguéis</dt><dd>{formatMoney(totals.totalRent)}</dd></div>
                <div><dt>Valor residual da opção</dt><dd>{formatMoney(totals.residual)}</dd></div>
                <div><dt>Total para aquisição, sem caução</dt><dd>{formatMoney(totals.acquisitionTotal)}</dd></div>
              </>
            )}
          </>
        ) : purchasePrice !== null && (
          <div><dt>Valor à vista</dt><dd>{formatMoney(purchasePrice)}</dd></div>
        )}
      </dl>
      {terms.some(([, value]) => Boolean(value)) && (
        <dl className="proposal-terms">
          {terms.map(([label, value]) => value && (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
      )}
    </>
  );
}
