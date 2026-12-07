import { ArrowLeft, KeyRound } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AdminField, AdminNotice } from '@/components/admin/ui';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getAdmin } from '../auth';
import { signIn } from './actions';

const errors: Record<string, string> = {
  acesso: 'Este acesso exige um perfil de administrador.',
  credenciais: 'Confira o e-mail e a senha e tente novamente.',
};

export default async function AdminLogin({
  searchParams,
}: { searchParams: Promise<{ erro?: string }> }) {
  if (await getAdmin()) redirect('/admin');

  const { erro } = await searchParams;
  const configured = isSupabaseConfigured();
  const message = typeof erro === 'string' && Object.hasOwn(errors, erro) ? errors[erro] : undefined;

  return (
    <main className="adm-login">
      <section className="adm-card adm-login-card">
        <Link href="/" className="adm-login-back"><ArrowLeft size={16} /> Voltar ao site</Link>
        <div aria-hidden="true" className="adm-login-icon"><KeyRound size={23} /></div>
        <h1>Acesso administrativo</h1>
        <p>Entre com a conta autorizada a gerenciar a operação.</p>

        {!configured ? (
          <AdminNotice>
            O Supabase ainda precisa ser configurado para habilitar a entrada. Consulte as instruções de instalação no README do projeto.
          </AdminNotice>
        ) : (
          <form action={signIn} className="adm-stack">
            {message && <AdminNotice variant="error">{message}</AdminNotice>}
            <AdminField label="E-mail">
              <input name="email" type="email" autoComplete="username" required maxLength={254} />
            </AdminField>
            <AdminField label="Senha">
              <input name="password" type="password" autoComplete="current-password" required maxLength={1024} />
            </AdminField>
            <button type="submit" className="adm-button">Entrar no painel</button>
          </form>
        )}
      </section>
    </main>
  );
}
