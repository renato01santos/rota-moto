import { ArrowLeft, MessageCircle, Save } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { z } from 'zod';
import { requireAdmin } from '@/app/admin/auth';
import { dateLabel, modalityLabel, money, proposalStatuses, statusLabel, type ProposalStatus } from '@/components/admin/proposal-display';
import { AdminField, AdminNotice, AdminPageHeader } from '@/components/admin/ui';
import { closeExternalDeal, updateProposal } from './actions';

const termsFields = [
  ['motorcycle_name', 'Motocicleta'],
  ['motorcycle_model_year', 'Ano/modelo'],
  ['plan_name', 'Plano'],
  ['description', 'Descrição do plano'],
  ['sale_price', 'Valor original', 'money'],
  ['promotional_price', 'Valor promocional', 'money'],
  ['payment_terms', 'Condições de pagamento'],
  ['documentation_terms', 'Documentação'],
  ['transfer_terms', 'Despesas de transferência'],
  ['payment_amount', 'Valor por pagamento', 'money'],
  ['payment_count', 'Quantidade de pagamentos'],
  ['frequency', 'Periodicidade'],
  ['deposit', 'Caução reembolsável', 'money'],
  ['initial_fee', 'Taxa inicial', 'money'],
  ['initial_amount', 'Primeiro pagamento com taxas e caução', 'money'],
  ['total_rent', 'Total de aluguéis', 'money'],
  ['total_acquisition', 'Total de aquisição sem caução', 'money'],
  ['residual', 'Valor residual', 'money'],
  ['minimum_weeks', 'Prazo mínimo em semanas'],
  ['mileage_limit', 'Limite de quilometragem'],
  ['circulation_area', 'Área de circulação'],
  ['included_services', 'Serviços inclusos'],
  ['owner_responsibilities', 'Responsabilidades do locador'],
  ['customer_responsibilities', 'Responsabilidades do locatário'],
  ['acquisition_terms', 'Condições para aquisição'],
  ['early_exit_terms', 'Encerramento antecipado'],
  ['conditions', 'Condições gerais'],
] as const;

const customerFields = [
  ['full_name', 'Nome'],
  ['cpf', 'CPF'],
  ['birth_date', 'Data de nascimento', 'date'],
  ['phone', 'Telefone'],
  ['whatsapp', 'WhatsApp'],
  ['email', 'E-mail'],
  ['postal_code', 'CEP'],
  ['street', 'Logradouro'],
  ['street_number', 'Número'],
  ['complement', 'Complemento'],
  ['neighborhood', 'Bairro'],
  ['city', 'Cidade'],
  ['state', 'Estado'],
  ['profession', 'Profissão'],
  ['occupation', 'Ocupação atual'],
  ['purpose', 'Finalidade'],
  ['use_type', 'Tipo de uso'],
  ['monthly_income', 'Renda mensal', 'money'],
  ['has_cnh_a', 'Possui CNH A válida'],
] as const;

type DetailsField = readonly [key: string, label: string, format?: 'money' | 'date'];

function detailsFrom(
  snapshot: Record<string, unknown>,
  fields: readonly DetailsField[],
): [string, ReactNode][] {
  return fields.flatMap(([key, label, format]) => {
    const value = snapshot[key];
    if (value == null || value === '') return [];

    if (format === 'money' && (typeof value === 'number' || typeof value === 'string')) return [[label, money(value)]];
    if (format === 'date' && typeof value === 'string') return [[label, value.split('-').reverse().join('/')]];
    if (typeof value === 'boolean') return [[label, value ? 'Sim' : 'Não']];
    if (key === 'frequency') return [[label, value === 'monthly' ? 'Mensal' : 'Semanal']];
    if (key === 'use_type') return [[label, value === 'professional' ? 'Profissional' : 'Particular']];
    if (Array.isArray(value)) return [[label, value.join(', ')]];
    if (typeof value === 'string' || typeof value === 'number') return [[label, value]];
    return [];
  });
}

