import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Bike, CalendarDays, Gauge, MapPin, Zap } from "lucide-react";
import {
  calculatePlan,
  formatMoney,
  formatNumber,
  modalityLabels,
  motorcycleStatusLabels,
  type Motorcycle,
  type ModalityKind,
} from "@/lib/domain";

export function modalityPrice(motorcycle: Motorcycle, kind: ModalityKind) {
  const modality = motorcycle.modalities.find((item) => item.enabled && item.kind === kind);
  if (!modality) return null;
  if (kind === "sale") return modality.promotional_price ?? modality.sale_price;
  const weekly = modality.plans.filter((plan) => plan.active).map((plan) => calculatePlan(plan).weekly);
  return weekly.length > 0 ? Math.min(...weekly) : null;
}

export function MotorcycleCard({
  motorcycle,
  featured = false,
  headingLevel: Heading = "h3",
}: {
  motorcycle: Motorcycle;
  featured?: boolean;
  headingLevel?: "h2" | "h3";
}) {
  const photo = motorcycle.images[0];
  const title = `${motorcycle.brand} ${motorcycle.model}`;
  const salePrice = modalityPrice(motorcycle, "sale");
  const rentalPrices = [modalityPrice(motorcycle, "rental"), modalityPrice(motorcycle, "rent_to_own")]
    .filter((price) => price != null);
  const rentalPrice = rentalPrices.length ? Math.min(...rentalPrices) : null;
  const location = [motorcycle.city, motorcycle.state].filter(Boolean).join(" / ");
  const details = [
    { label: String(motorcycle.model_year), Icon: CalendarDays },
    ...(motorcycle.mileage != null ? [{ label: `${formatNumber(motorcycle.mileage)} km`, Icon: Gauge }] : []),
    ...(motorcycle.displacement ? [{ label: `${motorcycle.displacement} cc`, Icon: Zap }] : []),
    ...(location ? [{ label: location, Icon: MapPin }] : []),
  ];

  return (
    <article className={featured ? "site-moto-card site-moto-featured" : "site-moto-card"}>
      <Link className="site-moto-media" href={`/catalogo/${motorcycle.slug}`} aria-label={`Ver detalhes da ${title}`}>
        {photo ? (
          <Image
            src={photo.url}
            alt={photo.alt || title}
            fill
            unoptimized
            sizes={featured ? "(max-width: 740px) 100vw, 54vw" : "(max-width: 720px) 100vw, (max-width: 1100px) 45vw, 33vw"}
          />
        ) : (
          <span className="site-moto-placeholder"><Bike size={48} aria-hidden="true" />Foto indisponível</span>
        )}
        <span className="site-moto-status" data-available={motorcycle.status === "available"}>
          <span aria-hidden="true" />
          {motorcycleStatusLabels[motorcycle.status]}
        </span>
        {photo?.illustrative && <span className="site-photo-label">Imagem ilustrativa</span>}
      </Link>
      <div className="site-moto-body">
        <div className="site-moto-title">
          <Heading>{title}</Heading>
          {motorcycle.condition && <span>{motorcycle.condition}</span>}
        </div>
        <ul className="site-moto-meta" aria-label="Informações da motocicleta">
          {details.map(({ label, Icon }) => <li key={label}><Icon size={16} aria-hidden="true" />{label}</li>)}
        </ul>
        <div className="site-moto-options">
          {motorcycle.modalities.filter(({ enabled }) => enabled).map(({ kind }) => <span key={kind}>{modalityLabels[kind]}</span>)}
        </div>
        {(salePrice != null || rentalPrice != null) && (
          <div className="site-moto-prices">
            {salePrice != null && (
              <div><span>Compra à vista</span><strong>{formatMoney(salePrice)}</strong></div>
            )}
            {rentalPrice != null && (
              <div><span>Locação a partir de</span><strong>{formatMoney(rentalPrice)}<small> / semana</small></strong></div>
            )}
          </div>
        )}
        <Link href={`/catalogo/${motorcycle.slug}`} className="site-moto-cta">
          Ver detalhes <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
