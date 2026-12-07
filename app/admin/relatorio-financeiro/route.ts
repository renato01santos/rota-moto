import { getAdmin } from "@/app/admin/auth";
import { operationScope, validPeriod } from "@/lib/operations";

export async function GET(request: Request) {
  const admin = await getAdmin();
  if (!admin) return new Response(null,{ status: 401 });
  const search = new URL(request.url).searchParams;
  const { from, until } = validPeriod(search.get("de") ?? undefined,search.get("ate") ?? undefined);
  const scope = operationScope(search.get("escopo") ?? undefined);
  const { data,error } = await admin.supabase.rpc("admin_financial_summary",{ p_from:from,p_until:until,p_scope:scope });
  if (error || !data) return new Response(null,{ status: 503 });
  const values: Record<string,string>={received:"Recebimentos",spent:"Despesas",net:"Resultado",outstanding:"Saldo das parcelas",overdue:"Saldo atrasado",deposits_received:"Cauções recebidas",deposits_refunded:"Cauções devolvidas"};
  const rows=Object.entries(values).map(([k,label])=>[from,until,scope,label,Number(data[k]).toFixed(2).replace(".",",")].join(";"));
  return new Response("\uFEFFDe;Até;Origem;Indicador;Valor (BRL)\r\n"+rows.join("\r\n")+"\r\n",{headers:{
    "Content-Type":"text/csv; charset=utf-8", "Content-Disposition":'attachment; filename="resumo-financeiro.csv"',"Cache-Control":"private, no-store",
  }});
}
