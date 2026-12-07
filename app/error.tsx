"use client";

import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="container grid min-h-[65vh] place-content-center gap-4 py-16 text-center">
      <CircleAlert className="mx-auto size-8 text-primary" aria-hidden />
      <h1 className="display-font text-5xl font-bold">Página indisponível</h1>
      <p className="text-muted-foreground">Não conseguimos carregar esta página agora.</p>
      <Button onClick={reset} className="mx-auto">Tentar novamente</Button>
    </main>
  );
}
