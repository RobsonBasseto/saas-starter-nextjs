import { describe, expect, it } from "vitest";
import { destinoSeguro, mensagemDeErro, slugDe } from "@/lib/texto";

describe("slugDe", () => {
  it("remove acentos e símbolos", () => {
    expect(slugDe("Açaí & Cia. Ltda", "x1y2")).toBe("acai-cia-ltda-x1y2");
  });
  it("nome só com símbolos ainda gera slug", () => {
    expect(slugDe("!!!", "abcd")).toBe("org-abcd");
  });
  it("sufixo aleatório evita colisão entre nomes iguais", () => {
    expect(slugDe("Loja")).not.toBe(slugDe("Loja"));
  });
});

describe("destinoSeguro", () => {
  it("aceita caminho interno", () => {
    expect(destinoSeguro("/convite/abc")).toBe("/convite/abc");
  });
  it.each(["https://malicioso.com", "//malicioso.com", "/\\malicioso.com", "", null, undefined])("recusa %s", (v) => {
    expect(destinoSeguro(v)).toBe("/app");
  });
});

describe("mensagemDeErro", () => {
  it("traduz erros conhecidos do Better Auth", () => {
    expect(mensagemDeErro({ body: { message: "Organization membership limit reached" } })).toBe("A equipe já está no limite do plano.");
  });
  it("usa a mensagem padrão quando não há nada", () => {
    expect(mensagemDeErro(null, "padrão")).toBe("padrão");
  });
});
