import { PDFDocument, StandardFonts } from "pdf-lib";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabase } from "@/lib/supabase/server";

export async function GET(request: Request, context: { params: Promise<{ tipo: string; id: string }> }) {
  const { tipo, id } = await context.params;
  if (!z.uuid().safeParse(id).success || !["documento", "contrato", "assinado", "arquivo-contrato", "comprovante"].includes(tipo)) return new Response(null, { status: 404 });
  if (!isSupabaseConfigured()) return new Response(null, { status: 503 });
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response(null, { status: 401 });

  if (tipo === "comprovante") {
    const { data: admin } = await supabase.rpc("is_admin");
    if (!admin) return new Response(null, { status: 404 });
    const { data } = await supabase.from("payments").select("receipt_path").eq("id",id).maybeSingle();
    if (!data?.receipt_path) return new Response(null, { status: 404 });
    const { data: signed } = await supabase.storage.from("payment-receipts")
      .createSignedUrl(data.receipt_path,60,{download:"comprovante.pdf"});
    if (!signed?.signedUrl) return new Response(null, { status: 404 });
    return new Response(null,{status:303,headers:{Location:signed.signedUrl,"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"}});
  }

  if (tipo === "contrato") {
    const { data } = await supabase.from("contracts").select("contract_body").eq("id", id).maybeSingle();
    if (!data?.contract_body) return new Response(null, { status: 404 });
    const pdf = await PDFDocument.create();
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    let page = pdf.addPage([595, 842]);
    let y = 789;
    for (const paragraph of String(data.contract_body).split("\n")) {
      let line = "";
      const lines: string[] = [];
      for (const word of paragraph.trim().split(/\s+/)) {
        const block = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(block, 11) > 495 && line) {
          lines.push(line);
          line = word;
        } else line = block;
      }
      lines.push(line);
      for (const row of lines) {
        if (y < 48) {
          page = pdf.addPage([595, 842]);
          y = 789;
        }
        page.drawText(row, { x: 50, y, size: 11, font });
        y -= 17;
      }
    }
    const bytes = await pdf.save();
    return new Response(new Uint8Array(bytes), { headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${new URL(request.url).searchParams.get("visualizar") === "1" ? "inline" : "attachment"}; filename="contrato-rota-moto.pdf"`,
      "Cache-Control": "private, no-store",
    } });
  }

  const document = tipo === "documento";
  let path: string | null | undefined;
  if (tipo === "arquivo-contrato") {
    const { data: admin, error } = await supabase.rpc("is_admin");
    if (error || !admin) return new Response(null, { status: 404 });
    const { data: archive, error: archiveError } = await supabase.from("contract_archives").select("storage_path").eq("id", id).maybeSingle();
    if (archiveError) return new Response(null, { status: 503 });
    path = archive?.storage_path;
    if (!path) {
      const { data } = await supabase.from("contracts").select("signed_path").eq("id", id).maybeSingle();
      path = data?.signed_path;
    }
  } else {
    const column = document ? "storage_path" : "signed_path";
    const { data } = await supabase.from(document ? "customer_documents" : "contracts").select(column).eq("id", id).maybeSingle();
    path = data && (data as Record<string, string | null>)[column];
  }
  if (!path) return new Response(null, { status: 404 });
  const signed = await supabase.storage.from(document ? "customer-documents" : "contracts")
    .createSignedUrl(path, 60, { download: document ? "documento-rota-moto" : "contrato-assinado.pdf" });
  if (!signed.data?.signedUrl) return new Response(null, { status: 404 });
  return new Response(null, { status: 303, headers: { Location: signed.data.signedUrl, "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
}
