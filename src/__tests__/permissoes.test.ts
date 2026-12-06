import { describe, expect, it } from "vitest";
import { pode, type Acao } from "@/lib/permissoes";

const tabela: Array<[Acao, boolean, boolean, boolean]> = [
  // ação                  dono   admin  membro
  ["projeto:criar", true, true, true],
  ["projeto:excluir", true, true, false],
  ["equipe:convidar", true, true, false],
  ["equipe:remover", true, true, false],
  ["equipe:alterarPapel", true, false, false],
  ["organizacao:editar", true, true, false],
  ["cobranca:gerenciar", true, false, false],
];

describe("matriz de permissões", () => {
  it.each(tabela)("%s", (acao, dono, admin, membro) => {
    expect(pode("owner", acao)).toBe(dono);
    expect(pode("admin", acao)).toBe(admin);
    expect(pode("member", acao)).toBe(membro);
  });

  it("papel desconhecido ou ausente não pode nada", () => {
    expect(pode("superusuario", "projeto:criar")).toBe(false);
    expect(pode(null, "projeto:criar")).toBe(false);
    expect(pode(undefined, "cobranca:gerenciar")).toBe(false);
  });
});