function Details({ fields }: { fields: [string, ReactNode][] }) {
  return (
    <dl className="adm-details">
      {fields.map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  );
}

function contactLink(snapshot: Record<string, unknown>, authorizedAt: string | null) {
  if (!authorizedAt || typeof snapshot.whatsapp !== 'string') return null;
  const digits = snapshot.whatsapp.replace(/\D/g, '');
  const international = digits.length === 10 || digits.length === 11 ? '55' + digits : digits;
  return /^[1-9]\d{10,14}$/.test(international) ? 'https://wa.me/' + international : null;
}

export default async function ProposalDetail({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ salvo?: string; erro?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const [{ id }, { salvo, erro }] = await Promise.all([params, searchParams]);
  if (!z.string().uuid().safeParse(id).success) notFound();

  const [{ data: proposal, error }, { data: history, error: historyError }] = await Promise.all([
    supabase.from('proposals')
      .select('id,protocol,kind,status,amount,created_at,terms_snapshot,customer_snapshot,internal_notes,reservation_at,privacy_accepted_at,contact_authorized_at,contracts(id,status,closing_channel,agreed_amount,starts_on)')
      .eq('id', id).maybeSingle(),
    supabase.from('proposal_status_history')
      .select('id,old_status,new_status,created_at,note')
      .eq('proposal_id', id).order('created_at', { ascending: false }),
  ]);

  if (error) return <AdminNotice variant="error">Não foi possível carregar a proposta.</AdminNotice>;
  if (!proposal) notFound();

  const terms = (proposal.terms_snapshot ?? {}) as Record<string, unknown>;
  const customer = (proposal.customer_snapshot ?? {}) as Record<string, unknown>;
  const status = proposal.status as ProposalStatus;
  const contact = contactLink(customer, proposal.contact_authorized_at);
  const contract = Array.isArray(proposal.contracts) ? proposal.contracts[0] : proposal.contracts;
  const canClose = !contract && !['converted','rejected','canceled'].includes(status);

  return (
    <div className="adm-stack">
      <div><Link href="/admin/propostas" className="adm-button-secondary"><ArrowLeft size={16} /> Voltar às propostas</Link></div>
      <AdminPageHeader title={proposal.protocol} description={'Solicitação recebida em ' + dateLabel(proposal.created_at)}>
        <span className="adm-badge" data-tone={proposalStatuses[status]?.tone}>{statusLabel(status)}</span>
        {contract && <Link className="adm-button-secondary" href={`/admin/contratacao?contrato=${contract.id}`}>Cadastro do contrato</Link>}
        {contact && <a className="adm-button-secondary" href={contact} target="_blank" rel="noreferrer"><MessageCircle size={16} /> Abrir WhatsApp</a>}
      </AdminPageHeader>

      {salvo === '1' && <AdminNotice variant="success">Proposta atualizada.</AdminNotice>}
      {salvo === 'fechado' && <AdminNotice variant="success">Negócio registrado. Os vencimentos foram gerados e a disponibilidade da moto foi atualizada.</AdminNotice>}
      {erro?.startsWith('fechamento') && <AdminNotice variant="error">{erro === 'fechamento_dados' ? 'Confira a data, o valor e a confirmação.' : 'Não foi possível registrar. Confira se a moto ainda está disponível e se a proposta já tem contrato.'}</AdminNotice>}
      {erro && !erro.startsWith('fechamento') && <AdminNotice variant="error">{erro === 'dados' ? 'Confira o status e o tamanho das observações.' : 'Não foi possível atualizar. Confira se a motocicleta ainda pode ser reservada e tente novamente.'}</AdminNotice>}

      <section className="adm-card adm-stack">
        <h2>Atendimento e fechamento</h2>
        {contract?.closing_channel ? <p>Negócio fechado {contract.closing_channel === 'whatsapp' ? 'pelo WhatsApp' : 'presencialmente'}. Valor acordado {money(contract.agreed_amount)}. Primeiro vencimento {String(contract.starts_on).split('-').reverse().join('/')}.</p> : <>
          <p>Combine pelo WhatsApp ou pessoalmente os documentos, a visita e as condições. Use as observações da proposta para registrar o andamento.</p>
          {contact && <a className="adm-link" href={contact} target="_blank" rel="noreferrer">Conversar com o cliente no WhatsApp</a>}
          {canClose && <details><summary>Registrar negócio fechado</summary>
            <form className="adm-stack py-3" action={closeExternalDeal.bind(null,id)}>
              <AdminField label="Onde o negócio foi fechado">
                <select name="channel" defaultValue="whatsapp"><option value="whatsapp">WhatsApp</option><option value="in_person">Presencialmente</option></select>
              </AdminField>
              <AdminField label={proposal.kind === 'sale' ? 'Valor acordado da venda (R$)' : 'Valor acordado por pagamento (R$)'}>
                <input name="amount" inputMode="decimal" defaultValue={Number(proposal.amount).toFixed(2).replace('.', ',')} required />
              </AdminField>
              <AdminField label="Data do primeiro vencimento"><input name="start" type="date" required /></AdminField>
              {proposal.kind !== 'sale' && <p className="adm-muted">As parcelas seguem a quantidade e a frequência da proposta.</p>}
              <label className="adm-check"><input name="agreed" type="checkbox" required /> Confirmo que fechei o negócio com o cliente. O registro vai gerar os vencimentos e atualizar a disponibilidade da moto.</label>
              <button className="adm-button">Confirmar fechamento</button>
            </form>
          </details>}
        </>}
      </section>

      <div className="adm-columns">
        <section className="adm-card adm-stack">
          <h2>Acompanhamento</h2>
          {proposal.reservation_at && <p className="adm-small adm-muted">Motocicleta reservada desde {dateLabel(proposal.reservation_at)}.</p>}
          {status === 'converted' ? (
            <p className="adm-muted adm-small">Proposta convertida em contrato.</p>
          ) : (
            <form className="adm-stack" action={updateProposal.bind(null, id)}>
              <AdminField label="Status">
                <select name="status" defaultValue={status}>
                  {Object.entries(proposalStatuses).filter(([key]) => key !== 'converted').map(([key, value]) => (
                    <option key={key} value={key}>{value.label}</option>
                  ))}
                </select>
              </AdminField>
              <AdminField label="Observações internas"><textarea name="notes" rows={5} maxLength={4000} defaultValue={proposal.internal_notes ?? ''} /></AdminField>
              <label className="adm-check">
                <input name="reserve" type="checkbox" defaultChecked={Boolean(proposal.reservation_at)} />
                <span>Reservar motocicleta para esta proposta</span>
              </label>
              <div><button className="adm-button" type="submit"><Save size={16} /> Salvar atualização</button></div>
            </form>
          )}
        </section>

        <section className="adm-card adm-stack">
          <h2>Histórico</h2>
          {historyError ? <AdminNotice variant="error">Não foi possível carregar o histórico.</AdminNotice> : (
            <ul className="adm-history">
              {(history ?? []).map((entry) => (
                <li key={entry.id}>
                  <strong>{entry.old_status && entry.old_status !== entry.new_status && statusLabel(entry.old_status) + ' → '}{statusLabel(entry.new_status)}</strong>
                  <time dateTime={entry.created_at} className="adm-muted adm-small">{dateLabel(entry.created_at)}</time>
                  {entry.note && <p className="adm-small">{entry.note}</p>}
                </li>
              ))}
              {!history?.length && <li className="adm-muted adm-small">Nenhum registro disponível.</li>}
            </ul>
          )}
        </section>

        <section className="adm-card adm-stack">
          <h2>Condições da solicitação</h2>
          <p className="adm-muted adm-small">Preços e condições guardados no momento do envio.</p>
          <Details fields={[['Modalidade', modalityLabel(proposal.kind)], ['Valor da proposta', money(proposal.amount)], ...detailsFrom(terms, termsFields)]} />
        </section>

        <section className="adm-card adm-stack">
          <h2>Dados informados pelo cliente</h2>
          <Details fields={[
            ...detailsFrom(customer, customerFields),
            ['Ciência da política de privacidade', proposal.privacy_accepted_at ? dateLabel(proposal.privacy_accepted_at) : '—'],
            ['Contato autorizado', proposal.contact_authorized_at ? dateLabel(proposal.contact_authorized_at) : '—'],
          ]} />
        </section>
      </div>
    </div>
  );
}
