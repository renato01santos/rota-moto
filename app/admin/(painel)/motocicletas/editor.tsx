import { AdminField, AdminNotice } from "@/components/admin/ui";
import { ActionButton } from "./action-button";
import { saveMotorcycle } from "./actions";
import { monetaryMax, motorcycleStates, states, type AdminMotorcycle } from "./data";

const messages = {
  dados: "Confira os campos obrigatórios, os anos e os valores.",
  duplicado: "O código de frota ou o endereço público já está em uso.",
  salvar: "Não foi possível salvar a motocicleta.",
  publicacao: "Não foi possível alterar a publicação da motocicleta.",
  reservada: "Libere a reserva na proposta antes de mudar o status ou arquivar a motocicleta.",
  arquivamento: "Não foi possível alterar o arquivamento da motocicleta.",
  "foto-dados": "Informe a descrição e uma posição válida para a foto.",
  "foto-salvar": "Não foi possível salvar a foto.",
  "foto-arquivo": "Escolha um arquivo JPG, PNG, WebP ou AVIF de até 4 MB.",
  "foto-origem": "Selecione um arquivo ou informe um endereço HTTPS para a foto.",
  "foto-upload": "Falha no envio da foto ao armazenamento.",
  "foto-remover": "Não foi possível remover a foto.",
  "foto-armazenamento": "A foto saiu da galeria, mas o arquivo não pôde ser excluído do armazenamento.",
  criada: "Motocicleta cadastrada. Configure os planos antes de publicar.",
  atualizada: "Dados da motocicleta atualizados.",
  publicada: "Motocicleta publicada no catálogo.",
  despublicada: "Motocicleta retirada do catálogo.",
  arquivada: "Motocicleta arquivada e retirada do catálogo.",
  restaurada: "Motocicleta restaurada. A publicação pode ser feita nesta página.",
  "foto-salva": "Foto salva.",
  "foto-removida": "Foto removida.",
};

export type FleetSearchParams = Promise<Record<string, string | string[] | undefined>>;

export function FleetNotice({ params }: { params: Awaited<FleetSearchParams> }) {
  const key = params.erro || params.sucesso;
  const message = typeof key === "string" && Object.hasOwn(messages, key)
    ? messages[key as keyof typeof messages]
    : null;

  if (!message) return null;
  return <AdminNotice variant={params.erro ? "error" : "success"}>{message}</AdminNotice>;
}

