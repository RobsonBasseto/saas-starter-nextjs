import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { BarraUso } from "@/components/barra-uso";
import { db } from "@/db";
import { projeto } from "@/db/schema";
import { exigirContexto } from "@/lib/contexto";
import { usoDaOrganizacao } from "@/lib/uso";

export const metadata: Metadata = { title: "Visão geral" };

export default async function VisaoGeral() {
  const ctx = await exigirContexto();
  const [uso, recentes] = await Promise.all([
    usoDaOrganizacao(ctx.organizacao.id),
    db.select().from(projeto).where(eq(projeto.organizacaoId, ctx.organizacao.id)).orderBy(desc(projeto.criadoEm)).limit(5),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{ctx.organizacao.nome}</h1>
        <p className="text-sm text-zinc-500">Uso do plano {ctx.plano.nome} e últimos projetos.</p>
      </div>
      <div className="cartao space-y-5">
        <BarraUso rotulo="Pessoas na equipe" uso={uso.membros} limite={ctx.plano.limites.membros} />
        <BarraUso rotulo="Projetos" uso={uso.projetos} limite={ctx.plano.limites.projetos} />
        {ctx.plano.id === "gratis" && (
          <p className="text-sm text-zinc-600">
            Precisa de mais? <Link href="/app/cobranca" className="font-semibold text-marca-600 hover:underline">Conheça o plano Pro</Link>.
          </p>
        )}
      </div>
      <div className="cartao">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Projetos recentes</h2>
          <Link href="/app/projetos" className="text-sm font-semibold text-marca-600 hover:underline">Ver todos</Link>
        </div>
        {recentes.length === 0 ? (
          <p className="mt-3 text-sm text-zinc-500">Nenhum projeto ainda. Crie o primeiro em Projetos.</p>
        ) : (
          <ul className="mt-3 divide-y divide-zinc-100">
            {recentes.map((p) => (
              <li key={p.id} className="py-2 text-sm">{p.nome}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
