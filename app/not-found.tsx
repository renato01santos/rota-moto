import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <main className="container grid min-h-[65vh] place-content-center gap-4 py-16 text-center">
      <h1 className="display-font text-5xl font-bold">Página não encontrada</h1>
      <Button asChild className="mx-auto">
        <Link href="/"><ArrowLeft size={16} aria-hidden /> Voltar ao início</Link>
      </Button>
    </main>
  );
}
