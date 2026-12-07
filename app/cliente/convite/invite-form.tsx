"use client";

import { useActionState, useEffect, useState } from "react";
import { acceptInvite } from "./actions";

export function InviteForm({ proposal }: { proposal: string }) {
  const [token, setToken] = useState<string | null>(null);
  const [state, action, pending] = useActionState(acceptInvite, {});
  useEffect(() => {
    const hash = new URLSearchParams(location.hash.slice(1)).get("token_hash") ?? "";
    setToken(/^[a-zA-Z0-9_-]{32,200}$/.test(hash) ? hash : "");
    if (hash) history.replaceState(null, "", location.pathname + location.search);
  }, []);
  if (token === null) return <p>Conferindo convite…</p>;
  if (!token) return <p>Abra o link enviado pela equipe da Rota Moto para definir sua senha.</p>;
  return <form action={action} className="adm-card adm-stack max-w-md">
    <input type="hidden" name="proposta" value={proposal} />
    <input type="hidden" name="token_hash" value={token} />
    <label className="adm-field">Nova senha<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></label>
    <label className="adm-field">Confirme a senha<input name="confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></label>
    <p>Use pelo menos 12 caracteres.</p>
    {state.error && <p role="alert">{state.error}</p>}
    <button className="adm-button" disabled={pending}>{pending ? "Ativando…" : "Definir senha e entrar"}</button>
  </form>;
}
