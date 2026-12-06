"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITENS = [
  { href: "/app", rotulo: "Visão geral" },
  { href: "/app/projetos", rotulo: "Projetos" },
  { href: "/app/equipe", rotulo: "Equipe" },
  { href: "/app/cobranca", rotulo: "Plano e cobrança" },
  { href: "/app/configuracoes", rotulo: "Configurações" },
];

export function Navegacao() {
  const atual = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto px-3 py-4 md:flex-col">
      {ITENS.map((i) => {
        const ativo = i.href === "/app" ? atual === "/app" : atual.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${ativo ? "bg-marca-50 text-marca-700" : "text-zinc-600 hover:bg-zinc-100"}`}
          >
            {i.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