export function MotorcycleEditor({ motorcycle }: { motorcycle?: AdminMotorcycle }) {
  const editorAction = saveMotorcycle.bind(null, motorcycle?.id ?? null);
  const acquisitionValues = [
    { name: "acquisition_cost", label: "Valor de aquisição", value: motorcycle?.acquisition_cost },
    { name: "asset_value", label: "Valor patrimonial", value: motorcycle?.asset_value },
    { name: "fipe_value", label: "Valor FIPE", value: motorcycle?.fipe_value },
    { name: "preparation_cost", label: "Despesas de preparação", value: motorcycle?.preparation_cost },
  ];

  return (
    <form action={editorAction} className="adm-stack">
      <section className="adm-card adm-stack">
        <div>
          <h2>Informações e vitrine</h2>
          <p>Identifique a moto e preencha as informações utilizadas no catálogo.</p>
        </div>
        <div className="adm-form-grid">
          <AdminField label="Código da frota">
            <input name="fleet_code" required maxLength={40} defaultValue={motorcycle?.fleet_code} />
          </AdminField>
          <AdminField label="Status operacional">
            <select name="status" defaultValue={motorcycle?.status ?? "available"}>
              {Object.entries(motorcycleStates).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </AdminField>
          <AdminField label="Marca">
            <input name="brand" required maxLength={80} defaultValue={motorcycle?.brand} />
          </AdminField>
          <AdminField label="Modelo">
            <input name="model" required maxLength={100} defaultValue={motorcycle?.model} />
          </AdminField>
          <AdminField label="Versão">
            <input name="version" maxLength={120} defaultValue={motorcycle?.version ?? ""} />
          </AdminField>
          <AdminField label="URL do catálogo" hint="Apenas letras minúsculas, números e hífens. Se estiver vazio, será gerado pelo modelo e pelo código da frota.">
            <input
              name="slug"
              maxLength={120}
              pattern="[a-z0-9]+(?:\x2d[a-z0-9]+)*"
              placeholder="honda-nxr-bros-160-2021"
              title="Use letras minúsculas, números e hífens."
              defaultValue={motorcycle?.slug}
            />
          </AdminField>
          <AdminField label="Ano de fabricação">
            <input name="manufacture_year" type="number" min={1900} max={2200} required defaultValue={motorcycle?.manufacture_year} />
          </AdminField>
          <AdminField label="Ano/modelo">
            <input name="model_year" type="number" min={1900} max={2200} required defaultValue={motorcycle?.model_year} />
          </AdminField>
          <AdminField label="Quilometragem (km)">
            <input name="mileage" type="number" min={0} max={9_999_999} required defaultValue={motorcycle?.mileage} />
          </AdminField>
          <AdminField label="Cilindrada (cc)">
            <input name="displacement" type="number" min={1} max={9_999} required defaultValue={motorcycle?.displacement} />
          </AdminField>
          <AdminField label="Combustível">
            <input name="fuel" maxLength={120} placeholder="Flex" defaultValue={motorcycle?.fuel ?? ""} />
          </AdminField>
          <AdminField label="Cor">
            <input name="color" maxLength={120} defaultValue={motorcycle?.color ?? ""} />
          </AdminField>
          <AdminField label="Estado de conservação">
            <input name="condition" maxLength={120} defaultValue={motorcycle?.condition ?? ""} />
          </AdminField>
          <AdminField label="Cidade">
            <input name="city" required maxLength={100} defaultValue={motorcycle?.city ?? "Marabá"} />
          </AdminField>
          <AdminField label="Estado">
            <select name="state" defaultValue={motorcycle?.state ?? "PA"}>
              {states.map((state) => <option key={state} value={state}>{state}</option>)}
            </select>
          </AdminField>
        </div>
        <AdminField label="Descrição comercial">
          <textarea name="description" rows={4} maxLength={5_000} defaultValue={motorcycle?.description ?? ""} />
        </AdminField>
        <AdminField label="Benefícios incluídos" hint="Informe um benefício por linha.">
          <textarea name="benefits" rows={3} defaultValue={motorcycle?.benefits.join("\n")} />
        </AdminField>
      </section>

      <section className="adm-card adm-stack">
        <div>
          <h2>Dados internos</h2>
          <p>Documentação, custos e observações para a gestão da frota.</p>
        </div>
        <div className="adm-form-grid">
          <AdminField label="Placa">
            <input name="plate" maxLength={12} defaultValue={motorcycle?.plate ?? ""} />
          </AdminField>
          <AdminField label="RENAVAM">
            <input name="renavam" inputMode="numeric" maxLength={20} defaultValue={motorcycle?.renavam ?? ""} />
          </AdminField>
          <AdminField label="Chassi">
            <input name="chassis" maxLength={25} defaultValue={motorcycle?.chassis ?? ""} />
          </AdminField>
          <AdminField label="Data de aquisição">
            <input name="acquisition_date" type="date" defaultValue={motorcycle?.acquisition_date ?? ""} />
          </AdminField>
          {acquisitionValues.map(({ name, label, value }) => (
            <AdminField key={name} label={`${label} (R$)`}>
              <input name={name} type="number" min={0} max={monetaryMax} step="0.01" defaultValue={value ?? ""} />
            </AdminField>
          ))}
          <AdminField label="Situação documental">
            <textarea name="documentation_status" rows={2} maxLength={2_000} defaultValue={motorcycle?.documentation_status ?? ""} />
          </AdminField>
          <AdminField label="Seguro">
            <textarea name="insurance_info" rows={2} maxLength={2_000} defaultValue={motorcycle?.insurance_info ?? ""} />
          </AdminField>
          <AdminField label="Rastreador">
            <textarea name="tracker_info" rows={2} maxLength={2_000} defaultValue={motorcycle?.tracker_info ?? ""} />
          </AdminField>
          <AdminField label="Observações internas">
            <textarea name="notes" rows={2} maxLength={2_000} defaultValue={motorcycle?.notes ?? ""} />
          </AdminField>
        </div>
      </section>
      <div className="adm-actions">
        <ActionButton>{motorcycle ? "Salvar alterações" : "Cadastrar motocicleta"}</ActionButton>
      </div>
    </form>
  );
}
