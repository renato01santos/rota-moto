import { Columns3, List } from 'lucide-react';
import Link from 'next/link';
import { requireAdmin } from '@/app/admin/auth';
import { AdminField, AdminNotice, AdminPageHeader } from '@/components/admin/ui';
import { dateLabel, isProposalStatus, modalityLabel, money, proposalStatuses, type ProposalStatus } from '@/components/admin/proposal-display';

const pageSize = 24;

interface ProposalRow {
  id: string;
  protocol: string;
  kind: string;
  status: ProposalStatus;
  amount: number;
  created_at: string;
  terms_snapshot: { motorcycle_name?: string; plan_name?: string };
  customer_snapshot: { full_name?: string };
}

function proposalLink(view: string, status?: string, page = 1) {
  const search = new URLSearchParams();
  if (view === 'kanban') search.set('visao', 'kanban');
  if (status) search.set('status', status);
  if (page > 1) search.set('pagina', String(page));

  return search.size ? '/admin/propostas?' + search.toString() : '/admin/propostas';
}

export default async function ProposalsPage({ searchParams }: {
  searchParams: Promise<{ visao?: string; status?: string; pagina?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const query = await searchParams;
  const view = query.visao === 'kanban' ? 'kanban' : 'tabela';
  const status = typeof query.status === 'string' && isProposalStatus(query.status) ? query.status : undefined;
  const pageNumber = Number(query.pagina);
  const page = Number.isSafeInteger(pageNumber) && pageNumber > 0 && pageNumber <= 100000 ? pageNumber : 1;
  const start = (page - 1) * pageSize;

  let request = supabase.from('proposals')
    .select('id,protocol,kind,status,amount,created_at,terms_snapshot,customer_snapshot', { count: 'exact' })
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(start, start + pageSize - 1);

  if (status) request = request.eq('status', status);
  const { data, error, count } = await request;
  const proposals = (data ?? []) as ProposalRow[];
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize));

  return (
    <div className="adm-stack">
      <AdminPageHeader title="Propostas" description="Acompanhe as solicitações, revise as condições enviadas e reserve motocicletas.">
        <Link href={proposalLink('tabela', status)} className="adm-button-secondary" aria-current={view === 'tabela' ? 'page' : undefined}><List size={16} /> Tabela</Link>
        <Link href={proposalLink('kanban', status)} className="adm-button-secondary" aria-current={view === 'kanban' ? 'page' : undefined}><Columns3 size={16} /> Kanban</Link>
      </AdminPageHeader>

      <form className="adm-actions" action="/admin/propostas">
        <input type="hidden" name="visao" value={view} />
        <AdminField label="Status">
          <select name="status" defaultValue={status ?? ''}>
            <option value="">Todos os status</option>
            {Object.entries(proposalStatuses).map(([key, value]) => <option value={key} key={key}>{value.label}</option>)}
          </select>
        </AdminField>
        <button type="submit" className="adm-button-secondary" style={{ alignSelf: 'end' }}>Filtrar</button>
      </form>

      {error ? <AdminNotice variant="error">Não foi possível carregar as propostas.</AdminNotice> : proposals.length === 0 ? (
        <div className="adm-card"><p className="adm-muted">Nenhuma proposta encontrada nesta página.</p></div>
      ) : view === 'kanban' ? (
        <section className="adm-kanban" aria-label="Propostas por status" tabIndex={0}>
          {Object.entries(proposalStatuses).filter(([key]) => !status || key === status).map(([key, value]) => {
            const list = proposals.filter((proposal) => proposal.status === key);
            return <section className="adm-card adm-compact" key={key}>
              <h2><span className="adm-badge" data-tone={value.tone}>{value.label} · {list.length}</span></h2>
              {list.length === 0 && <p className="adm-small adm-muted">Sem propostas nesta página</p>}
              {list.map((proposal) => (
                <Link className="adm-kanban-item" href={'/admin/propostas/' + proposal.id} key={proposal.id}>
                  <strong>{proposal.protocol}</strong>
                  <span>{proposal.customer_snapshot.full_name ?? 'Cliente'}</span>
                  <span className="adm-muted">{proposal.terms_snapshot.motorcycle_name ?? 'Motocicleta'} · {dateLabel(proposal.created_at)}</span>
                </Link>
              ))}
            </section>;
          })}
        </section>
      ) : (
        <section className="adm-card adm-table-wrap" aria-label="Solicitações recebidas">
          <table className="adm-table">
            <thead><tr><th>Protocolo</th><th>Cliente</th><th>Motocicleta e plano</th><th>Valor</th><th>Solicitada em</th><th>Status</th></tr></thead>
            <tbody>
              {proposals.map((proposal) => (
                <tr key={proposal.id}>
                  <td><Link href={'/admin/propostas/' + proposal.id} className="adm-link">{proposal.protocol}</Link></td>
                  <td>{proposal.customer_snapshot.full_name ?? 'Cliente'}</td>
                  <td><strong>{proposal.terms_snapshot.motorcycle_name ?? 'Motocicleta'}</strong><br /><span className="adm-muted">{proposal.terms_snapshot.plan_name ?? modalityLabel(proposal.kind)}</span></td>
                  <td>{money(proposal.amount)}</td>
                  <td>{dateLabel(proposal.created_at)}</td>
                  <td><span className="adm-badge" data-tone={proposalStatuses[proposal.status]?.tone}>{proposalStatuses[proposal.status]?.label ?? '—'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {!error && totalPages > 1 && (
        <nav className="adm-pagination" aria-label="Paginação de propostas">
          {page > 1 && <Link className="adm-button-secondary" href={proposalLink(view, status, Math.min(page - 1, totalPages))}>Anterior</Link>}
          <span className="adm-small adm-muted">Página {page} de {totalPages}</span>
          {page < totalPages && <Link className="adm-button-secondary" href={proposalLink(view, status, page + 1)}>Próxima</Link>}
        </nav>
      )}
    </div>
  );
}
