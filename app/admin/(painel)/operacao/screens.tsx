import Link from "next/link";
import { randomUUID } from "node:crypto";
import { requireAdmin } from "@/app/admin/auth";
import { AdminField, AdminNotice, AdminPageHeader } from "@/components/admin/ui";
import { formatMoney } from "@/lib/domain";
import { expenseLabels, installmentLabels, operationalErrors, operationScope, operationToday, paymentLabels, scopes, validPeriod } from "@/lib/operations";
import { recordDeposit, recordExpense, recordPayment } from "./actions";

export type OperationsQuery = { escopo?:string; status?:string; pagina?:string; de?:string; ate?:string; erro?:string; salvo?:string };
const money = (v: number | string | null) => formatMoney(Number(v ?? 0));
const date = (value: string) => value.slice(0,10).split("-").reverse().join("/");
const size = 25;

function Feedback({query}: {query: OperationsQuery}) {
  return <>{query.salvo && <AdminNotice variant="success">Registro salvo.</AdminNotice>}
    {query.erro && <AdminNotice variant="error">{operationalErrors[query.erro] ?? operationalErrors.operacao}</AdminNotice>}</>;
}

function Options({ options }: { options: Record<string,string> }) {
  return <>{Object.entries(options).map(([key,label])=><option key={key} value={key}>{label}</option>)}</>;
}

function AmountAndDate() {
  return <div className="adm-form-grid">
    <AdminField label="Valor (R$)"><input name="amount" inputMode="decimal" placeholder="0,00" required /></AdminField>
    <AdminField label="Data"><input name="date" type="date" defaultValue={operationToday()} max={operationToday()} required /></AdminField>
  </div>;
}

export async function Payments({ query }: { query: OperationsQuery }) {
  const { supabase } = await requireAdmin();
  const scope = operationScope(query.escopo);
  const status = query.status && Object.hasOwn(installmentLabels,query.status) ? query.status : "";
  const page = /^\d{1,4}$/.test(query.pagina ?? "") ? Math.max(1,Number(query.pagina)) : 1;
  const offset = (page-1)*size;
  let request = supabase.from("operational_installments").select("*").order("due_on").order("id").range(offset,offset+size);
  if (scope !== "all") request = request.eq("is_simulation",scope==="simulation");
  if (status) request = request.eq("display_status",status);
  const { data,error } = await request;
  const items = (data ?? []).slice(0,size);
  const recent = items.length ? await supabase.from("payments").select("id,installment_id,received_amount,paid_at,method,receipt_path")
    .in("installment_id",items.map(item=>item.id)).order("paid_at",{ascending:false}).limit(100) : null;
  const href = (target: number) => "/admin/operacao/pagamentos?"+new URLSearchParams({pagina:String(target),escopo:scope,status});
  return <div className="adm-stack">
    <AdminPageHeader title="Pagamentos" description="Consulte os vencimentos dos contratos e registre recebimentos parciais ou totais." />
    <Feedback query={query} />
    <form className="adm-card adm-form-grid">
      <AdminField label="Origem"><select name="escopo" defaultValue={scope}><Options options={scopes} /></select></AdminField>
      <AdminField label="Status"><select name="status" defaultValue={status}><option value="">Todos os status</option><Options options={installmentLabels}/></select></AdminField>
      <div><button className="adm-button">Filtrar</button></div>
    </form>
    {error ? <AdminNotice variant="error">Não foi possível carregar as parcelas.</AdminNotice> :
      items.length ? <div className="adm-stack">{items.map(item => <section key={item.id} className="adm-card adm-stack">
        <h2>{item.protocol} · Parcela {item.number} {item.is_simulation && <span className="adm-badge">Simulação</span>}</h2>
        <p>{item.motorcycle} · Vence em {date(item.due_on)} · {installmentLabels[item.display_status]}</p>
        <p>Valor {money(item.amount)} · Recebido {money(item.received)} · Saldo {money(item.balance)}</p>
        {Number(item.balance)>0 && item.status !== "canceled" && <details><summary>Registrar recebimento</summary>
          <form className="adm-stack py-3" action={recordPayment}>
            <input type="hidden" name="id" value={item.id}/><input type="hidden" name="request" value={randomUUID()}/>
            <AmountAndDate />
            <AdminField label="Forma de pagamento"><select name="method"><Options options={paymentLabels} /></select></AdminField>
            <AdminField label="Comprovante opcional (PDF até 4 MB)"><input name="receipt" type="file" accept="application/pdf,.pdf" /></AdminField>
            <button className="adm-button">Confirmar recebimento</button>
          </form>
        </details>}
        {recent?.data?.filter(receipt=>receipt.installment_id===item.id).map(receipt=><p key={receipt.id}>{date(receipt.paid_at)} · {money(receipt.received_amount)} · {paymentLabels[receipt.method as keyof typeof paymentLabels] ?? receipt.method}
          {receipt.receipt_path && <> · <Link className="adm-link" href={`/arquivos/comprovante/${receipt.id}`}>Comprovante</Link></>}
        </p>)}
      </section>)}</div>:<AdminNotice>Nenhuma parcela neste filtro.</AdminNotice>}
    {page>1 && <Link className="adm-link" href={href(page-1)}>Página anterior</Link>}
    {(data?.length ?? 0)>size && <Link className="adm-link" href={href(page+1)}>Próxima página</Link>}
  </div>;
}

