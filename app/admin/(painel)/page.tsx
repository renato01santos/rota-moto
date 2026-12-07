import { ArrowUpRight, Bike, ClipboardList, Clock3, Gauge, Plus } from 'lucide-react';
import Link from 'next/link';
import { DashboardChart } from '@/components/admin/dashboard-chart';
import { dateLabel, proposalStatuses, type ProposalStatus } from '@/components/admin/proposal-display';
import { AdminNotice, AdminPageHeader } from '@/components/admin/ui';
import { requireAdmin } from '../auth';

const fleetStatuses = [
  ['available', 'Disponíveis'],
  ['rented', 'Alugadas'],
  ['reserved', 'Reservadas'],
  ['sold', 'Vendidas'],
  ['maintenance', 'Em manutenção'],
  ['unavailable', 'Indisponíveis'],
] as const;

const proposalKinds = [
  ['sale', 'À vista'],
  ['rental', 'Locação'],
  ['rent_to_own', 'Opção de compra'],
] as const;

const percent = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });

export default async function AdminDashboard() {
  const { supabase } = await requireAdmin();
  const fleetCount = (status?: string) => {
    const request = supabase.from('motorcycles').select('id', { count: 'exact', head: true }).is('archived_at', null);
    return status ? request.eq('status', status) : request;
  };
  const proposalCount = (kind?: string) => {
    const request = supabase.from('proposals').select('id', { count: 'exact', head: true });
    return kind ? request.eq('kind', kind) : request;
  };

  const [fleet, total, pending, conversion, recent, vehicleBreakdown, proposalBreakdown] = await Promise.all([
    fleetCount(),
    proposalCount(),
    supabase.from('proposals').select('id', { count: 'exact', head: true }).in('status', ['new', 'in_review', 'awaiting_documents', 'awaiting_signature']),
    supabase.from('proposals').select('id', { count: 'exact', head: true }).eq('status', 'converted'),
    supabase.from('proposals').select('id,protocol,status,created_at').order('created_at', { ascending: false }).limit(5),
    Promise.all(fleetStatuses.map(([key]) => fleetCount(key))),
    Promise.all(proposalKinds.map(([key]) => proposalCount(key))),
  ]);

  const error = [fleet, total, pending, conversion, recent, ...vehicleBreakdown, ...proposalBreakdown].some((result) => result.error);
  const rented = vehicleBreakdown[1].count;
  const activeFleet = fleet.count == null || vehicleBreakdown[3].count == null ? null : fleet.count - vehicleBreakdown[3].count;
  const occupation = activeFleet && rented != null ? percent.format(rented / activeFleet) : activeFleet === 0 ? '0%' : '—';
  const conversionRate = total.count && conversion.count != null ? percent.format(conversion.count / total.count) : total.count === 0 ? '0%' : '—';
  const cards = [
    { label: 'Motocicletas na frota', value: fleet.count, icon: Bike },
    { label: 'Propostas recebidas', value: total.count, icon: ClipboardList },
    { label: 'Propostas pendentes', value: pending.count, icon: Clock3 },
    { label: 'Ocupação da frota operacional', value: occupation, icon: Gauge },
  ];

  return (
    <div className="adm-stack">
      <AdminPageHeader title="Dashboard" description="Acompanhe a frota e a entrada de solicitações comerciais.">
        <Link href="/admin/motocicletas/nova" className="adm-button"><Plus size={16} /> Nova motocicleta</Link>
      </AdminPageHeader>

      {error && <AdminNotice variant="error">Alguns dados do painel não puderam ser carregados.</AdminNotice>}

      <section className="adm-kpis" aria-label="Indicadores principais">
        {cards.map(({ label, value, icon: Icon }) => (
          <div className="adm-card adm-kpi" key={label}>
            <Icon size={20} color="var(--adm-accent)" aria-hidden="true" />
            <p>{label}</p>
            <strong>{value ?? '—'}</strong>
          </div>
        ))}
      </section>

      <div className="adm-columns">
        <section className="adm-card adm-stack">
          <h2>Status da frota</h2>
          <dl className="adm-details">
            {fleetStatuses.map(([key, label], index) => (
              <div key={key}><dt>{label}</dt><dd>{vehicleBreakdown[index].count ?? '—'}</dd></div>
            ))}
          </dl>
          <Link href="/admin/motocicletas" className="adm-link adm-small">Gerenciar frota</Link>
        </section>

        <section className="adm-card adm-stack">
          <h2>Propostas por modalidade</h2>
          {proposalBreakdown.some((result) => result.error) ? (
            <p className="adm-muted adm-small">Não foi possível carregar a distribuição das modalidades.</p>
          ) : (
            <DashboardChart values={proposalKinds.map(([, name], index) => ({ name, count: proposalBreakdown[index].count ?? 0 }))} />
          )}
          <p className="adm-muted adm-small">Conversão em contratos {conversionRate}</p>
        </section>
      </div>

      <section className="adm-card adm-stack">
        <div className="adm-page-header">
          <h2>Propostas recentes</h2>
          <Link href="/admin/propostas" className="adm-button-secondary">Ver propostas <ArrowUpRight size={16} /></Link>
        </div>
        {recent.error ? <p className="adm-muted adm-small">Não foi possível consultar as propostas recentes.</p> : recent.data?.length ? (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Protocolo</th><th>Data</th><th>Status</th></tr></thead>
              <tbody>
                {recent.data.map((proposal) => {
                  const status = proposalStatuses[proposal.status as ProposalStatus];
                  return <tr key={proposal.id}>
                    <td><Link href={'/admin/propostas/' + proposal.id} className="adm-link">{proposal.protocol}</Link></td>
                    <td>{dateLabel(proposal.created_at)}</td>
                    <td><span className="adm-badge" data-tone={status?.tone}>{status?.label ?? '—'}</span></td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        ) : <p className="adm-muted adm-small">Nenhuma proposta recebida.</p>}
      </section>
    </div>
  );
}
