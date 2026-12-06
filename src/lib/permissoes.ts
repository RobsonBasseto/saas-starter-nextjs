/** Papéis da organização (os mesmos do plugin de organização do Better Auth). */
export type Papel = "owner" | "admin" | "member";

export type Acao =
  | "projeto:criar"
  | "projeto:excluir"
  | "equipe:convidar"
  | "equipe:remover"
  | "equipe:alterarPapel"
  | "organizacao:editar"
  | "cobranca:gerenciar";

const MATRIZ: Record<Acao, Papel[]> = {
  "projeto:criar": ["owner", "admin", "member"],
  "projeto:excluir": ["owner", "admin"],
  "equipe:convidar": ["owner", "admin"],
  "equipe:remover": ["owner", "admin"],
  "equipe:alterarPapel": ["owner"],
  "organizacao:editar": ["owner", "admin"],
  "cobranca:gerenciar": ["owner"],
};

export const NOMES_PAPEIS: Record<Papel, string> = { owner: "Dono", admin: "Administrador", member: "Membro" };

export function ehPapel(valor: string | null | undefined): valor is Papel {
  return valor === "owner" || valor === "admin" || valor === "member";
}

export function pode(papel: string | null | undefined, acao: Acao): boolean {
  return ehPapel(papel) && MATRIZ[acao].includes(papel);
}