export async function Finance({query}:{query:OperationsQuery}) {
  const { supabase } = await requireAdmin();
  const [fleet,contracts,expenses,deposits] = await Promise.all([
    supabase.from("motorcycles").select("id,brand,model,is_simulation").order("brand").limit(500),
    supabase.from("contracts").select("id,closing_channel,proposals(protocol),motorcycles(brand,model,is_simulation),security_deposits(amount,refunded_amount,received_at)").in("status",["active","completed"]).neq("kind","sale").order("created_at",{ascending:false}).limit(500),
    supabase.from("expenses").select("id,description,category,amount,incurred_on,is_simulation,motorcycles(brand,model,is_simulation)").order("incurred_on",{ascending:false}).limit(25),
    supabase.from("deposit_movements").select("id,action,amount,occurred_on,contracts(proposals(protocol),motorcycles(is_simulation))").order("occurred_on",{ascending:false}).limit(25),
  ]);
  return <div className="adm-stack">
    <AdminPageHeader title="Financeiro" description="Registre despesas e acompanhe as cauções em separado dos pagamentos." />
    <Feedback query={query}/>
    {(fleet.error || contracts.error || expenses.error || deposits.error) && <AdminNotice variant="error">Parte dos dados financeiros está indisponível.</AdminNotice>}
    <div className="adm-columns">
      <section className="adm-card adm-stack"><h2>Nova despesa</h2>
        <form action={recordExpense} className="adm-stack">
          <input type="hidden" name="request" value={randomUUID()}/>
          <AdminField label="Motocicleta"><select name="motorcycle"><option value="">Despesa geral</option>{fleet.data?.map(m=><option key={m.id} value={m.id}>{m.brand} {m.model}{m.is_simulation ? " · Simulação":""}</option>)}</select></AdminField>
          <AdminField label="Categoria"><select name="category"><Options options={expenseLabels}/></select></AdminField>
          <AdminField label="Descrição"><input name="description" required maxLength={300}/></AdminField>
          <AmountAndDate />
          <label className="adm-check"><input name="simulation" type="checkbox"/>Despesa geral de teste</label>
          <button className="adm-button">Salvar despesa</button>
        </form>
      </section>
      <section className="adm-card adm-stack"><h2>Receber ou devolver caução</h2>
        {contracts.data?.length ? <form action={recordDeposit} className="adm-stack">
          <input type="hidden" name="request" value={randomUUID()}/>
          <AdminField label="Contrato"><select name="contract" required><option value="">Selecione</option>{contracts.data.map(c=>{
            const p=c.proposals as unknown as { protocol: string } | null;
            const m=c.motorcycles as unknown as { brand:string; model:string; is_simulation:boolean } | null;
            const d=c.security_deposits as unknown as { amount:number; refunded_amount:number; received_at:string } | null;
            return <option value={c.id} key={c.id}>{p?.protocol} · {m?.brand} {m?.model}{m?.is_simulation?" · Simulação":""}{d?.received_at?` · disponível ${money(d.amount-d.refunded_amount)}`:""}</option>;
          })}</select></AdminField>
          <AdminField label="Operação"><select name="type"><option value="received">Receber caução</option><option value="refunded">Registrar devolução</option></select></AdminField>
          <AmountAndDate />
          <button className="adm-button">Salvar movimento de caução</button>
        </form> : <p>Nenhum contrato de locação ativo ou concluído.</p>}
      </section>
    </div>
    <section className="adm-card adm-stack"><h2>Despesas recentes</h2>
      {expenses.data?.length ? <ul>{expenses.data.map(e=>{
        const m=e.motorcycles as unknown as {brand:string;model:string;is_simulation:boolean}|null;
        return <li key={e.id}>{date(e.incurred_on)} · {e.description} · {expenseLabels[e.category]} · {money(e.amount)}{m ? ` · ${m.brand} ${m.model}` : ""}{(m?.is_simulation ?? e.is_simulation) ? " · Simulação" : ""}</li>;
      })}</ul> : <p>Nenhuma despesa registrada.</p>}
    </section>
    <section className="adm-card adm-stack"><h2>Movimentos recentes de caução</h2>
      {deposits.data?.length ? <ul>{deposits.data.map(d=>{
        const c=d.contracts as unknown as {proposals:{protocol:string}|null;motorcycles:{is_simulation:boolean}|null}|null;
        return <li key={d.id}>{date(d.occurred_on)} · {d.action==="received"?"Recebida":"Devolvida"} · {money(d.amount)} · {c?.proposals?.protocol}{c?.motorcycles?.is_simulation?" · Simulação":""}</li>;
      })}</ul> : <p>Nenhum movimento registrado.</p>}
    </section>
  </div>;
}

