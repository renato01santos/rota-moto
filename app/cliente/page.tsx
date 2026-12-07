import Link from "next/link";
import { brazilianStates } from "@/lib/validation";
import { contractStatuses, documentStatuses, getCustomerSession, proposalStatusLabels } from "@/lib/contracting";
import { formatMoney, modalityLabels, type ModalityKind } from "@/lib/domain";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { customerLogin, customerLogout, updateCustomerContact, uploadCustomerDocument } from "./actions";
import "@/app/admin/admin.css";

const errors: Record<string, string> = {
  login: "Confira o e-mail e a senha.",
  contato: "Confira os telefones e o endereço e tente novamente.",
  arquivo: "Não foi possível enviar o documento. Use PDF, JPG, PNG ou WebP de até 4 MB.",
};

export default async function CustomerPage({ searchParams }: { searchParams: Promise<{ erro?: string; ok?: string }> }) {
  const [session, query] = await Promise.all([getCustomerSession(), searchParams]);
  const message = query.erro ? errors[query.erro] : undefined;
  const content = await loadCustomerContent(session);

  return <main className="adm-app adm-stack container py-12">
    <Link href="/" className="adm-link">Voltar para a vitrine</Link>
    <h1 className="display-font text-5xl font-bold">Área do cliente</h1>
    {message && <p role="alert">{message}</p>}
    {query.ok && <p role="status">Alteração salva.</p>}
    {!session ? <section className="adm-card adm-stack max-w-md">
      <h2>Entrar</h2>
      {isSupabaseConfigured() ? <form action={customerLogin} className="adm-stack">
        <label className="adm-field">E-mail<input name="email" type="email" autoComplete="username" required /></label>
        <label className="adm-field">Senha<input name="password" type="password" autoComplete="current-password" required /></label>
        <button className="adm-button">Entrar</button>
      </form> : <p>A área autenticada precisa de um Supabase configurado.</p>}
    </section> : <>
      <form action={customerLogout}><button className="adm-button-secondary">Sair</button></form>
      {!session.customer ? <p>Seu acesso ainda não está vinculado a um cadastro. Entre em contato com a equipe da Rota Moto.</p> : <>
        <section className="adm-card adm-stack">
          <h2>Olá, {session.customer.full_name}</h2>
          <form action={updateCustomerContact} className="adm-stack">
            <label className="adm-field">Telefone<input name="phone" defaultValue={session.customer.phone} type="tel" required /></label>
            <label className="adm-field">WhatsApp<input name="whatsapp" defaultValue={session.customer.whatsapp} type="tel" required /></label>
            <label className="adm-field">CEP<input name="postal_code" defaultValue={session.customer.postal_code} autoComplete="postal-code" maxLength={9} required /></label>
            <label className="adm-field">Logradouro<input name="street" defaultValue={session.customer.street} autoComplete="address-line1" maxLength={180} required /></label>
            <label className="adm-field">Número<input name="street_number" defaultValue={session.customer.street_number} maxLength={30} required /></label>
            <label className="adm-field">Complemento<input name="complement" defaultValue={session.customer.complement ?? ""} autoComplete="address-line2" maxLength={120} /></label>
            <label className="adm-field">Bairro<input name="neighborhood" defaultValue={session.customer.neighborhood} maxLength={120} required /></label>
            <label className="adm-field">Cidade<input name="city" defaultValue={session.customer.city} autoComplete="address-level2" maxLength={120} required /></label>
            <label className="adm-field">Estado<select name="state" defaultValue={session.customer.state} autoComplete="address-level1" required>{brazilianStates.map(state => <option key={state}>{state}</option>)}</select></label>
            <button className="adm-button">Salvar cadastro</button>
          </form>
        </section>
        <section className="adm-card adm-stack"><h2>Propostas</h2>
          {content.proposals.length ? <ul>{content.proposals.map(p => <li key={p.id}>{p.protocol} · {modalityLabels[p.kind as ModalityKind]} · {proposalStatusLabels[p.status]} · {formatMoney(p.amount)}</li>)}</ul> : <p>Nenhuma proposta vinculada.</p>}
        </section>
        <section className="adm-card adm-stack"><h2>Documentos</h2>
          {content.documents.length ? content.documents.map(d => <div key={d.id} className="adm-stack">
            <p>{d.document_type} · {documentStatuses[d.status]}</p>
            {d.status === "requested" && <form action={uploadCustomerDocument.bind(null, d.id)} className="adm-stack">
              <label className="adm-field">Arquivo<input name="document" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" required /></label>
              <button className="adm-button">Enviar documento</button>
            </form>}
            {d.storage_path && <Link className="adm-link" href={`/arquivos/documento/${d.id}`}>Baixar documento</Link>}
          </div>) : <p>Nenhum documento solicitado.</p>}
        </section>
        <section className="adm-card adm-stack"><h2>Contratos</h2>
          {content.contracts.length ? content.contracts.map(a => <div key={a.id} className="adm-stack">
            <p>{modalityLabels[a.kind as ModalityKind]} · {contractStatuses[a.status]}</p>
            {!a.closing_channel && <Link className="adm-link" href={`/arquivos/contrato/${a.id}`}>Baixar PDF</Link>}
            {a.signed_path && <Link className="adm-link" href={`/arquivos/assinado/${a.id}`}>Baixar versão assinada</Link>}
            {a.installments?.length > 0 && <ul aria-label="Parcelas">{[...a.installments].sort((a,b)=>a.number-b.number).map(p => <li key={p.number}>Parcela {p.number} · {p.due_on.split("-").reverse().join("/")} · {formatMoney(p.original_amount)} · {({pending:"Pendente",paid:"Paga",overdue:"Atrasada",partial:"Parcial",canceled:"Cancelada"} as Record<string,string>)[p.status]}</li>)}</ul>}
          </div>) : <p>Nenhum contrato disponível.</p>}
        </section>
      </>}
    </>}
  </main>;
}

type Installment = { number: number; due_on: string; original_amount: number; status: string };

async function loadCustomerContent(session: Awaited<ReturnType<typeof getCustomerSession>>) {
  if (!session?.customer) return { proposals: [], documents: [], contracts: [] };
  const [proposals, documents, contracts] = await Promise.all([
    session.supabase.rpc("customer_proposals"),
    session.supabase.from("customer_documents").select("id,document_type,status,storage_path").eq("customer_id", session.customer.id).order("created_at", { ascending: false }),
    session.supabase.from("contracts").select("id,kind,status,signed_path,closing_channel,installments(number,due_on,original_amount,status)").eq("customer_id", session.customer.id).order("created_at", { ascending: false }),
  ]);
  if (proposals.error || documents.error || contracts.error) throw new Error("Não foi possível carregar a área do cliente.");
  return {
    proposals: (proposals.data ?? []) as { id: string; protocol: string; status: string; kind: string; amount: number }[],
    documents: documents.data ?? [],
    contracts: (contracts.data ?? []) as { id: string; kind: string; status: string; signed_path: string | null; closing_channel: string | null; installments: Installment[] }[],
  };
}
