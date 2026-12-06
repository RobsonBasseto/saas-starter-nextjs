import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { BarraUso } from "@/components/barra-uso";
import { BotaoEnviar, FormAcao } from "@/components/formulario";
import { db } from "@/db";
import { projeto, user } from "@/db/schema";
import { exigirContexto } from "@/lib/contexto";
import { pode } from "@/lib/permissoes";
import { cabeMais } from "@/lib/planos";
import { criarProjeto, excluirProjeto } from "./acoes";

export const metadata: Metadata = { title: "Projetos" };

export default async function Projetos() {
  const ctx = await exigirContexto();
  const lista = await db
    .select({ id: projeto.id, nome: projeto.nome, descricao: projeto.descricao, criadoEm: projeto.criadoEm, autor: user.name })
    .from(projeto)
    .leftJoin(user, eq(projeto.criadoPor, user.id))
    .where(eq(projeto.organizacaoId, ctx.organizacao.id))
    .orderBy(desc(projeto.criadoEm));

  const noLimite = !cabeMais(ctx.plano.limites.projetos, lista.length);
  const podeExcluir = pode(ctx.papel, "projeto:excluir");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Projetos</h1>
        <p className="text-sm text-zinc-500">O recurso de exemplo: troque pelo que o seu produto faz. O limite vem do plano.</p>
      </div>

      <div className="cartao space-y-4">
        <BarraUso rotulo="Projetos no plano" uso={lista.length} limite={ctx.plano.limites.projetos} />
        {noLimite ? (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800" data-testid="aviso-limite">
            Você chegou ao limite do plano {ctx.plano.nome}.{" "}
            <Link href="/app/cobranca" className="font-semibold underline">Fazer upgrade</Link>
          </p>
        ) : null}
        <FormAcao acao={criarProjeto} className="grid gap-3 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end">
          <div>
            <label className="rotulo" htmlFor="nome">Nome</label>
            <input id="nome" name="nome" required minLength={2} maxLength={80} className="campo" />
          </div>
          <div>
            <label className="rotulo" htmlFor="descricao">Descrição (opcional)</label>
            <input id="descricao" name="descricao" maxLength={500} className="campo" />
          </div>
          <BotaoEnviar>Criar projeto</BotaoEnviar>
        </FormAcao>
      </div>

      <div className="cartao p-0">
        {lista.length === 0 ? (
          <p className="p-5 text-sm text-zinc-500">Nenhum projeto ainda.</p>
        ) : (
          <ul className="divide-y divide-zinc-100" data-testid="lista-projetos">
            {lista.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4 px-5 py-3">
                <div className="min-w-0">
                  <p className="font-medium">{p.nome}</p>
                  <p className="truncate text-sm text-zinc-500">
                    {p.descricao ? `${p.descricao} · ` : ""}
                    {p.autor ?? "alguém"} em {p.criadoEm.toLocaleDateString("pt-BR")}
                  </p>
                </div>
                {podeExcluir && (
                  <form action={excluirProjeto}>
                    <input type="hidden" name="id" value={p.id} />
                    <BotaoEnviar className="text-sm text-red-600 hover:underline" pendente="...">Excluir</BotaoEnviar>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
