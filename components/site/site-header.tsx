"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Menu, MessageCircle, MoveUpRight, X } from "lucide-react";
import { useState } from "react";
import { formatWhatsApp, type CompanySettings } from "@/lib/domain";

const navigation = [
  { href: "/catalogo", text: "Motocicletas" },
  { href: "/#modalidades", text: "Modalidades" },
  { href: "/#como-funciona", text: "Como funciona" },
  { href: "/#contato", text: "Contato" },
];

export function SiteBrand({ company }: { company: CompanySettings }) {
  return (
    <Link href="/" className="site-brand" aria-label={`${company.name} — início`}>
      {company.logo_url ? (
        <Image src={company.logo_url} alt="" width={35} height={35} unoptimized className="site-logo-image" />
      ) : (
        <span className="site-brand-icon"><MoveUpRight aria-hidden="true" strokeWidth={3} /></span>
      )}
      <span className="site-brand-name">{company.name}</span>
    </Link>
  );
}

export function SiteHeader({ company }: { company: CompanySettings }) {
  const [expanded, setExpanded] = useState(false);
  const whatsapp = formatWhatsApp(company.whatsapp);

  return (
    <header className="site-header">
      <div className="site-container site-header-inner">
        <SiteBrand company={company} />
        <button
          type="button"
          className="site-menu-toggle"
          aria-expanded={expanded}
          aria-controls="site-navigation"
          aria-label={expanded ? "Fechar menu" : "Abrir menu"}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
        <nav aria-label="Navegação principal" className="site-nav" data-expanded={expanded} id="site-navigation">
          {navigation.map(({ href, text }) => (
            <Link key={href} href={href} onClick={() => setExpanded(false)}>{text}</Link>
          ))}
        </nav>
        <Link
          href={whatsapp ?? "/#contato"}
          className="site-button site-button-outline site-header-chat"
          target={whatsapp ? "_blank" : undefined}
          rel={whatsapp ? "noopener noreferrer" : undefined}
          aria-label={whatsapp ? "Fale no WhatsApp" : "Consultar canais de atendimento"}
        >
          <MessageCircle size={17} aria-hidden="true" />
          <span>{whatsapp ? "WhatsApp" : "Atendimento"}</span>
          {whatsapp && <ArrowUpRight className="site-chat-arrow" size={14} aria-hidden="true" />}
        </Link>
      </div>
    </header>
  );
}
