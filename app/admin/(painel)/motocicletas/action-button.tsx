"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

export function ActionButton({
  children,
  secondary = false,
}: {
  children: ReactNode;
  secondary?: boolean;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      className={secondary ? "adm-button-secondary" : "adm-button"}
      disabled={pending}
    >
      {pending ? "Salvando…" : children}
    </button>
  );
}
