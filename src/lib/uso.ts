import { and, count, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { assinatura, invitation, member, projeto } from "@/db/schema";
import { planoEfetivo, type Plano } from "@/lib/planos";

export async function assinaturaDaOrganizacao(organizacaoId: string) {
  const [linha] = await db.select().from(assinatura).where(eq(assinatura.organizacaoId, organizacaoId)).limit(1);
  return linha ?? null;
}

export async function planoDaOrganizacao(organizacaoId: string): Promise<Plano> {
  const a = await assinaturaDaOrganizacao(organizacaoId);
  return planoEfetivo(a?.plano, a?.status);
}

export interface Uso {
  membros: number;
  convitesPendentes: number;
  projetos: number;
}

export async function usoDaOrganizacao(organizacaoId: string): Promise<Uso> {
  const [[m], [c], [p]] = await Promise.all([
    db.select({ n: count() }).from(member).where(eq(member.organizationId, organizacaoId)),
    db
      .select({ n: count() })
      .from(invitation)
      .where(
        and(
          eq(invitation.organizationId, organizacaoId),
          eq(invitation.status, "pending"),
          gt(invitation.expiresAt, new Date()),
        ),
      ),
    db.select({ n: count() }).from(projeto).where(eq(projeto.organizacaoId, organizacaoId)),
  ]);
  return { membros: m.n, convitesPendentes: c.n, projetos: p.n };
}
