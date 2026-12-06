import { eq, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { assinatura, eventoStripe } from "@/db/schema";
import type { DadosAssinatura } from "@/lib/stripe";
import type { IdPlano } from "@/lib/planos";

/** Registra o evento; devolve false se ele já tinha sido processado (o Stripe reenvia eventos). */
export async function registrarEvento(id: string, tipo: string): Promise<boolean> {
  const linhas = await db.insert(eventoStripe).values({ id, tipo }).onConflictDoNothing().returning({ id: eventoStripe.id });
  return linhas.length > 0;
}

export async function esquecerEvento(id: string) {
  await db.delete(eventoStripe).where(eq(eventoStripe.id, id));
}

/** Acha a organização pela metadata, pela assinatura ou pelo cliente do Stripe, nessa ordem. */
export async function organizacaoDaAssinatura(d: DadosAssinatura): Promise<string | null> {
  if (d.organizacaoId) return d.organizacaoId;
  const [linha] = await db
    .select({ id: assinatura.organizacaoId })
    .from(assinatura)
    .where(or(eq(assinatura.stripeSubscriptionId, d.stripeSubscriptionId), eq(assinatura.stripeCustomerId, d.stripeCustomerId)))
    .limit(1);
  return linha?.id ?? null;
}

export async function salvarAssinatura(organizacaoId: string, d: DadosAssinatura) {
  const valores = {
    plano: d.plano,
    status: d.status,
    stripeCustomerId: d.stripeCustomerId,
    stripeSubscriptionId: d.stripeSubscriptionId,
    periodoFim: d.periodoFim,
    cancelaNoFimDoPeriodo: d.cancelaNoFimDoPeriodo ? 1 : 0,
    atualizadoEm: new Date(),
  };
  await db
    .insert(assinatura)
    .values({ organizacaoId, ...valores })
    .onConflictDoUpdate({ target: assinatura.organizacaoId, set: valores });
}

export async function salvarClienteStripe(organizacaoId: string, stripeCustomerId: string) {
  await db
    .insert(assinatura)
    .values({ organizacaoId, stripeCustomerId })
    .onConflictDoUpdate({ target: assinatura.organizacaoId, set: { stripeCustomerId, atualizadoEm: sql`now()` } });
}

/** Modo simulação: troca o plano direto, como se o webhook tivesse chegado. */
export async function simularPlano(organizacaoId: string, plano: IdPlano) {
  const periodoFim = plano === "gratis" ? null : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const valores = { plano, status: "active", periodoFim, cancelaNoFimDoPeriodo: 0, atualizadoEm: new Date() };
  await db
    .insert(assinatura)
    .values({ organizacaoId, ...valores })
    .onConflictDoUpdate({ target: assinatura.organizacaoId, set: valores });
}
