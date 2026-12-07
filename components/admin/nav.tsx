'use client';

import { Bike, Calculator, ChartNoAxesCombined, ClipboardList, CreditCard, LayoutDashboard, Settings, Signature, Wallet, Wrench } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { label: 'Motocicletas', href: '/admin/motocicletas', icon: Bike },
  { label: 'Planos comerciais', href: '/admin/planos', icon: Calculator },
  { label: 'Propostas', href: '/admin/propostas', icon: ClipboardList },
  { label: 'Contratos', href: '/admin/contratacao', icon: Signature },
  { label: 'Financeiro', href: '/admin/operacao/financeiro', icon: Wallet },
  { label: 'Pagamentos', href: '/admin/operacao/pagamentos', icon: CreditCard },
  { label: 'Manutenção', href: '/admin/operacao/manutencao', icon: Wrench },
  { label: 'Relatórios', href: '/admin/operacao/relatorios', icon: ChartNoAxesCombined },
  { label: 'Configurações', href: '/admin/configuracoes', icon: Settings },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="adm-nav" aria-label="Navegação administrativa">
      {links.map(({ label, href, icon: Icon }) => {
        const active = pathname === href || (href !== '/admin' && pathname.startsWith(href + '/'));
        return (
          <Link key={href} href={href} aria-current={active ? 'page' : undefined}>
            <Icon size={17} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
