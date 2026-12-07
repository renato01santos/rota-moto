import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CatalogFilters } from "@/components/site/catalog-filters";
import type { ModalityKind } from "@/lib/domain";
import { getInventory } from "@/lib/inventory";

export const metadata: Metadata = {
  title: "Catálogo de motocicletas",
  description: "Compare motocicletas e encontre a condição de compra ou locação para você.",
};

export default async function Catalog({ searchParams }: { searchParams: Promise<{ modalidade?: string | string[] }> }) {
  const [inventory, query] = await Promise.all([getInventory(), searchParams]);
  const kinds: ModalityKind[] = ["sale", "rental", "rent_to_own"];
  const initialModality = kinds.find((kind) => kind === query.modalidade);

  return (
    <div className="site-container site-catalog">
      <nav className="site-breadcrumb" aria-label="Você está em">
        <Link href="/">Início</Link><ChevronRight size={15} aria-hidden="true" /><span aria-current="page">Motocicletas</span>
      </nav>
      <div className="site-page-heading">
        <h1>Motocicletas.</h1>
        <p>Compare os modelos e encontre a condição de compra ou locação para você.</p>
      </div>
      <CatalogFilters key={initialModality ?? "all"} inventory={inventory} initialModality={initialModality} />
    </div>
  );
}
