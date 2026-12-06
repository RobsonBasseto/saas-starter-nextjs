/**
 * Planos e limites num lugar só. A landing, a tela de cobrança e as regras de negócio leem daqui.
 * O valor cobrado de verdade vem do Price ID do Stripe (variáveis STRIPE_PRICE_*).
 */
export type IdPlano = "gratis" | "pro" | "empresa";

export interface Plano {
  id: IdPlano;
  nome: string;
  precoMensal: number;
  descricao: string;
  limites: { membros: number; projetos: number };
  recursos: string[];
  variavelPreco?: string;
}

export const ILIMITADO = Number.POSITIVE_INFINITY;

export const PLANOS: Record<IdPlano, Plano> = {
  gratis: {
    id: "gratis",
    nome: "Grátis",
    precoMensal: 0,
    descricao: "Para testar com calma.",
    limites: { membros: 2, projetos: 3 },
    recursos: ["2 pessoas na equipe", "3 projetos", "Suporte pela comunidade"],
  },
  pro: {
    id: "pro",
    nome: "Pro",
    precoMensal: 49,
    descricao: "Para equipes pequenas que estão crescendo.",
    limites: { membros: 10, projetos: 50 },
    recursos: ["10 pessoas na equipe", "50 projetos", "Suporte por e-mail"],
    variavelPreco: "STRIPE_PRICE_PRO",
  },
  empresa: {
    id: "empresa",
    nome: "Empresa",
    precoMensal: 149,
    descricao: "Sem limites para a operação inteira.",
    limites: { membros: ILIMITADO, projetos: ILIMITADO },
    recursos: ["Equipe ilimitada", "Projetos ilimitados", "Suporte prioritário"],
    variavelPreco: "STRIPE_PRICE_EMPRESA",
  },
};

export const PLANOS_PAGOS = [PLANOS.pro, PLANOS.empresa];

export function ehPlano(valor: string): valor is IdPlano {
  return valor in PLANOS;
}

/** Assinatura cancelada ou com pagamento falho volta aos limites do plano grátis. */
export function planoEfetivo(plano: string | null | undefined, status: string | null | undefined): Plano {
  if (!plano || !ehPlano(plano)) return PLANOS.gratis;
  if (status && !["active", "trialing"].includes(status)) return PLANOS.gratis;
  return PLANOS[plano];
}

export function cabeMais(limite: number, usoAtual: number, quantidade = 1): boolean {
  return usoAtual + quantidade <= limite;
}

export function textoLimite(limite: number): string {
  return limite === ILIMITADO ? "ilimitado" : String(limite);
}

/** Price ID do Stripe → plano. Usado pelo webhook: o preço cobrado é a fonte da verdade, não o metadata. */
export function planoDoPreco(priceId: string | null | undefined, env: Record<string, string | undefined> = process.env): IdPlano | null {
  if (!priceId) return null;
  for (const p of PLANOS_PAGOS) if (p.variavelPreco && env[p.variavelPreco] === priceId) return p.id;
  return null;
}
