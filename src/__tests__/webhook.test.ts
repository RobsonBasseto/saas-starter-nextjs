import { eq, like } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";
import Stripe from "stripe";

// Teste de integração: Postgres de verdade (DATABASE_URL); só a chamada à API do Stripe é simulada.
process.env.STRIPE_SECRET_KEY = "sk_test_falso";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_teste";
process.env.STRIPE_PRICE_PRO = "price_pro";
process.env.STRIPE_PRICE_EMPRESA = "price_emp";

const { db } = await import("@/db");
const { assinatura, eventoStripe, organization } = await import("@/db/schema");
const { stripe } = await import("@/lib/stripe");
const { POST } = await import("@/app/api/stripe/webhook/route");

const orgId = `org_teste_${Date.now()}`;
const assinador = new Stripe("sk_test_falso");

function subscription(preco: string, status = "active") {
  return {
    id: `sub_${orgId}`,
    object: "subscription",
    status,
    customer: `cus_${orgId}`,
    metadata: { organizacaoId: orgId },
    cancel_at_period_end: false,
    items: { data: [{ price: { id: preco }, current_period_end: 1_900_000_000 }] },
  } as unknown as Stripe.Subscription;
}

async function enviar(evento: object, assinatura?: string) {
  const corpo = JSON.stringify(evento);
  const header = assinatura ?? (await assinador.webhooks.generateTestHeaderStringAsync({ payload: corpo, secret: "whsec_teste" }));
  const req = { text: async () => corpo, headers: new Headers({ "stripe-signature": header }) } as unknown as NextRequest;
  return POST(req);
}

function evento(id: string, type: string, object: object) {
  return { id, object: "event", type, data: { object }, created: Math.floor(Date.now() / 1000) };
}

async function linha() {
  const [a] = await db.select().from(assinatura).where(eq(assinatura.organizacaoId, orgId));
  return a;
}

describe("webhook do Stripe", () => {
  const retrieve = vi.spyOn(stripe().subscriptions, "retrieve");

  beforeAll(async () => {
    await db.insert(organization).values({ id: orgId, name: "Org de teste", slug: orgId, createdAt: new Date() });
  });
  afterEach(() => retrieve.mockReset());
  afterAll(async () => {
    await db.delete(organization).where(eq(organization.id, orgId));
    await db.delete(eventoStripe).where(like(eventoStripe.id, `%${orgId}`));
  });

  it("recusa assinatura inválida", async () => {
    const res = await enviar(evento("evt_x", "customer.subscription.updated", {}), "t=1,v1=errado");
    expect(res.status).toBe(400);
  });

  it("checkout concluído ativa o plano a partir do preço cobrado", async () => {
    retrieve.mockResolvedValue(subscription("price_pro") as never);
    const res = await enviar(
      evento(`evt_checkout_${orgId}`, "checkout.session.completed", { object: "checkout.session", client_reference_id: orgId, subscription: `sub_${orgId}` }),
    );
    expect(res.status).toBe(200);
    expect(await linha()).toMatchObject({ plano: "pro", status: "active", stripeSubscriptionId: `sub_${orgId}` });
  });

  it("evento repetido é ignorado (idempotência)", async () => {
    retrieve.mockResolvedValue(subscription("price_emp") as never);
    const res = await enviar(evento(`evt_checkout_${orgId}`, "checkout.session.completed", { client_reference_id: orgId, subscription: `sub_${orgId}` }));
    expect(await res.json()).toMatchObject({ repetido: true });
    expect(retrieve).not.toHaveBeenCalled();
    expect((await linha()).plano).toBe("pro");
  });

  it("troca de plano pelo portal atualiza pelo estado atual da assinatura", async () => {
    retrieve.mockResolvedValue(subscription("price_emp") as never);
    await enviar(evento(`evt_upd_${orgId}`, "customer.subscription.updated", subscription("price_pro")));
    expect((await linha()).plano).toBe("empresa");
  });

  it("cancelamento volta para o grátis", async () => {
    retrieve.mockResolvedValue(subscription("price_emp", "canceled") as never);
    await enviar(evento(`evt_del_${orgId}`, "customer.subscription.deleted", subscription("price_emp", "canceled")));
    expect(await linha()).toMatchObject({ plano: "gratis", status: "canceled" });
  });

  it("falha no processamento libera o evento para nova tentativa", async () => {
    retrieve.mockRejectedValue(new Error("Stripe fora do ar"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const id = `evt_falha_${orgId}`;
    const res = await enviar(evento(id, "customer.subscription.updated", subscription("price_pro")));
    expect(res.status).toBe(500);
    expect(await db.select().from(eventoStripe).where(eq(eventoStripe.id, id))).toHaveLength(0);
  });

  it("ignora tipos de evento que não interessam", async () => {
    const res = await enviar(evento(`evt_outro_${orgId}`, "invoice.created", {}));
    expect(await res.json()).toMatchObject({ ignorado: true });
  });
});
