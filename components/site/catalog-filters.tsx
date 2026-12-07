"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Bike, Filter, RotateCcw } from "lucide-react";
import { modalityLabels, motorcycleStatusLabels, type ModalityKind, type Motorcycle } from "@/lib/domain";
import { modalityPrice, MotorcycleCard } from "./motorcycle-card";

const modalityKinds: ModalityKind[] = ["sale", "rental", "rent_to_own"];

type Filters = {
  brand: string;
  model: string;
  year: string;
  kind: string;
  status: string;
  minimum: string;
  maximum: string;
};

const emptyFilters: Filters = { brand: "", model: "", year: "", kind: "", status: "", minimum: "", maximum: "" };

export function CatalogFilters({ inventory, initialModality }: { inventory: Motorcycle[]; initialModality?: ModalityKind }) {
  const [filters, setFilters] = useState<Filters>({ ...emptyFilters, kind: initialModality ?? "" });
  const [expanded, setExpanded] = useState(Boolean(initialModality));
  const minimum = filters.minimum === "" ? null : Number(filters.minimum);
  const maximum = filters.maximum === "" ? null : Number(filters.maximum);
  const negativePrice = (minimum != null && minimum < 0) || (maximum != null && maximum < 0);
  const invalidRange = negativePrice || (minimum != null && maximum != null && minimum > maximum);
  const brands = [...new Set(inventory.map(({ brand }) => brand))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const models = [...new Set(inventory.filter(({ brand }) => !filters.brand || filters.brand === brand).map(({ model }) => model))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const years = [...new Set(inventory.map(({ model_year }) => model_year))].sort((a, b) => b - a);
  const results = useMemo(() => {
    if (invalidRange) return [];
    return inventory.filter((motorcycle) => {
      if (filters.brand && motorcycle.brand !== filters.brand) return false;
      if (filters.model && motorcycle.model !== filters.model) return false;
      if (filters.year && String(motorcycle.model_year) !== filters.year) return false;
      if (filters.status && motorcycle.status !== filters.status) return false;

      const kinds = modalityKinds.filter((kind) => !filters.kind || filters.kind === kind);
      if (filters.kind && !motorcycle.modalities.some(({ kind, enabled }) => enabled && kind === filters.kind)) return false;
      return (minimum == null && maximum == null) || kinds
        .map((kind) => modalityPrice(motorcycle, kind))
        .some((price) => price != null && (minimum == null || price >= minimum) && (maximum == null || price <= maximum));
    });
  }, [inventory, filters, minimum, maximum, invalidRange]);

  const activeFilters = Object.values(filters).some(Boolean);

  function setFilter(name: keyof Filters, value: string) {
    setFilters((current) => name === "brand"
      ? { ...current, brand: value, model: "" }
      : { ...current, [name]: value }
    );
  }

  return (
    <>
      <div className="site-filter-panel">
        <div className="site-filter-top">
          <span className="site-filter-label"><Filter size={17} aria-hidden="true" /> Filtros</span>
          <button
            type="button"
            className="site-filter-toggle"
            aria-controls="catalogo-filtros"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            <Filter size={17} aria-hidden="true" /> {expanded ? "Ocultar filtros" : "Mostrar filtros"}
          </button>
          {activeFilters && (
            <button className="site-reset-filters" type="button" onClick={() => setFilters(emptyFilters)}>
              <RotateCcw size={15} aria-hidden="true" /> Limpar filtros
            </button>
          )}
        </div>
        <div id="catalogo-filtros" className="site-filter-fields" data-expanded={expanded}>
          <label>Marca
            <select value={filters.brand} onChange={(event) => setFilter("brand", event.target.value)}>
              <option value="">Todas as marcas</option>
              {brands.map((brand) => <option key={brand}>{brand}</option>)}
            </select>
          </label>
          <label>Modelo
            <select value={filters.model} onChange={(event) => setFilter("model", event.target.value)}>
              <option value="">Todos</option>
              {models.map((model) => <option key={model}>{model}</option>)}
            </select>
          </label>
          <label>Ano
            <select value={filters.year} onChange={(event) => setFilter("year", event.target.value)}>
              <option value="">Todos os anos</option>
              {years.map((year) => <option key={year}>{year}</option>)}
            </select>
          </label>
          <label>Modalidade
            <select value={filters.kind} onChange={(event) => setFilter("kind", event.target.value)}>
              <option value="">Todas</option>
              {modalityKinds.map((kind) => <option key={kind} value={kind}>{modalityLabels[kind]}</option>)}
            </select>
          </label>
          <label>Disponibilidade
            <select value={filters.status} onChange={(event) => setFilter("status", event.target.value)}>
              <option value="">Todos os status</option>
              {Object.entries(motorcycleStatusLabels).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
            </select>
          </label>
          <label>Preço mínimo (R$)
            <input value={filters.minimum} min="0" type="number" inputMode="decimal" placeholder="Sem mínimo" onChange={(event) => setFilter("minimum", event.target.value)} aria-invalid={invalidRange} />
          </label>
          <label>Preço máximo (R$)
            <input value={filters.maximum} min="0" type="number" inputMode="decimal" placeholder="Sem máximo" onChange={(event) => setFilter("maximum", event.target.value)} aria-invalid={invalidRange} />
          </label>
          {invalidRange && <p role="alert" className="site-range-error">{negativePrice ? "Informe preços a partir de zero." : "O preço mínimo deve ser menor ou igual ao preço máximo."}</p>}
        </div>
      </div>

      <div className="site-catalog-results">
        <p aria-live="polite">
          {results.length === 1 ? "1 motocicleta encontrada" : `${results.length} motocicletas encontradas`}
        </p>
        {results.length > 0 ? (
          <div className="site-cards" data-single={results.length === 1}>
            {results.map((motorcycle) => <MotorcycleCard key={motorcycle.id} motorcycle={motorcycle} featured={results.length === 1} headingLevel="h2" />)}
          </div>
        ) : (
          <div className="site-empty">
            <Bike size={31} aria-hidden="true" />
            <h2>{inventory.length ? "Nenhuma moto com esses filtros" : "Catálogo sem veículos publicados"}</h2>
            {inventory.length ? (
              <button type="button" className="site-button site-button-outline" onClick={() => setFilters(emptyFilters)}>Mostrar todas as motos</button>
            ) : (
              <Link href="/" className="site-button site-button-outline">Voltar ao início</Link>
            )}
          </div>
        )}
      </div>
    </>
  );
}
