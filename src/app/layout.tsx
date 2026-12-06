import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Starter SaaS", template: "%s · Starter SaaS" },
  description: "Base de SaaS multiempresa em Next.js: login, organizações, papéis, convites e planos com Stripe.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
