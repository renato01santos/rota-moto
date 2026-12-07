import Link from "next/link";
import { notFound } from "next/navigation";
import { Banknote, CalendarDays, KeyRound } from "lucide-react";
import { z } from "zod";
import { requireAdmin } from "@/app/admin/auth";
import { AdminNotice, AdminPageHeader } from "@/components/admin/ui";
import type { FleetSearchParams } from "../../motocicletas/editor";
import { modalityLabels, priceText, type AdminModality, type AdminPlan, type ModalityKind } from "../data";
import { ModalityEditor, PlanEditor } from "../editor";

const modalityIcons = { sale: Banknote, rental: CalendarDays, rent_to_own: KeyRound };

const errors: Record<string, string> = {
  "venda-dados": "Preencha o preço de venda para habilitar a modalidade. O preço promocional deve ser menor que o preço de venda.",
  modalidade: "Não foi possível concluir a alteração da modalidade.",
  "plano-dados": "Confira os campos obrigatórios, os valores e as datas do plano.",
  "plano-salvar": "Não foi possível salvar o plano.",
};

const successes: Record<string, string> = {
  modalidade: "Modalidade atualizada.",
  plano: "Plano salvo.",
};

export default async function MotorcyclePlansPage({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: FleetSearchParams;
}) {
  const [{ supabase }, { id }, messages] = await Promise.all([requireAdmin(), params, searchParams]);
  if (!z.string().uuid().safeParse(id).success) notFound();

  const [motorcycleResult, modalitiesResult] = await Promise.all([
    supabase.from("motorcycles").select("id,brand,model,model_year,fleet_code").eq("id", id).maybeSingle(),
    supabase.from("motorcycle_modalities")
      .select("id,kind,enabled,sale_price,promotional_price,payment_terms,documentation_terms,transfer_terms")
      .eq("motorcycle_id", id).returns<AdminModality[]>(),
  ]);
  if (motorcycleResult.error || modalitiesResult.error) throw new Error("Falha ao consultar modalidades comerciais.");
  if (!motorcycleResult.data) notFound();
  const motorcycle = motorcycleResult.data;
  const modalities = modalitiesResult.data ?? [];
  const rentalModalityIds = modalities.filter((modality) => modality.kind !== "sale").map((modality) => modality.id);

  const plansResult = rentalModalityIds.length
    ? await supabase.from("rental_plans").select("*").in("modality_id", rentalModalityIds)
      .order("active", { ascending: false }).order("payment_count").returns<AdminPlan[]>()
    : { data: [], error: null };
  if (plansResult.error) throw new Error("Falha ao consultar planos comerciais.");

  const code = messages.erro || messages.sucesso;
  const noticeMessages = messages.erro ? errors : successes;
  const notice = typeof code === "string" && Object.hasOwn(noticeMessages, code) ? noticeMessages[code] : undefined;
  const plans = plansResult.data ?? [];

  return (
    <div className="adm-stack">
      <AdminPageHeader
        title="Modalidades e planos"
        description={`${motorcycle.brand} ${motorcycle.model} · ${motorcycle.model_year} · ${motorcycle.fleet_code}`}
      >
        <Link className="adm-button-secondary" href="/admin/planos">Todos os veículos</Link>
        <Link className="adm-button-secondary" href={`/admin/motocicletas/${id}`}>Editar motocicleta</Link>
      </AdminPageHeader>

      {notice && <AdminNotice variant={messages.erro ? "error" : "success"}>{notice}</AdminNotice>}

      {(Object.keys(modalityLabels) as ModalityKind[]).map((kind) => {
        const modality = modalities.find((item) => item.kind === kind);
        const Icon = modalityIcons[kind];
        const modalityPlans = plans.filter((plan) => plan.modality_id === modality?.id);

        return (
          <section className="adm-card adm-stack" key={kind}>
            <div className="adm-actions">
              <Icon size={20} aria-hidden="true" />
              <h2>{modalityLabels[kind]}</h2>
              <span className="adm-badge" data-tone={modality?.enabled ? "green" : undefined}>
                {modality?.enabled ? "Habilitada" : "Desabilitada"}
              </span>
            </div>
            <ModalityEditor motorcycleId={id} kind={kind} modality={modality} />
            {kind !== "sale" && (
              <div className="adm-stack">
                {!modality ? (
                  <p>Salve a configuração da modalidade para cadastrar seus planos.</p>
                ) : (
                  <>
                    {modalityPlans.length > 0 && <h3>Planos cadastrados</h3>}
                    {modalityPlans.map((plan) => (
                      <details key={plan.id} className="adm-card">
                        <summary>
                          <strong>{plan.name}</strong>
                          {" · "}{priceText(plan.payment_amount)}{plan.frequency === "weekly" ? "/semana" : "/mês"}
                          {" · "}{plan.active ? "Ativo" : "Inativo"}
                        </summary>
                        <div style={{ marginBlockStart: "1rem" }}>
                          <PlanEditor motorcycleId={id} modality={modality} plan={plan} />
                        </div>
                      </details>
                    ))}
                    <details className="adm-card" open={modalityPlans.length === 0}>
                      <summary><strong>Novo plano</strong></summary>
                      <div style={{ marginBlockStart: "1rem" }}>
                        <PlanEditor motorcycleId={id} modality={modality} />
                      </div>
                    </details>
                  </>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
