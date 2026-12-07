import { redirect } from "next/navigation";
import { requireCustomer } from "@/lib/contracting";
import "@/app/admin/admin.css";

async function setPassword(form: FormData) {
  "use server";
  const { supabase } = await requireCustomer();
  const password = form.get("password");
  if (typeof password !== "string" || password.length < 12 || new TextEncoder().encode(password).length > 72 || password !== form.get("confirmation")) {
    redirect("/cliente/convite/senha?erro=1");
  }
  const { error } = await supabase.auth.updateUser({ password });
  redirect(error ? "/cliente/convite/senha?erro=1" : "/cliente?ok=1");
}

export default async function RetryPassword({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  await requireCustomer();
  const { erro } = await searchParams;
  return <main className="adm-app adm-stack container py-12">
    <h1 className="display-font text-5xl font-bold">Definir senha</h1>
    <form className="adm-card adm-stack max-w-md" action={setPassword}>
      {erro && <p role="alert">Não foi possível salvar. Confira a senha e tente novamente.</p>}
      <label className="adm-field">Nova senha<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></label>
      <label className="adm-field">Confirme a senha<input name="confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></label>
      <button className="adm-button">Salvar senha</button>
    </form>
  </main>;
}
