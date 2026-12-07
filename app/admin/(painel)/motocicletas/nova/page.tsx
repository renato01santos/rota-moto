import Link from "next/link";
import { requireAdmin } from "@/app/admin/auth";
import { AdminPageHeader } from "@/components/admin/ui";
import { FleetNotice, MotorcycleEditor, type FleetSearchParams } from "../editor";

export default async function NewMotorcyclePage({ searchParams }: { searchParams: FleetSearchParams }) {
  await requireAdmin();
  const params = await searchParams;

  return (
    <div className="adm-stack">
      <AdminPageHeader title="Nova motocicleta" description="Cadastre um veículo na frota. Você poderá gerenciar fotos, planos e publicação após salvar.">
        <Link className="adm-button-secondary" href="/admin/motocicletas">Voltar à frota</Link>
      </AdminPageHeader>
      <FleetNotice params={params} />
      <MotorcycleEditor />
    </div>
  );
}
