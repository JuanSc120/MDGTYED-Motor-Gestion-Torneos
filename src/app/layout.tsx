import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MDGTYED — Motor de Gestión de Torneos y Estadísticas Deportivas",
  description:
    "Plataforma web modular en TypeScript y Next.js con patrones Builder, State y Strategy.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
