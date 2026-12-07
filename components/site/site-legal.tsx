import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function SiteLegal({ title, content, children }: { title: string; content?: string | null; children: ReactNode }) {
  return (
    <div className="site-container site-legal">
      <nav className="site-breadcrumb" aria-label="Você está em">
        <Link href="/">Início</Link><ChevronRight size={15} aria-hidden="true" /><span aria-current="page">{title}</span>
      </nav>
      <div className="site-page-heading"><h1>{title}</h1></div>
      <div className="site-legal-content">{content?.trim() ? <p className="site-legal-custom">{content}</p> : children}</div>
    </div>
  );
}
