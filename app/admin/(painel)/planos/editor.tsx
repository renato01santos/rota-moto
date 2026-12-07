import { AdminField } from "@/components/admin/ui";
import { ActionButton } from "../motocicletas/action-button";
import { saveModality, savePlan } from "./actions";
import { monetaryMax } from "../motocicletas/data";
import { marabaDate, maximumPayments, type AdminModality, type AdminPlan, type ModalityKind } from "./data";

export function ModalityEditor({
  motorcycleId, kind, modality,
}: {
  motorcycleId: string;
  kind: ModalityKind;
  modality?: AdminModality;
}) {
  return (
    <form className="adm-stack" action={saveModality.bind(null, motorcycleId, kind)}>
      <label><input name="enabled" type="checkbox" defaultChecked={modality?.enabled ?? false} /> Habilitar modalidade no catálogo</label>

      {kind === "sale" && (
        <>
          <div className="adm-form-grid">
            <AdminField label="Preço de venda (R$)" hint="Obrigatório para habilitar a venda.">
              <input name="sale_price" type="number" min="0.01" max={monetaryMax} step="0.01" defaultValue={modality?.sale_price ?? ""} />
            </AdminField>
            <AdminField label="Preço promocional (R$)">
              <input name="promotional_price" type="number" min="0.01" max={monetaryMax} step="0.01" defaultValue={modality?.promotional_price ?? ""} />
            </AdminField>
          </div>
          <AdminField label="Condições de pagamento">
            <textarea name="payment_terms" rows={3} maxLength={5_000} defaultValue={modality?.payment_terms ?? ""} />
          </AdminField>
          <AdminField label="Documentação">
            <textarea name="documentation_terms" rows={3} maxLength={5_000} defaultValue={modality?.documentation_terms ?? ""} />
          </AdminField>
          <AdminField label="Responsabilidade pela transferência">
            <textarea name="transfer_terms" rows={3} maxLength={5_000} defaultValue={modality?.transfer_terms ?? ""} />
          </AdminField>
        </>
      )}

      <div className="adm-actions"><ActionButton>{modality || kind === "sale" ? "Salvar modalidade" : "Configurar modalidade"}</ActionButton></div>
    </form>
  );
}

export function PlanEditor({
  motorcycleId, modality, plan,
}: {
  motorcycleId: string;
  modality: AdminModality;
  plan?: AdminPlan;
}) {
  const rentToOwn = modality.kind === "rent_to_own";

  return (
    <form className="adm-stack" action={savePlan.bind(null, motorcycleId, modality.id, plan?.id ?? null)}>
      <div className="adm-form-grid">
        <AdminField label="Nome comercial">
          <input name="name" required maxLength={120} defaultValue={plan?.name ?? ""} />
        </AdminField>
        <AdminField label="Periodicidade">
          <select name="frequency" defaultValue={plan?.frequency ?? "weekly"}>
            <option value="weekly">Semanal</option>
            <option value="monthly">Mensal</option>
          </select>
        </AdminField>
        <AdminField label="Quantidade de pagamentos">
          <input name="payment_count" required type="number" min={1} max={maximumPayments} defaultValue={plan?.payment_count ?? 1} />
        </AdminField>
        <AdminField label="Valor por pagamento (R$)">
          <input name="payment_amount" required type="number" min="0.01" max={monetaryMax} step="0.01" defaultValue={plan?.payment_amount ?? ""} />
        </AdminField>
        <AdminField label="Caução reembolsável (R$)">
          <input name="deposit" type="number" min={0} max={monetaryMax} step="0.01" defaultValue={plan?.deposit ?? 0} />
        </AdminField>
        <AdminField label="Taxa inicial (R$)">
          <input name="initial_fee" type="number" min={0} max={monetaryMax} step="0.01" defaultValue={plan?.initial_fee ?? 0} />
        </AdminField>
        {rentToOwn && (
          <AdminField label="Valor residual da opção de compra (R$)">
            <input name="residual" type="number" min={0} max={monetaryMax} step="0.01" defaultValue={plan?.residual ?? 0} />
          </AdminField>
        )}
        <AdminField label="Prazo mínimo (semanas)">
          <input name="minimum_weeks" required type="number" min={1} max={10_000} defaultValue={plan?.minimum_weeks ?? 1} />
        </AdminField>
        <AdminField label="Limite de quilometragem (km)">
          <input name="mileage_limit" type="number" min={1} max={9_999_999} defaultValue={plan?.mileage_limit ?? ""} />
        </AdminField>
        <AdminField label="Área de circulação permitida">
          <input name="circulation_area" maxLength={300} defaultValue={plan?.circulation_area ?? ""} />
        </AdminField>
        <AdminField label="Início da vigência">
          <input name="starts_at" type="date" defaultValue={marabaDate(plan?.starts_at)} />
        </AdminField>
        <AdminField label="Fim da vigência">
          <input name="ends_at" type="date" defaultValue={marabaDate(plan?.ends_at)} />
        </AdminField>
      </div>
      <label><input name="active" type="checkbox" defaultChecked={plan?.active ?? true} /> Plano ativo</label>

      <AdminField label="Descrição do plano">
        <textarea name="description" rows={3} maxLength={5_000} defaultValue={plan?.description ?? ""} />
      </AdminField>
      <AdminField label="Serviços incluídos" hint="Informe um serviço por linha.">
        <textarea name="included_services" rows={3} defaultValue={plan?.included_services.join("\n")} />
      </AdminField>
      <div className="adm-form-grid">
        <AdminField label="Responsabilidades do locador">
          <textarea name="owner_responsibilities" rows={3} maxLength={5_000} defaultValue={plan?.owner_responsibilities ?? ""} />
        </AdminField>
        <AdminField label="Responsabilidades do locatário">
          <textarea name="customer_responsibilities" rows={3} maxLength={5_000} defaultValue={plan?.customer_responsibilities ?? ""} />
        </AdminField>
        {rentToOwn && (
          <AdminField label="Condições para aquisição">
            <textarea name="acquisition_terms" rows={3} maxLength={5_000} defaultValue={plan?.acquisition_terms ?? ""} />
          </AdminField>
        )}
        <AdminField label="Condições para encerramento antecipado">
          <textarea name="early_exit_terms" rows={3} maxLength={5_000} defaultValue={plan?.early_exit_terms ?? ""} />
        </AdminField>
        <AdminField label="Condições gerais">
          <textarea name="conditions" rows={3} maxLength={5_000} defaultValue={plan?.conditions ?? ""} />
        </AdminField>
      </div>
      <div className="adm-actions"><ActionButton>{plan ? "Salvar plano" : "Cadastrar plano"}</ActionButton></div>
    </form>
  );
}
