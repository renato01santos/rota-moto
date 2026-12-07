import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MotorcycleDetail } from '@/components/site/motorcycle-detail';
import { getMotorcycle } from '@/lib/inventory';

type DetailPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ modalidade?: string | string[] }>;
};

export async function generateMetadata({ params }: DetailPageProps): Promise<Metadata> {
  const motorcycle = await getMotorcycle((await params).slug);

  if (!motorcycle) return { title: 'Motocicleta indisponível' };

  return {
    title: `${motorcycle.brand} ${motorcycle.model} ${motorcycle.model_year}`,
    description: motorcycle.description ?? undefined,
  };
}

export default async function MotorcyclePage({ params, searchParams }: DetailPageProps) {
  const [{ slug }, { modalidade }] = await Promise.all([params, searchParams]);
  const motorcycle = await getMotorcycle(slug);

  if (!motorcycle) notFound();

  const initialMode = motorcycle.modalities.find(
    (modality) => modality.enabled && modality.kind === modalidade,
  )?.kind;

  return <MotorcycleDetail motorcycle={motorcycle} initialMode={initialMode} />;
}
