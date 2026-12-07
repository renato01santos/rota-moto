import { Bike, ExternalLink, LogOut } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { AdminNav } from '@/components/admin/nav';
import { requireAdmin } from '../auth';
import { signOut } from '../login/actions';

export default async function AdminPanelLayout({ children }: { children: ReactNode }) {
  const { supabase, user } = await requireAdmin();
  const { data: settings } = await supabase.from('company_settings').select('name').eq('id', true).maybeSingle();

  return (
    <div className="adm-shell">
      <aside className="adm-sidebar">
        <Link href="/admin" className="adm-brand">
          <span><Bike size={20} /></span>
          <div>{settings?.name || 'Rota Moto'}<small>Painel administrativo</small></div>
        </Link>
        <AdminNav />
        <div className="adm-sidebar-footer">
          <Link href="/"><ExternalLink size={16} /> Visitar site</Link>
          <form action={signOut}>
            <button type="submit"><LogOut size={16} /> Sair</button>
          </form>
        </div>
      </aside>
      <div className="adm-workspace">
        <div className="adm-workspace-top"><span>Administração</span><span>{user.email}</span></div>
        <main className="adm-content">
          {children}
        </main>
      </div>
    </div>
  );
}
