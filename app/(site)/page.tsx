import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Bike,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Handshake,
  KeyRound,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { MotorcycleCard } from "@/components/site/motorcycle-card";
import { commercialOptions, companyLocation } from "@/components/site/site-copy";
import { formatWhatsApp } from "@/lib/domain";
import { getCompanySettings, getInventory } from "@/lib/inventory";

const modalityIcons = { sale: Wallet, rental: CalendarDays, rent_to_own: KeyRound };

const steps = [
  { title: "Escolha a sua moto", description: "Conheça os modelos disponíveis e compare as opções de compra e locação.", icon: Bike },
  { title: "Simule e envie seu interesse", description: "Confira valores e condições, preencha o formulário e receba seu protocolo.", icon: ClipboardCheck },
  { title: "Converse com a equipe", description: "A equipe analisa sua solicitação e entra em contato para combinar os próximos passos.", icon: Handshake },
];

const faqs = [
  { question: "O envio do formulário já gera uma contratação?", answer: "O formulário registra uma manifestação de interesse sem cobrança. A equipe analisa a solicitação e combina as condições antes da contratação." },
  { question: "Como funciona a locação com opção de compra?", answer: "Você usa a motocicleta durante o plano e paga os aluguéis na periodicidade contratada. A transferência depende do cumprimento das condições contratuais e do exercício da opção de compra." },
  { question: "O que é caução?", answer: "É uma garantia separada do aluguel. O plano informa o valor e o contrato estabelece as condições para a devolução." },
  { question: "Quais documentos preciso apresentar?", answer: "A equipe solicita apenas os documentos necessários para analisar a modalidade escolhida. Para locação, informe no formulário se você possui CNH categoria A válida." },
  { question: "Onde posso circular com a motocicleta alugada?", answer: "Consulte a área de circulação na página do plano escolhido. A equipe confirma as condições com você durante a análise da proposta." },
];

