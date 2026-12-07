import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { getCompanySettings } from "@/lib/inventory";
import "./site.css";

export const dynamic = "force-dynamic";

function hexColor(value: string | null | undefined, fallback: string) {
  return value && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
}

export async function generateMetadata(): Promise<Metadata> {
  const company = await getCompanySettings();
  const location = [company.city, company.state].filter(Boolean).join("/");
  return {
    title: {
      default: `${company.name} | Compra e locação de motocicletas`,
      template: `%s | ${company.name}`,
    },
    description: `Compare opções de compra à vista, locação e locação com opção de compra${location ? ` em ${location}` : ""}.`,
    icons: company.logo_url ? { icon: company.logo_url } : undefined,
  };
}

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const company = await getCompanySettings();
  const colors = {
    "--site-accent": hexColor(company.accent_color, "#c8f550"),
    "--site-bg": hexColor(company.primary_color, "#111211"),
  } as CSSProperties;

  return (
    <div className="site-shell" style={colors}>
      <a href="#conteudo" className="site-skip-link">Ir para o conteúdo</a>
      <SiteHeader company={company} />
      <main id="conteudo">{children}</main>
      <SiteFooter company={company} />
    </div>
  );
}
