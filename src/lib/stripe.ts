import Stripe from "stripe";
import { ehPlano, planoDoPreco, type IdPlano } from "@/lib/planos";

/**
 * Sem STRIPE_SECRET_KEY o projeto roda em "modo simulação": o botão de assinar troca o plano na hora,
 * para dar para explorar tudo sem conta no Stripe. Com a chave de teste (sk_test_...) usa o Checkout real.
 */
export function stripeAtivo(env: Record<string, string | undefined> = process.env): boolean {
  return Boolean(env.STRIPE_SECRET_KEY);
}

let cliente: Stripe | null = null;
export function stripe(): Stripe {
  const chave = process.env.STRIPE_SECRET_KEY;
  if (!chave) throw new Error("STRIPE_SECRET_KEY não configurada.");
  cliente ??= new Stripe(chave);
  return cliente;
}

export interface DadosAssinatura {
  organizacaoId: string | null;
  plano: IdPlano;
  status: string;
  stripeCustomerId: string;
  stripeSubscriptionId: string;
  periodoFim: Date | null;
  cancelaNoFimDoPeriodo: boolean;
}

/**
 * Converte uma Subscription do Stripe no que o app guarda.
 * O plano vem do Price ID cobrado (troca de plano pelo portal muda o preço, não o metadata);
 * o metadata só é usado se o preço não for reconhecido.
 */
export function dadosDaSubscription(
  sub: Pick<Stripe.Subscription, "id" | "status" | "customer" | "metadata" | "cancel_at_period_end"> & {
    items: { data: Array<{ price: { id: string }; current_period_end?: number | null }> };
  },
  env: Record<string, string | undefined> = process.env,
): DadosAssinatura {
  const item = sub.items.data[0];
  const doMetadata = sub.metadata?.plano;
  const plano = planoDoPreco(item?.price.id, env) ?? (doMetadata && ehPlano(doMetadata) ? doMetadata : "gratis");
  const fim = item?.current_period_end;
  return {
    organizacaoId: sub.metadata?.organizacaoId ?? null,
    plano: sub.status === "canceled" ? "gratis" : plano,
    status: sub.status,
    stripeCustomerId: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
    stripeSubscriptionId: sub.id,
    periodoFim: fim ? new Date(fim * 1000) : null,
    cancelaNoFimDoPeriodo: Boolean(sub.cancel_at_period_end),
  };
}

export const EVENTOS_TRATADOS = [
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
] as const;