export default async function Home() {
  const [company, inventory] = await Promise.all([getCompanySettings(), getInventory()]);
  const available = inventory.filter((motorcycle) => motorcycle.status === "available");
  const featured = available[0];
  const featuredImage = featured?.images[0];
  const demoHero = !featuredImage || (featuredImage.illustrative && featuredImage.url === "/images/bros-card.webp");
  const heroImage = demoHero ? "/images/bros-hero.webp" : featuredImage.url;
  const location = companyLocation(company);
  const whatsapp = formatWhatsApp(company.whatsapp);

  return (
    <>
      <section className="site-hero" aria-labelledby="site-hero-heading">
        <div className="site-hero-media">
          <Image
            src={heroImage}
            alt={demoHero ? "Motocicleta Honda NXR Bros 160 vermelha em estúdio, imagem ilustrativa" : (featuredImage?.alt || `${featured?.brand} ${featured?.model}`)}
            fill
            preload
            unoptimized
            sizes="(max-width: 740px) 100vw, 74vw"
          />
        </div>
        <div className="site-container site-hero-inner">
          <div className="site-hero-copy">
            {location && <div className="site-location"><MapPin size={15} aria-hidden="true" />{location}</div>}
            <h1 id="site-hero-heading">Sua próxima moto<br /><span>começa aqui.</span></h1>
            <p>Compre, alugue ou conquiste sua moto própria com planos que cabem no seu orçamento.</p>
            <div className="site-hero-actions">
              <Link className="site-button site-button-primary" href="/catalogo">Ver motocicletas <ArrowRight size={19} aria-hidden="true" /></Link>
              <Link className="site-button site-button-outline" href={whatsapp ?? "/#contato"} target={whatsapp ? "_blank" : undefined} rel={whatsapp ? "noopener noreferrer" : undefined}>
                <MessageCircle size={18} aria-hidden="true" /> {whatsapp ? "Fale no WhatsApp" : "Atendimento"}
              </Link>
            </div>
          </div>
          <div className="site-hero-bottom">
            <Link className="site-hero-scroll" href="#modalidades" aria-label="Conhecer as modalidades"><ArrowDown size={19} aria-hidden="true" /></Link>
            {featured && (
              <Link href={`/catalogo/${featured.slug}`} className="site-hero-vehicle">
                <span><strong>{featured.brand} {featured.model}</strong>{(demoHero || featuredImage?.illustrative) && <small>Imagem ilustrativa</small>}</span>
                <ArrowUpRight size={20} aria-hidden="true" />
              </Link>
            )}
            {!featured && demoHero && <span className="site-hero-vehicle"><small>Imagem ilustrativa</small></span>}
          </div>
        </div>
      </section>

      <section className="site-section site-modalities" id="modalidades" aria-labelledby="site-modalities-heading">
        <div className="site-container">
          <div className="site-section-heading">
            <span className="site-section-label">Modalidades</span>
            <h2 id="site-modalities-heading">Escolha como quer pilotar.</h2>
          </div>
          <div className="site-modality-grid">
            {commercialOptions.map((option) => {
              const Icon = modalityIcons[option.kind];
              return (
                <Link key={option.kind} href={`/catalogo?modalidade=${option.kind}`} className="site-modality-card">
                  <div className="site-modality-top"><span className="site-icon-box"><Icon size={25} aria-hidden="true" /></span><ArrowUpRight size={21} aria-hidden="true" /></div>
                  <h3>{option.title}</h3>
                  <p>{option.description}</p>
                  <span className="site-modality-action">{option.action} <ArrowRight size={16} aria-hidden="true" /></span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="site-section site-fleet" id="motocicletas" aria-labelledby="site-fleet-heading">
        <div className="site-container">
          <div className="site-section-heading site-heading-row">
            <div><span className="site-section-label">Nossa frota</span><h2 id="site-fleet-heading">Motos disponíveis.</h2></div>
            <Link href="/catalogo" className="site-button site-button-outline">Ver catálogo <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
          {featured ? <MotorcycleCard motorcycle={featured} featured /> : <p className="site-empty">Consulte o catálogo para acompanhar a disponibilidade das motocicletas.</p>}
        </div>
      </section>

      <section className="site-section site-how" id="como-funciona" aria-labelledby="site-how-heading">
        <div className="site-container">
          <div className="site-section-heading">
            <span className="site-section-label">Como funciona</span>
            <h2 id="site-how-heading">Da escolha à estrada.</h2>
          </div>
          <ol className="site-step-grid">
            {steps.map(({ title, description, icon: Icon }) => (
              <li key={title}>
                <span className="site-icon-box"><Icon size={25} aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ol>
          <div className="site-benefits" aria-label="Benefícios">
            <span><ShieldCheck size={19} aria-hidden="true" />Manifestação de interesse gratuita</span>
            <span><CheckCircle2 size={19} aria-hidden="true" />Valores e condições antes da solicitação</span>
            {location && <span><MapPin size={19} aria-hidden="true" />Atendimento em {location}</span>}
          </div>
        </div>
      </section>

      <section className="site-section site-faq" id="perguntas" aria-labelledby="site-faq-heading">
        <div className="site-container site-faq-grid">
          <div className="site-section-heading">
            <span className="site-section-label">Perguntas frequentes</span>
            <h2 id="site-faq-heading">Tire suas dúvidas.</h2>
            <Link className="site-text-link" href={whatsapp ?? "#contato"} target={whatsapp ? "_blank" : undefined} rel={whatsapp ? "noopener noreferrer" : undefined}>
              <MessageCircle size={18} aria-hidden="true" /> Fale com a equipe
            </Link>
          </div>
          <div>
            {faqs.map(({ question, answer }) => (
              <details className="site-faq-item" key={question}>
                <summary>{question}<ChevronDown size={20} aria-hidden="true" /></summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
