import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/barlow-condensed/800.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Rota Moto | Compra e locação de motos em Marabá", template: "%s | Rota Moto" },
  description: "Encontre a sua próxima moto em Marabá. Compare compra à vista, aluguel tradicional e aluguel com opção de compra.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
