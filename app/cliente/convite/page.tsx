import Link from "next/link";
import { z } from "zod";
import { InviteForm } from "./invite-form";
import "@/app/admin/admin.css";

export default async function CustomerInvite({ searchParams }: { searchParams: Promise<{ proposta?: string }> }) {
  const { proposta } = await searchParams;
  const parsed = z.uuid().safeParse(proposta);
  return <main className="adm-app adm-stack container py-12">
    <h1 className="display-font text-5xl font-bold">Ativar conta da Rota Moto</h1>
    {parsed.success ? <InviteForm proposal={parsed.data} /> : <p>O link de acesso está incompleto.</p>}
    <Link className="adm-link" href="/cliente">Voltar para a área do cliente</Link>
  </main>;
}