export async function Reports({query}:{query:OperationsQuery}) {
  const { supabase } = await requireAdmin();
  const period = validPeriod(query.de,query.ate);
  const scope = operationScope(query.escopo);
  const { data,error } = await supabase.rpc("admin_financial_summary", {p_from:period.from,p_until:period.until,p_scope:scope});
  const labels = {received:"Recebimentos",spent:"Despesas",net:"Resultado do período",outstanding:"Saldo das parcelas do período",overdue:"Saldo atrasado",deposits_received:"Cauções recebidas",deposits_refunded:"Cauções devolvidas"};
  return <div className="adm-stack">
    <AdminPageHeader title="Relatórios" description="Acompanhe receitas, despesas, vencimentos e cauções por período." />
    <form className="adm-card adm-form-grid">
      <AdminField label="De"><input type="date" name="de" defaultValue={period.from} required/></AdminField>
      <AdminField label="Até"><input type="date" name="ate" defaultValue={period.until} required/></AdminField>
      <AdminField label="Origem"><select name="escopo" defaultValue={scope}><Options options={scopes}/></select></AdminField>
      <div><button className="adm-button">Atualizar relatório</button></div>
    </form>
    {error ? <AdminNotice variant="error">Não foi possível calcular o relatório.</AdminNotice> : <>
      <div className="adm-columns">{Object.entries(labels).map(([key,label])=><section key={key} className="adm-card adm-stack"><h2>{label}</h2><strong>{money(data?.[key])}</strong></section>)}</div>
      <div><Link className="adm-button-secondary" href={"/admin/relatorio-financeiro?"+new URLSearchParams({de:period.from,ate:period.until,escopo:scope})}>Baixar resumo em CSV</Link></div>
    </>}
  </div>;
}
