import type { Metadata } from "next";
import { and, asc, eq, gt } from "drizzle-orm";
import { BarraUso } from "@/components/barra-uso";
import { BotaoEnviar, FormAcao, LinkCopiavel } from "@/components/formulario";
import { db } from "@/db";
import { invitation, member, user } from "@/db/schema";
import { exigirContexto } from "@/lib/contexto";
import { ehPapel, NOMES_PAPEIS, pode } from "@/lib/permissoes";
import { alterarPapel, cancelarConvite, convidar, removerMembro } from "./acoes";

export const metadata: Metadata = { title: "Equipe" };

export default async function Equipe() {
  const ctx = await exigirContexto();
  const [membros, convites] = await Promise.all([
    db
      .select({ id: member.id, papel: member.role, usuarioId: user.id, nome: user.name, email: user.email })
      .from(member)
      .innerJoin(user, eq(member.userId, user.id))
      .where(eq(member.organizationId, ctx.organizacao.id))
      .orderBy(asc(member.createdAt)),
    db
      .select()
      .from(invitation)
      .where(and(eq(invitation.organizationId, ctx.organizacao.id), eq(invitation.status, "pending"), gt(invitation.expiresAt, new Date())))
      .orderBy(asc(invitation.createdAt)),
  ]);

  const podeConvidar = pode(ctx.papel, "equipe:convidar");
  const podeAlterar = pode(ctx.papel, "equipe:alterarPapel");
  const base = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Equipe</h1>
        <p className="text-sm text-zinc-500">Quem tem acesso a {ctx.organizacao.nome}. Convites pendentes contam no limite.</p>
      </div>

      <div className="cartao space-y-4">
        <BarraUso rotulo="Pessoas (com convites)" uso={membros.length + convites.length} limite={ctx.plano.limites.membros} />
        {podeConvidar && (
          <FormAcao acao={convidar} className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
            <div>
              <label className="rotulo" htmlFor="email">Convidar por e-mail</label>
              <input id="email" name="email" type="email" required className="campo" placeholder="pessoa@empresa.com" />
            </div>
            <div>
              <label className="rotulo" htmlFor="papel">Papel</label>
              <select id="papel" name="papel" className="campo" defaultValue="member">
                <option value="member">Membro</option>
                <option value="admin">Administrador</option>
              </select>
            </div>
            <BotaoEnviar>Gerar convite</BotaoEnviar>
          </FormAcao>
        )}
      </div>

      <div className="cartao p-0">
        <ul className="divide-y divide-zinc-100" data-testid="lista-membros">
          {membros.map((m) => {
            const eu = m.usuarioId === ctx.usuario.id;
            const podeRemover =
              pode(ctx.papel, "equipe:remover") && !eu && m.papel !== "owner" && (ctx.papel === "owner" || m.papel === "member");
            return (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="font-medium">
                    {m.nome} {eu && <span className="text-xs text-zinc-400">(você)</span>}
                  </p>
                  <p className="truncate text-sm text-zinc-500">{m.email}</p>
                </div>
                <div className="flex items-center gap-3">
                  {podeAlterar && !eu && m.papel !== "owner" ? (
                    <form action={alterarPapel} className="flex gap-2">
                      <input type="hidden" name="id" value={m.id} />
                      <select name="papel" defaultValue={m.papel} className="campo py-1 text-xs" aria-label={`Papel de ${m.nome}`}>
                        <option value="member">Membro</option>
                        <option value="admin">Administrador</option>
                      </select>
                      <BotaoEnviar className="botao-secundario px-2 py-1 text-xs" pendente="...">Salvar</BotaoEnviar>
                    </form>
                  ) : (
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700">
                      {ehPapel(m.papel) ? NOMES_PAPEIS[m.papel] : m.papel}
                    </span>
                  )}
                  {podeRemover && (
                    <form action={removerMembro}>
                      <input type="hidden" name="id" value={m.id} />
                      <BotaoEnviar className="text-sm text-red-600 hover:underline" pendente="...">Remover</BotaoEnviar>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {convites.length > 0 && (
        <div className="cartao space-y-3">
          <h2 className="font-semibold">Convites pendentes</h2>
          {convites.map((c) => (
            <div key={c.id} className="space-y-2 border-t border-zinc-100 pt-3 first:border-0 first:pt-0">
              <div className="flex items-center justify-between text-sm">
                <span>
                  {c.email} · {ehPapel(c.role) ? NOMES_PAPEIS[c.role] : "Membro"} · expira em {c.expiresAt.toLocaleDateString("pt-BR")}
                </span>
                {podeConvidar && (
                  <form action={cancelarConvite}>
                    <input type="hidden" name="id" value={c.id} />
                    <BotaoEnviar className="text-sm text-red-600 hover:underline" pendente="...">Cancelar</BotaoEnviar>
                  </form>
                )}
              </div>
              {podeConvidar && <LinkCopiavel link={`${base}/convite/${c.id}`} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
