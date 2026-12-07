import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/app/admin/auth";
import { AdminField, AdminPageHeader } from "@/components/admin/ui";
import { ActionButton } from "../action-button";
import { removeMotorcycleImage, saveMotorcycleImage, setMotorcycleArchive, setMotorcyclePublication } from "../actions";
import { motorcycleStates, type AdminMotorcycle, type AdminMotorcycleImage } from "../data";
import { FleetNotice, MotorcycleEditor, type FleetSearchParams } from "../editor";
import { MotorcyclePhotoInput } from "../photo-input";

function MotorcycleGallery({ id, images }: { id: string; images: AdminMotorcycleImage[] }) {
  const nextPosition = Math.min(999, (images.at(-1)?.position ?? -1) + 1);

  return (
    <section className="adm-card adm-stack">
      <div>
        <h2>Galeria pública</h2>
        <p>A foto de menor posição será a principal no catálogo. Use somente imagens destinadas ao público.</p>
      </div>

      {images.length > 0 && (
        <div className="adm-form-grid">
          {images.map((image, index) => (
            <div key={image.id} className="adm-card adm-stack">
              {/* A galeria permite domínios HTTPS configurados pelo administrador. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.url} alt={image.alt} style={{ inlineSize: "100%", aspectRatio: "16 / 9", objectFit: "cover", borderRadius: ".5rem" }} />
              {index === 0 && <span className="adm-badge" data-tone="green">Foto principal</span>}
              <form className="adm-stack" action={saveMotorcycleImage.bind(null, id, image.id)}>
                <AdminField label="Descrição da foto">
                  <input name="alt" required maxLength={160} defaultValue={image.alt} />
                </AdminField>
                <AdminField label="Posição">
                  <input name="position" type="number" min={0} max={999} required defaultValue={image.position} />
                </AdminField>
                <label><input name="illustrative" type="checkbox" defaultChecked={image.illustrative} /> Identificar como ilustrativa</label>
                <div className="adm-actions"><ActionButton secondary>Salvar foto</ActionButton></div>
              </form>
              <form action={removeMotorcycleImage.bind(null, id, image.id)}>
                <ActionButton secondary>Remover foto</ActionButton>
              </form>
            </div>
          ))}
        </div>
      )}

      <form className="adm-stack" action={saveMotorcycleImage.bind(null, id, null)}>
        <h3>Adicionar foto</h3>
        <div className="adm-form-grid">
          <AdminField label="Arquivo da foto" hint="JPG, PNG, WebP ou AVIF, até 4 MB.">
            <MotorcyclePhotoInput />
          </AdminField>
          <AdminField label="Ou endereço HTTPS da imagem">
            <input name="url" type="url" maxLength={2_048} placeholder="https://" />
          </AdminField>
          <AdminField label="Descrição da foto" hint="Descreva o que aparece para quem usa leitor de tela.">
            <input name="alt" required maxLength={160} placeholder="Vista lateral da motocicleta" />
          </AdminField>
          <AdminField label="Posição">
            <input name="position" type="number" min={0} max={999} required defaultValue={nextPosition} />
          </AdminField>
        </div>
        <label><input name="illustrative" type="checkbox" /> Identificar como ilustrativa</label>
        <div className="adm-actions"><ActionButton>Adicionar foto</ActionButton></div>
      </form>
    </section>
  );
}

export default async function MotorcyclePage({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: FleetSearchParams;
}) {
  const [admin, { id }, messages] = await Promise.all([requireAdmin(), params, searchParams]);
  if (!z.string().uuid().safeParse(id).success) notFound();

  const [motorcycleResult, imageResult] = await Promise.all([
    admin.supabase.from("motorcycles").select("*").eq("id", id).maybeSingle<AdminMotorcycle>(),
    admin.supabase.from("motorcycle_images").select("id,url,alt,position,illustrative")
      .eq("motorcycle_id", id).order("position").order("id").returns<AdminMotorcycleImage[]>(),
  ]);
  if (motorcycleResult.error || imageResult.error) throw new Error("Falha ao consultar a motocicleta.");
  const motorcycle = motorcycleResult.data;
  if (!motorcycle) notFound();

  return (
    <div className="adm-stack">
      <AdminPageHeader title={`${motorcycle.brand} ${motorcycle.model}`} description={`${motorcycle.fleet_code} · ${motorcycle.model_year} · ${motorcycleStates[motorcycle.status]}`}>
        <Link className="adm-button-secondary" href="/admin/motocicletas">Voltar à frota</Link>
        <Link className="adm-button" href={`/admin/planos/${id}`}>Configurar modalidades</Link>
      </AdminPageHeader>

      <FleetNotice params={messages} />
      <section className="adm-card adm-stack">
        <div className="adm-actions">
          <h2>Publicação</h2>
          <span className="adm-badge" data-tone={motorcycle.published ? "green" : undefined}>
            {motorcycle.archived_at ? "Arquivada" : motorcycle.published ? "Publicada" : "Rascunho"}
          </span>
        </div>
        <p>Gerencie a exibição no catálogo. O arquivamento preserva o histórico comercial da frota.</p>
        <div className="adm-actions">
          {!motorcycle.archived_at && (
            <form action={setMotorcyclePublication.bind(null, id, !motorcycle.published)}>
              <ActionButton>{motorcycle.published ? "Retirar do catálogo" : "Publicar no catálogo"}</ActionButton>
            </form>
          )}
          {motorcycle.published && (
            <Link className="adm-button-secondary" href={`/catalogo/${motorcycle.slug}`}>Ver página pública</Link>
          )}
          <form action={setMotorcycleArchive.bind(null, id, !motorcycle.archived_at)}>
            <ActionButton secondary>{motorcycle.archived_at ? "Restaurar motocicleta" : "Arquivar motocicleta"}</ActionButton>
          </form>
        </div>
      </section>
      <MotorcycleEditor motorcycle={motorcycle} />
      <MotorcycleGallery id={id} images={imageResult.data ?? []} />
    </div>
  );
}
