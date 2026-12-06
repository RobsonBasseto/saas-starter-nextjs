import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { member, organization } from "@/db/schema";
import { auth } from "@/lib/auth";
import { ehPapel, type Papel } from "@/lib/permissoes";
import type { Plano } from "@/lib/planos";
import { assinaturaDaOrganizacao, planoDaOrganizacao } from "@/lib/uso";

export const sessaoAtual = cache(async () => auth.api.getSession({ headers: await headers() }));

export interface Contexto {
  usuario: { id: string; nome: string; email: string };
  organizacao: { id: string; nome: string; slug: string };
  papel: Papel;
  plano: Plano;
  assinatura: Awaited<ReturnType<typeof assinaturaDaOrganizacao>>;
}

/**
 * Ponto único de entrada das telas e ações da área logada.
 * A organização vem sempre da sessão (nunca do formulário), e o papel vem da tabela de membros.
 */
export const exigirContexto = cache(async (): Promise<Contexto> => {
  const sessao = await sessaoAtual();
  if (!sessao) redirect("/entrar");

  const usuarioId = sessao.user.id;
  const ativa = sessao.session.activeOrganizationId;

  const minhas = await db
    .select({ id: organization.id, nome: organization.name, slug: organization.slug, papel: member.role })
    .from(member)
    .innerJoin(organization, eq(member.organizationId, organization.id))
    .where(eq(member.userId, usuarioId))
    .orderBy(asc(member.createdAt));

  if (minhas.length === 0) redirect("/onboarding");

  let atual = minhas.find((o) => o.id === ativa);
  if (!atual) {
    atual = minhas[0];
    await auth.api.setActiveOrganization({ headers: await headers(), body: { organizationId: atual.id } }).catch(() => {});
  }

  const papel = ehPapel(atual.papel) ? atual.papel : "member";
  const [plano, a] = await Promise.all([planoDaOrganizacao(atual.id), assinaturaDaOrganizacao(atual.id)]);

  return {
    usuario: { id: usuarioId, nome: sessao.user.name, email: sessao.user.email },
    organizacao: { id: atual.id, nome: atual.nome, slug: atual.slug },
    papel,
    plano,
    assinatura: a,
  };
});

export async function organizacoesDoUsuario(usuarioId: string) {
  return db
    .select({ id: organization.id, nome: organization.name })
    .from(member)
    .innerJoin(organization, eq(member.organizationId, organization.id))
    .where(eq(member.userId, usuarioId))
    .orderBy(asc(organization.name));
}

export async function ehMembro(usuarioId: string, organizacaoId: string) {
  const [m] = await db
    .select({ id: member.id })
    .from(member)
    .where(and(eq(member.userId, usuarioId), eq(member.organizationId, organizacaoId)))
    .limit(1);
  return Boolean(m);
}
