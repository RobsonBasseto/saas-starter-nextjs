import { describe, expect, it } from "vitest";
import { cabeMais, ILIMITADO, planoDoPreco, planoEfetivo, PLANOS, textoLimite } from "@/lib/planos";

describe("planoEfetivo", () => {
  it("sem assinatura vale o grátis", () => {
    expect(planoEfetivo(null, null).id).toBe("gratis");
  });
  it("assinatura ativa ou em teste vale o plano pago", () => {
    expect(planoEfetivo("pro", "active").id).toBe("pro");
    expect(planoEfetivo("empresa", "trialing").id).toBe("empresa");
  });
  it.each(["past_due", "canceled", "unpaid", "incomplete"])("status %s volta para os limites do grátis", (status) => {
    expect(planoEfetivo("pro", status).id).toBe("gratis");
  });
  it("plano desconhecido vira grátis", () => {
    expect(planoEfetivo("ouro", "active").id).toBe("gratis");
  });
});

describe("cabeMais", () => {
  it("respeita o limite exato", () => {
    expect(cabeMais(3, 2)).toBe(true);
    expect(cabeMais(3, 3)).toBe(false);
    expect(cabeMais(3, 2, 2)).toBe(false);
  });
  it("ilimitado sempre cabe", () => {
    expect(cabeMais(ILIMITADO, 1_000_000)).toBe(true);
  });
});

describe("planoDoPreco", () => {
  const env = { STRIPE_PRICE_PRO: "price_pro", STRIPE_PRICE_EMPRESA: "price_emp" };
  it("mapeia o Price ID para o plano", () => {
    expect(planoDoPreco("price_pro", env)).toBe("pro");
    expect(planoDoPreco("price_emp", env)).toBe("empresa");
  });
  it("preço desconhecido ou vazio não vira plano", () => {
    expect(planoDoPreco("price_outro", env)).toBeNull();
    expect(planoDoPreco(undefined, env)).toBeNull();
    expect(planoDoPreco("", {})).toBeNull();
  });
});

it("limites crescem do grátis ao empresa", () => {
  expect(PLANOS.gratis.limites.projetos).toBeLessThan(PLANOS.pro.limites.projetos);
  expect(PLANOS.pro.limites.membros).toBeLessThan(PLANOS.empresa.limites.membros);
  expect(textoLimite(PLANOS.empresa.limites.membros)).toBe("ilimitado");
});
