import { describe, expect, it } from "vitest";
import { dadosDaSubscription } from "@/lib/stripe";

const env = { STRIPE_PRICE_PRO: "price_pro", STRIPE_PRICE_EMPRESA: "price_emp" };

function sub(sobrescrever: Partial<Parameters<typeof dadosDaSubscription>[0]> = {}) {
  return {
    id: "sub_1",
    status: "active" as const,
    customer: "cus_1",
    metadata: { organizacaoId: "org_1", plano: "pro" },
    cancel_at_period_end: false,
    items: { data: [{ price: { id: "price_pro" }, current_period_end: 1_800_000_000 }] },
    ...sobrescrever,
  };
}

describe("dadosDaSubscription", () => {
  it("lê plano, período e ids", () => {
    const d = dadosDaSubscription(sub(), env);
    expect(d).toMatchObject({ organizacaoId: "org_1", plano: "pro", status: "active", stripeCustomerId: "cus_1", stripeSubscriptionId: "sub_1" });
    expect(d.periodoFim?.toISOString()).toBe(new Date(1_800_000_000 * 1000).toISOString());
  });

  it("o preço cobrado vence o metadata (troca de plano pelo portal)", () => {
    const d = dadosDaSubscription(sub({ items: { data: [{ price: { id: "price_emp" } }] } }), env);
    expect(d.plano).toBe("empresa");
  });

  it("preço desconhecido cai no metadata", () => {
    const d = dadosDaSubscription(sub({ items: { data: [{ price: { id: "price_antigo" } }] } }), env);
    expect(d.plano).toBe("pro");
  });

  it("assinatura cancelada vira grátis", () => {
    expect(dadosDaSubscription(sub({ status: "canceled" }), env).plano).toBe("gratis");
  });

  it("aceita customer expandido e cancelamento agendado", () => {
    const d = dadosDaSubscription(sub({ customer: { id: "cus_2" } as never, cancel_at_period_end: true }), env);
    expect(d.stripeCustomerId).toBe("cus_2");
    expect(d.cancelaNoFimDoPeriodo).toBe(true);
  });
});
