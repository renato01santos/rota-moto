import Link from "next/link";
import { MapPin, Mail, MessageCircle, Phone } from "lucide-react";
import { formatWhatsApp, type CompanySettings } from "@/lib/domain";
import { SiteBrand } from "./site-header";
import { companyLocation } from "./site-copy";

export function SiteFooter({ company }: { company: CompanySettings }) {
  const whatsapp = formatWhatsApp(company.whatsapp);
  const location = companyLocation(company);
  const year = new Intl.DateTimeFormat("pt-BR", { year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date());
  return (
    <footer className="site-footer" id="contato">
      <div className="site-container">
        <div className="site-footer-columns">
          <div>
            <SiteBrand company={company} />
            <p>Venda e locação de motocicletas{location ? ` em ${location}` : ""}.</p>
          </div>
          <nav aria-label="Links da plataforma">
            <h2>Explore</h2>
            <Link href="/catalogo">Motocicletas</Link>
            <Link href="/#modalidades">Modalidades</Link>
            <Link href="/#como-funciona">Como funciona</Link>
            <Link href="/#perguntas">Perguntas frequentes</Link>
          </nav>
          <div className="site-footer-contacts">
            <h2>Contato</h2>
            {location && <span><MapPin size={17} aria-hidden="true" />{company.address ? `${company.address} · ${location}` : location}</span>}
            {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={17} aria-hidden="true" />WhatsApp</a>}
            {company.phone && <a href={`tel:${company.phone.replace(/[^+\d]/g, "")}`}><Phone size={17} aria-hidden="true" />{company.phone}</a>}
            {company.email && <a href={`mailto:${company.email}`}><Mail size={17} aria-hidden="true" />{company.email}</a>}
            {!whatsapp && !company.phone && !company.email && <p>Canais de atendimento ainda indisponíveis.</p>}
          </div>
        </div>
        <div className="site-footer-bottom">
          <span>© {year} {company.name}</span>
          <nav aria-label="Informações legais">
            <Link href="/privacidade">Política de privacidade</Link>
            <Link href="/termos">Termos de utilização</Link>
            <Link href="/admin">Área administrativa</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
