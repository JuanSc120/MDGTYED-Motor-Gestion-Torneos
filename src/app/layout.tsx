import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MDGTYED — Motor de Gestión de Torneos Multideporte y Esports",
  description:
    "Plataforma competitiva modular en TypeScript y Next.js con Clean Architecture y patrones Builder, State y Strategy.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="dark">
      <body className="min-h-screen bg-[#0a0e17] text-slate-100 antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}
