import Link from "next/link";
import { requireAdmin } from "@/app/admin/auth";
import { AdminNotice, AdminPageHeader } from "@/components/admin/ui";

export default async function PlansPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("motorcycles")
    .select("id,brand,model,model_year,fleet_code")
    .is("archived_at", null).order("brand").order("model").limit(100);

  return (
    <div className="adm-stack">
      <AdminPageHeader title="Planos comerciais" description="Escolha uma motocicleta para configurar preços, modalidades e condições.">
        <Link className="adm-button-secondary" href="/admin/motocicletas">Gerenciar frota</Link>
      </AdminPageHeader>

      {error ? (
        <AdminNotice variant="error">Não foi possível consultar as motocicletas.</AdminNotice>
      ) : data?.length ? (
        <section className="adm-card adm-stack">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Motocicleta</th><th>Código</th><th>Modalidades</th></tr></thead>
              <tbody>
                {data.map((motorcycle) => (
                  <tr key={motorcycle.id}>
                    <td><strong>{motorcycle.brand} {motorcycle.model}</strong> · {motorcycle.model_year}</td>
                    <td>{motorcycle.fleet_code}</td>
                    <td><Link href={`/admin/planos/${motorcycle.id}`}>Configurar</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.length === 100 && <p>Para localizar outras motocicletas, use a busca na frota.</p>}
        </section>
      ) : (
        <AdminNotice>Cadastre uma motocicleta para configurar as modalidades e os planos.</AdminNotice>
      )}
    </div>
  );
}
