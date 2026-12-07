import Link from "next/link";
import { Bike, Plus } from "lucide-react";
import { requireAdmin } from "@/app/admin/auth";
import { AdminField, AdminNotice, AdminPageHeader } from "@/components/admin/ui";
import { motorcycleStates, type AdminMotorcycle, type MotorcycleState } from "./data";
import type { FleetSearchParams } from "./editor";

type FleetRow = Pick<AdminMotorcycle, "id" | "fleet_code" | "brand" | "model" | "model_year" | "mileage" | "city" | "state" | "status" | "published" | "archived_at">;

const pageSize = 25;
const validVisibility = ["ativos", "publicados", "rascunhos", "arquivados"];

export default async function MotorcyclesPage({ searchParams }: { searchParams: FleetSearchParams }) {
  const [{ supabase }, params] = await Promise.all([requireAdmin(), searchParams]);
  const search = typeof params.busca === "string" ? params.busca.slice(0, 80).replace(/[^\p{L}\p{N} -]/gu, "").trim() : "";
  const visibility = typeof params.visibilidade === "string" && validVisibility.includes(params.visibilidade)
    ? params.visibilidade : "ativos";
  const status = typeof params.status === "string" && Object.hasOwn(motorcycleStates, params.status) ? params.status : "";
  const parsedPage = typeof params.pagina === "string" ? Number(params.pagina) : 1;
  const page = Number.isInteger(parsedPage) ? Math.min(10_000, Math.max(1, parsedPage)) : 1;

  let query = supabase.from("motorcycles")
    .select("id,fleet_code,brand,model,model_year,mileage,city,state,status,published,archived_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1);

  query = visibility === "arquivados" ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  if (visibility === "publicados" || visibility === "rascunhos") query = query.eq("published", visibility === "publicados");
  if (status) query = query.eq("status", status);
  if (search) query = query.or(`brand.ilike.%${search}%,model.ilike.%${search}%,fleet_code.ilike.%${search}%`);
  const { data: rows, count, error } = await query.returns<FleetRow[]>();
  const list = rows ?? [];

  const pageHref = (nextPage: number) => {
    const query = new URLSearchParams({ busca: search, visibilidade: visibility, status, pagina: String(nextPage) });
    return `/admin/motocicletas?${query}`;
  };

  return (
    <div className="adm-stack">
      <AdminPageHeader title="Motocicletas" description="Acompanhe a frota, organize os veículos e gerencie o catálogo.">
        <Link className="adm-button" href="/admin/motocicletas/nova"><Plus size={16} /> Nova motocicleta</Link>
      </AdminPageHeader>

      <section className="adm-card adm-stack">
        <form className="adm-stack" method="get">
          <div className="adm-form-grid">
            <AdminField label="Buscar na frota">
              <input name="busca" placeholder="Marca, modelo ou código" maxLength={80} defaultValue={search} />
            </AdminField>
            <AdminField label="Status operacional">
              <select name="status" defaultValue={status}>
                <option value="">Todos os status</option>
                {Object.entries(motorcycleStates).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </AdminField>
            <AdminField label="Visibilidade">
              <select name="visibilidade" defaultValue={visibility}>
                <option value="ativos">Todos em operação</option>
                <option value="publicados">Publicados</option>
                <option value="rascunhos">Rascunhos</option>
                <option value="arquivados">Arquivados</option>
              </select>
            </AdminField>
          </div>
          <div className="adm-actions">
            <button type="submit" className="adm-button-secondary">Aplicar filtros</button>
            {(search || status || visibility !== "ativos") && (
              <Link href="/admin/motocicletas" className="adm-button-secondary">Limpar filtros</Link>
            )}
          </div>
        </form>

        {error ? (
          <AdminNotice variant="error">Não foi possível consultar a frota.</AdminNotice>
        ) : list.length ? (
          <>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead><tr><th>Veículo</th><th>Código</th><th>Local</th><th>Status</th><th>Publicação</th><th>Gerenciar</th></tr></thead>
                <tbody>
                  {list.map((motorcycle) => (
                    <tr key={motorcycle.id}>
                      <td><strong>{motorcycle.brand} {motorcycle.model}</strong><br />{motorcycle.model_year} · {motorcycle.mileage.toLocaleString("pt-BR")} km</td>
                      <td>{motorcycle.fleet_code}</td>
                      <td>{motorcycle.city}/{motorcycle.state}</td>
                      <td><span className="adm-badge" data-tone={motorcycle.status === "available" ? "green" : motorcycle.status === "maintenance" ? "amber" : undefined}>{motorcycleStates[motorcycle.status as MotorcycleState]}</span></td>
                      <td>{motorcycle.archived_at ? "Arquivada" : motorcycle.published ? "Publicada" : "Rascunho"}</td>
                      <td>
                        <div className="adm-actions">
                          <Link href={`/admin/motocicletas/${motorcycle.id}`}>Editar</Link>
                          <Link href={`/admin/planos/${motorcycle.id}`}>Planos</Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="adm-actions">
              <p>{count === 1 ? "1 motocicleta" : `${count ?? list.length} motocicletas`}</p>
              {page > 1 && <Link className="adm-button-secondary" href={pageHref(page - 1)}>Anterior</Link>}
              {(count ?? 0) > page * pageSize && <Link className="adm-button-secondary" href={pageHref(page + 1)}>Próxima</Link>}
            </div>
          </>
        ) : (
          <AdminNotice><Bike size={18} /> {page > 1 ? "Nenhuma motocicleta nesta página." : "Nenhuma motocicleta corresponde aos filtros."}</AdminNotice>
        )}
      </section>
    </div>
  );
}
