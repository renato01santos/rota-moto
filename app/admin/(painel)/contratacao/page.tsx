import Link from "next/link";
import { z } from "zod";
import { requireAdmin } from "@/app/admin/auth";
import { AdminField, AdminNotice, AdminPageHeader } from "@/components/admin/ui";
import { contractStatuses } from "@/lib/contracting";
import { modalityLabels, type ModalityKind } from "@/lib/domain";
import { archiveSignedCopy } from "./actions";

const fields = "id,proposal_id,kind,status,starts_on,signed_path,closing_channel,customers(full_name),proposals(protocol),contract_archives(id,created_at)";
const errors: Record<string, string> = {
  arquivo: "Selecione o PDF do contrato assinado, com até 4 MB.",
  cadastro: "Confira se o negócio está registrado e se já existe uma cópia armazenada.",
  upload: "Não foi possível guardar o arquivo. Tente novamente.",
};
type ContractRow = {
  id: string; proposal_id: string; kind: ModalityKind; status: string; starts_on: string | null;
  signed_path: string | null; closing_channel: string | null;
  customers: { full_name: string } | null; proposals: { protocol: string } | null;
  contract_archives: { id: string; created_at: string } | null;
};
const route = "/admin/contratacao";
const pageSize = 25;

export default async function Contracts({ searchParams }: { searchParams: Promise<{ contrato?: string; proposta?: string; pagina?: string; erro?: string; salvo?: string }> }) {
  const [{ supabase }, query] = await Promise.all([requireAdmin(), searchParams]);
  const page = /^\d{1,4}$/.test(query.pagina ?? "") ? Math.max(1, Number(query.pagina)) : 1;
  const start = (page - 1) * pageSize;
  const id = z.uuid().safeParse(query.contrato);
  const proposal = z.uuid().safeParse(query.proposta);
  const selection = id.success || proposal.success ?
    supabase.from("contracts").select(fields).eq(id.success ? "id" : "proposal_id", id.success ? id.data : proposal.data).maybeSingle() : null;
  const [{ data, error }, selected] = await Promise.all([
    supabase.from("contracts").select(fields).order("created_at", { ascending: false }).order("id").range(start, start + pageSize),
    selection,
  ]);
  if (error || selected?.error) return <AdminNotice variant="error">Não foi possível consultar os contratos.</AdminNotice>;
  const contracts = (data ?? []) as unknown as ContractRow[];
  const contract = selected?.data as unknown as ContractRow | undefined;
  const canAttach = contract && (contract.closing_channel || ["signed","active","completed"].includes(contract.status));

  return <div className="adm-stack">
    <AdminPageHeader title="Contratos" description="Consulte as operações cadastradas e arquive a cópia do contrato assinado fora do sistema." />
    {query.salvo && <AdminNotice variant="success">Cópia assinada arquivada.</AdminNotice>}
    {query.erro && errors[query.erro] && <AdminNotice variant="error">{errors[query.erro]}</AdminNotice>}
    {selection && !contract && <AdminNotice>Contrato não encontrado.</AdminNotice>}
    {contract && <section className="adm-card adm-stack">
      <h2>{contract.proposals?.protocol ?? "Contrato"}</h2>
      <p>{contract.customers?.full_name} · {modalityLabels[contract.kind]} · {contractStatuses[contract.status]}</p>
      <Link className="adm-link" href={`/admin/propostas/${contract.proposal_id}`}>Abrir proposta vinculada</Link>
      {contract.contract_archives || contract.signed_path ? <Link className="adm-link" href={`/arquivos/arquivo-contrato/${contract.id}`}>Baixar cópia assinada</Link> : canAttach ?
        <form className="adm-stack" action={archiveSignedCopy.bind(null, contract.id)}>
          <AdminField label="Cópia assinada (PDF de até 4 MB)"><input type="file" accept="application/pdf,.pdf" name="document" required /></AdminField>
          <p className="adm-muted">O PDF fica no arquivo privado da administração.</p>
          <button className="adm-button">Arquivar cópia assinada</button>
        </form> : <p>O arquivo fica disponível para negócios fechados ou contratos assinados.</p>}
    </section>}
    <section className="adm-card adm-stack">
      <h2>Cadastro de contratos</h2>
      {contracts.length ? <div className="adm-table-wrap"><table className="adm-table">
        <thead><tr><th>Proposta</th><th>Cliente</th><th>Modalidade</th><th>Status</th><th>Arquivo</th></tr></thead>
        <tbody>{contracts.slice(0, pageSize).map(row => <tr key={row.id}>
          <td><Link className="adm-link" href={`${route}?contrato=${row.id}&pagina=${page}`}>{row.proposals?.protocol ?? "Abrir contrato"}</Link></td>
          <td>{row.customers?.full_name ?? "—"}</td>
          <td>{modalityLabels[row.kind]}</td><td>{contractStatuses[row.status]}</td>
          <td>{row.contract_archives || row.signed_path ? "Arquivado" : "Pendente"}</td>
        </tr>)}</tbody>
      </table></div> : <p>Nenhum contrato nesta página.</p>}
      {page > 1 && <Link className="adm-link" href={`${route}?pagina=${page - 1}`}>Página anterior</Link>}
      {contracts.length > pageSize && <Link className="adm-link" href={`${route}?pagina=${page + 1}`}>Próxima página</Link>}
    </section>
  </div>;
}
