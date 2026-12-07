'use client';

import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Banknote,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Cog,
  Gauge,
  ImageOff,
  KeyRound,
  MapPin,
  Route,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import {
  calculatePlan,
  formatMoney,
  formatNumber,
  modalityLabels,
  motorcycleStatusLabels,
  type ModalityKind,
  type Motorcycle,
  type MotorcycleImage,
  type MotorcycleModality,
  type RentalPlan,
} from '@/lib/domain';
import './motorcycle-detail.css';

const modeOrder: ModalityKind[] = ['sale', 'rental', 'rent_to_own'];
const modeIcons = { sale: Banknote, rental: KeyRound, rent_to_own: Route };
const planDate = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' });

const modeCopy = {
  sale: { title: 'Compre à vista', action: 'Tenho interesse em comprar' },
  rental: { title: 'Alugue sua moto', action: 'Tenho interesse em alugar' },
  rent_to_own: { title: 'Alugue com opção de compra', action: 'Quero minha moto' },
};

function MotorcycleGallery({ images, title }: { images: MotorcycleImage[]; title: string }) {
  const [current, setCurrent] = useState(0);
  const image = images[current];

  function move(offset: number) {
    setCurrent((index) => (index + offset + images.length) % images.length);
  }

  return (
    <section className="md-gallery" aria-label="Fotos da motocicleta">
      <div className="md-photo-frame">
        {image ? (
          <Image
            src={image.url}
            alt={image.alt || title}
            fill
            unoptimized
            fetchPriority={current === 0 ? 'high' : 'auto'}
            sizes="(max-width: 830px) 94vw, 56vw"
          />
        ) : (
          <div className="md-photo-placeholder"><ImageOff size={24} />Fotos indisponíveis</div>
        )}
        {image?.illustrative && <span className="md-photo-label">Foto ilustrativa</span>}
        {images.length > 1 && (
          <div className="md-gallery-controls">
            <button type="button" aria-label="Foto anterior" onClick={() => move(-1)}><ChevronLeft size={20} /></button>
            <span aria-live="polite">{current + 1} / {images.length}</span>
            <button type="button" aria-label="Próxima foto" onClick={() => move(1)}><ChevronRight size={20} /></button>
          </div>
        )}
      </div>
      {images.length > 1 && (
        <div className="md-thumbnails">
          {images.map((item, index) => (
            <button key={item.id} type="button" aria-label={`Exibir foto ${index + 1}`} aria-pressed={current === index} onClick={() => setCurrent(index)}>
              <Image src={item.url} alt="" fill unoptimized sizes="72px" />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

type DetailRow = { label: string; value: string | number | null | undefined };

function DetailList({ rows, className }: { rows: DetailRow[]; className?: string }) {
  const filled = rows.filter(({ value }) => value !== null && value !== undefined && value !== '');
  if (!filled.length) return null;

  return (
    <dl className={className ?? 'md-list'}>
      {filled.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function ProposalLink({ motorcycle, mode, plan }: { motorcycle: Motorcycle; mode: ModalityKind; plan?: RentalPlan }) {
  if (motorcycle.status !== 'available') {
    return <p className="md-unavailable">Propostas indisponíveis para esta motocicleta no momento.</p>;
  }

  const query = new URLSearchParams({ moto: motorcycle.slug, modalidade: mode });
  if (plan) query.set('plano', plan.id);

  return (
    <Link className="md-button" href={`/proposta?${query}`}>
      {modeCopy[mode].action}<ArrowRight size={19} aria-hidden="true" />
    </Link>
  );
}

function SaleDetails({ motorcycle, modality }: { motorcycle: Motorcycle; modality: MotorcycleModality }) {
  const { sale_price: original, promotional_price: promotional } = modality;
  const hasDiscount = original !== null && promotional !== null && promotional < original;
  const price = hasDiscount ? promotional : original;

  return (
    <div className="md-plan-grid">
      <div className="md-pricing-card">
        <h3>Condições de compra</h3>
        <DetailList rows={[
          { label: 'Pagamento', value: modality.payment_terms || 'À vista' },
          { label: 'Documentação', value: modality.documentation_terms },
          { label: 'Despesas de transferência', value: modality.transfer_terms },
        ]} />
      </div>
      <div className="md-plan-total">
        <h3>Valor à vista</h3>
        {price !== null && price !== undefined ? (
          <>
            {hasDiscount && <p className="md-original-price"><s>{formatMoney(original)}</s><span>Desconto de {formatMoney(original - promotional)}</span></p>}
            <strong className="md-big-price">{formatMoney(price)}</strong>
            <ProposalLink motorcycle={motorcycle} mode="sale" />
          </>
        ) : <p className="md-muted">Valor ainda indisponível.</p>}
      </div>
    </div>
  );
}

function RentalDetails({ motorcycle, mode, plan }: { motorcycle: Motorcycle; mode: 'rental' | 'rent_to_own'; plan: RentalPlan }) {
  const amounts = calculatePlan(plan);
  const withPurchase = mode === 'rent_to_own';

  return (
    <>
      <div className="md-plan-grid">
        <div className="md-pricing-card">
          <h3>Valores do plano</h3>
          <DetailList className="md-rates" rows={[
            { label: 'Por semana', value: formatMoney(amounts.weekly) },
            { label: 'Equivalente diário', value: formatMoney(amounts.daily) },
            { label: 'Média mensal', value: formatMoney(amounts.monthly) },
          ]} />
          <DetailList rows={[
            { label: 'Frequência de pagamento', value: plan.frequency === 'monthly' ? 'Mensal' : 'Semanal' },
            { label: 'Quantidade de pagamentos', value: formatNumber(plan.payment_count) },
            { label: 'Valor por pagamento', value: formatMoney(plan.payment_amount) },
            { label: 'Prazo mínimo', value: plan.minimum_weeks ? `${formatNumber(plan.minimum_weeks)} ${plan.minimum_weeks === 1 ? 'semana' : 'semanas'}` : null },
            { label: 'Limite de quilometragem', value: plan.mileage_limit === null ? null : `${formatNumber(plan.mileage_limit)} km` },
            { label: 'Área de circulação', value: plan.circulation_area },
            { label: 'Total de aluguéis', value: withPurchase ? formatMoney(amounts.totalRent) : null },
            { label: 'Valor residual da opção de compra', value: withPurchase ? formatMoney(amounts.residual) : null },
            { label: 'Total para aquisição, sem caução', value: withPurchase ? formatMoney(amounts.acquisitionTotal) : null },
          ]} />
        </div>
        <div className="md-plan-total" aria-live="polite">
          <h3>Valor necessário no início</h3>
          <strong className="md-big-price">{formatMoney(amounts.initial)}</strong>
          <DetailList rows={[
            { label: 'Primeira parcela', value: formatMoney(amounts.firstPayment) },
            { label: 'Taxa inicial', value: plan.initial_fee ? formatMoney(plan.initial_fee) : null },
            { label: 'Subtotal não reembolsável', value: formatMoney(amounts.nonRefundableInitial) },
            { label: 'Caução reembolsável', value: formatMoney(plan.deposit) },
          ]} />
          <ProposalLink motorcycle={motorcycle} mode={mode} plan={plan} />
        </div>
      </div>
      <div className="md-conditions">
        <DetailList rows={[
          { label: 'Serviços inclusos', value: plan.included_services.join(', ') },
          { label: 'Responsabilidades do locador', value: plan.owner_responsibilities },
          { label: 'Responsabilidades do locatário', value: plan.customer_responsibilities },
          { label: 'Condições gerais', value: plan.conditions },
          { label: 'Condições para aquisição', value: withPurchase ? plan.acquisition_terms : null },
          { label: 'Encerramento antecipado', value: plan.early_exit_terms },
          { label: 'Vigência a partir de', value: plan.starts_at && planDate.format(new Date(plan.starts_at)) },
          { label: 'Vigência até', value: plan.ends_at && planDate.format(new Date(plan.ends_at)) },
        ]} />
        {withPurchase && <p className="md-ownership"><BadgeCheck size={20} aria-hidden="true" />A transferência da propriedade depende do cumprimento das condições contratuais e do exercício da opção de compra.</p>}
      </div>
    </>
  );
}

export function MotorcycleDetail({ motorcycle, initialMode }: { motorcycle: Motorcycle; initialMode?: ModalityKind }) {
  const modes = modeOrder.flatMap((kind) => motorcycle.modalities.filter((item) => item.enabled && item.kind === kind));
  const [selectedMode, setSelectedMode] = useState(initialMode ?? modes[0]?.kind);
  const [selectedPlanId, setSelectedPlanId] = useState<string>();
  const modality = modes.find((item) => item.kind === selectedMode) ?? modes[0];
  const plans = modality?.plans.filter((plan) => plan.active) ?? [];
  const plan = plans.find((item) => item.id === selectedPlanId) ?? plans[0];
  const title = `${motorcycle.brand} ${motorcycle.model}`;
  const location = `${motorcycle.city}, ${motorcycle.state}`;

  return (
    <article className="site-container md-page">
      <nav className="md-crumbs" aria-label="Caminho de navegação">
        <Link href="/catalogo"><ArrowLeft size={15} aria-hidden="true" />Ver catálogo</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{title}</span>
      </nav>

      <div className="md-intro">
        <MotorcycleGallery images={motorcycle.images} title={title} />
        <header className="md-intro-copy">
          <div className="md-badges">
            <span className={`md-status${motorcycle.status === 'available' ? ' md-status-available' : ''}`}>
              <span aria-hidden="true" />{motorcycleStatusLabels[motorcycle.status]}
            </span>
            <span className="md-location"><MapPin size={15} aria-hidden="true" />{location}</span>
          </div>
          <h1>{title}</h1>
          {motorcycle.version && <p className="md-version">{motorcycle.version}</p>}
          {motorcycle.description && <p className="md-description">{motorcycle.description}</p>}
          <ul className="md-quick-specs" aria-label="Características do veículo">
            <li><CalendarDays size={19} aria-hidden="true" />{motorcycle.model_year}</li>
            <li><Gauge size={19} aria-hidden="true" />{formatNumber(motorcycle.mileage)} km</li>
            {motorcycle.displacement && <li><Cog size={19} aria-hidden="true" />{formatNumber(motorcycle.displacement)} cc</li>}
          </ul>
          {modes.length > 0 && <a className="md-scroll-link" href="#modalidades">Ver modalidades<ArrowDown size={17} aria-hidden="true" /></a>}
        </header>
      </div>

      <section className="md-section" id="modalidades">
        <h2>Modalidades de negociação</h2>
        {modality ? (
          <>
            <div className="md-mode-row" role="group" aria-label="Selecionar modalidade">
              {modes.map(({ id, kind }) => {
                const Icon = modeIcons[kind];
                return (
                  <button type="button" key={id} aria-pressed={modality.kind === kind} onClick={() => { setSelectedMode(kind); setSelectedPlanId(undefined); }}>
                    <Icon size={21} aria-hidden="true" />{modalityLabels[kind]}
                  </button>
                );
              })}
            </div>
            <div className="md-offer">
              <h3 className="md-offer-title">{modeCopy[modality.kind].title}</h3>
              {modality.kind === 'sale' ? <SaleDetails motorcycle={motorcycle} modality={modality} /> : (
                plan ? (
                  <>
                    <div className="md-plan-options" role="group" aria-label="Selecionar plano">
                      {plans.map((item) => (
                        <button type="button" key={item.id} aria-pressed={plan.id === item.id} onClick={() => setSelectedPlanId(item.id)}>
                          <span>{item.name}</span>
                          <small>{formatMoney(item.payment_amount)} / {item.frequency === 'monthly' ? 'mês' : 'semana'}</small>
                        </button>
                      ))}
                    </div>
                    {plan.description && <p className="md-plan-description">{plan.description}</p>}
                    <RentalDetails motorcycle={motorcycle} mode={modality.kind} plan={plan} />
                  </>
                ) : <p className="md-muted">Nenhum plano ativo nesta modalidade.</p>
              )}
            </div>
          </>
        ) : <p className="md-muted">Nenhuma modalidade disponível para este veículo.</p>}
      </section>

      <section className="md-section md-specs">
        <div>
          <h2>Ficha técnica</h2>
          <DetailList className="md-spec-grid" rows={[
            { label: 'Ano de fabricação', value: motorcycle.manufacture_year },
            { label: 'Ano/modelo', value: motorcycle.model_year },
            { label: 'Quilometragem', value: `${formatNumber(motorcycle.mileage)} km` },
            { label: 'Combustível', value: motorcycle.fuel },
            { label: 'Cilindrada', value: motorcycle.displacement ? `${formatNumber(motorcycle.displacement)} cc` : null },
            { label: 'Cor', value: motorcycle.color },
            { label: 'Conservação', value: motorcycle.condition },
            { label: 'Localização', value: location },
          ]} />
        </div>
        {!!motorcycle.benefits.length && (
          <div className="md-benefits">
            <h2>Benefícios inclusos</h2>
            <ul>
              {motorcycle.benefits.map((benefit) => <li key={benefit}><BadgeCheck size={19} aria-hidden="true" />{benefit}</li>)}
            </ul>
          </div>
        )}
      </section>
    </article>
  );
}
