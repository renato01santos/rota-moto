import { notFound, redirect } from 'next/navigation';
import { AdminNotice, AdminPageHeader } from '@/components/admin/ui';
import { requireAdmin } from '@/app/admin/auth';
import { Finance, Payments, Reports, type OperationsQuery } from '../screens';

export default async function OperationsSection({ params, searchParams }: {
  params: Promise<{ secao: string }>; searchParams: Promise<OperationsQuery>;
}) {
  const [{ secao }, query] = await Promise.all([params,searchParams]);
  if (['clientes','contratos','documentos'].includes(secao)) redirect('/admin/contratacao');
  if (secao === 'financeiro') return <Finance query={query} />;
  if (secao === 'pagamentos') return <Payments query={query} />;
  if (secao === 'relatorios') return <Reports query={query} />;
  if (secao !== 'manutencao') notFound();
  await requireAdmin();
  return <div className="adm-stack">
    <AdminPageHeader title="Manutenção" description="Revisões, vistorias e alertas de manutenção." />
    <AdminNotice>Os registros de manutenção e vistorias serão disponibilizados em uma próxima etapa da Fase 3.</AdminNotice>
  </div>;
}
