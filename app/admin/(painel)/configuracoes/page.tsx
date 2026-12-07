import { Save } from 'lucide-react';
import { AdminField, AdminNotice, AdminPageHeader } from '@/components/admin/ui';
import { requireAdmin } from '@/app/admin/auth';
import { saveSettings, setSimulation } from './actions';

const states = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];

export default async function SettingsPage({
  searchParams,
}: { searchParams: Promise<{ erro?: string; salvo?: string; simulacao?: string }> }) {
  const { supabase } = await requireAdmin();
  const [{ data, error }, { erro, salvo, simulacao }, fleet] = await Promise.all([
    supabase.from('company_settings').select('*').eq('id', true).maybeSingle(),
    searchParams,
    supabase.from("motorcycles").select("id,fleet_code,brand,model,is_simulation").order("fleet_code").limit(500),
  ]);

  return (
    <div className="adm-stack">
      <AdminPageHeader title="Configurações" description="Edite a identidade da operação, os canais de atendimento e os textos públicos." />
      {error && <AdminNotice variant="error">Não foi possível carregar as configurações.</AdminNotice>}
      {erro && (
        <AdminNotice variant="error">
          {erro === 'dados' ? 'Confira o formato dos dados e preencha os campos obrigatórios.' : 'Não foi possível salvar as configurações.'}
        </AdminNotice>
      )}
      {salvo === '1' && <AdminNotice variant="success">Configurações salvas.</AdminNotice>}

      {!error && (
        <form action={saveSettings} className="adm-stack">
          <section className="adm-card adm-stack">
            <h2>Identidade</h2>
            <div className="adm-form-grid">
              <AdminField label="Nome comercial"><input name="name" required maxLength={120} defaultValue={data?.name ?? 'Rota Moto'} /></AdminField>
              <AdminField label="URL do logotipo" hint="Use uma URL HTTPS ou um caminho local."><input name="logo_url" maxLength={500} defaultValue={data?.logo_url ?? ''} /></AdminField>
              <AdminField label="Cor principal"><input type="color" name="primary_color" defaultValue={data?.primary_color ?? '#111315'} /></AdminField>
              <AdminField label="Cor de destaque"><input type="color" name="accent_color" defaultValue={data?.accent_color ?? '#c8f351'} /></AdminField>
            </div>
          </section>

          <section className="adm-card adm-stack">
            <h2>Atendimento</h2>
            <div className="adm-form-grid">
              <AdminField label="E-mail público"><input name="email" type="email" maxLength={254} defaultValue={data?.email ?? ''} /></AdminField>
              <AdminField label="Telefone"><input name="phone" type="tel" maxLength={30} defaultValue={data?.phone ?? ''} /></AdminField>
              <AdminField label="WhatsApp" hint="Inclua o código do país e o DDD. Exemplo 5591999999999."><input name="whatsapp" type="tel" maxLength={30} defaultValue={data?.whatsapp ?? ''} /></AdminField>
              <AdminField label="Endereço público"><input name="address" maxLength={250} defaultValue={data?.address ?? ''} /></AdminField>
              <AdminField label="Cidade"><input name="city" required maxLength={80} defaultValue={data?.city ?? 'Marabá'} /></AdminField>
              <AdminField label="Estado">
                <select name="state" defaultValue={data?.state ?? 'PA'}>{states.map((state) => <option key={state}>{state}</option>)}</select>
              </AdminField>
            </div>
          </section>

          <section className="adm-card adm-stack">
            <h2>Dados legais e privacidade</h2>
            <div className="adm-form-grid">
              <AdminField label="Nome legal"><input name="legal_name" maxLength={160} defaultValue={data?.legal_name ?? ''} /></AdminField>
              <AdminField label="CPF ou CNPJ da empresa"><input name="tax_id" maxLength={24} defaultValue={data?.tax_id ?? ''} /></AdminField>
              <AdminField label="Prazo de retenção em dias" hint="Registra a política da empresa para a revisão dos dados.">
                <input name="retention_days" type="number" min={1} max={3650} required defaultValue={data?.retention_days ?? 365} />
              </AdminField>
            </div>
            <AdminField label="Política de privacidade"><textarea name="privacy_policy" rows={8} maxLength={20000} defaultValue={data?.privacy_policy ?? ''} /></AdminField>
            <AdminField label="Termos de utilização"><textarea name="terms_of_use" rows={8} maxLength={20000} defaultValue={data?.terms_of_use ?? ''} /></AdminField>
          </section>

          <div><button type="submit" className="adm-button"><Save size={16} /> Salvar configurações</button></div>
        </form>
      )}

      <section className="adm-card adm-stack">
        <h2>Dados de teste</h2>
        <p>Marque a moto usada nos testes. Os contratos, recebimentos, cauções e despesas vinculados a ela ficam separados nos relatórios.</p>
        {simulacao === "salva" && <AdminNotice variant="success">Classificação atualizada.</AdminNotice>}
        {simulacao === "erro" && <AdminNotice variant="error">Não foi possível classificar a moto.</AdminNotice>}
        {fleet.error ? <AdminNotice variant="error">Não foi possível carregar os dados de teste.</AdminNotice> : fleet.data?.length ? <form className="adm-form-grid" action={setSimulation}>
          <AdminField label="Motocicleta"><select name="motorcycle" required><option value="">Selecione pela identificação da frota</option>
            {fleet.data.map(m=><option value={m.id} key={m.id}>{m.fleet_code} · {m.brand} {m.model}{m.is_simulation ? " · Simulação" : ""}</option>)}
          </select></AdminField>
          <AdminField label="Classificação"><select name="mode"><option value="simulation">Simulação</option><option value="real">Operação real</option></select></AdminField>
          <div><button type="submit" className="adm-button">Atualizar classificação</button></div>
        </form> : <p>Nenhuma motocicleta cadastrada.</p>}
        <p className="adm-muted">Alterar a classificação afeta os relatórios. Os cadastros e arquivos permanecem disponíveis para testes.</p>
      </section>
    </div>
  );
}
