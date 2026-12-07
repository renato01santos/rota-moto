export const proposalStatuses = {
  new: { label: 'Nova proposta', tone: 'blue' },
  in_review: { label: 'Em análise', tone: 'amber' },
  awaiting_documents: { label: 'Aguardando documentação', tone: 'amber' },
  approved: { label: 'Aprovada', tone: 'green' },
  rejected: { label: 'Reprovada', tone: 'red' },
  awaiting_signature: { label: 'Aguardando assinatura', tone: 'blue' },
  converted: { label: 'Convertida em contrato', tone: 'green' },
  canceled: { label: 'Cancelada', tone: 'red' },
} as const;

export type ProposalStatus = keyof typeof proposalStatuses;

export function isProposalStatus(value: string): value is ProposalStatus {
  return Object.hasOwn(proposalStatuses, value);
}

const modalityNames: Record<string, string> = {
  sale: 'Compra à vista',
  rental: 'Locação tradicional',
  rent_to_own: 'Locação com opção de compra',
};

export function modalityLabel(value: string) {
  return Object.hasOwn(modalityNames, value) ? modalityNames[value] : '—';
}

export function statusLabel(value: string) {
  return isProposalStatus(value) ? proposalStatuses[value].label : '—';
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const dateTime = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

export function money(value: number | string) {
  return brl.format(Number(value));
}

export function dateLabel(value: string) {
  return dateTime.format(new Date(value));
}
