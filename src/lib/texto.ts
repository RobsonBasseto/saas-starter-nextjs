export type Estado = { erro?: string; ok?: string; link?: string } | null;

export function slugDe(nome: string, sufixo = Math.random().toString(36).slice(2, 6)): string {
  const base = nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${base || "org"}-${sufixo}`;
}

/** Mensagem legível de um erro do Better Auth (APIError) ou de qualquer outro. */
export function mensagemDeErro(erro: unknown, padrao = "Não foi possível concluir. Tente de novo."): string {
  if (erro && typeof erro === "object") {
    const corpo = (erro as { body?: { message?: string } }).body;
    if (corpo?.message) return traduzir(corpo.message);
    const msg = (erro as { message?: string }).message;
    if (msg) return traduzir(msg);
  }
  return padrao;
}

const TRADUCOES: Record<string, string> = {
  "Organization membership limit reached": "A equipe já está no limite do plano.",
  "User is already a member of this organization": "Essa pessoa já faz parte da equipe.",
  "User is already invited to this organization": "Já existe um convite pendente para esse e-mail.",
  "You are not the recipient of the invitation": "Este convite foi enviado para outro e-mail.",
  "Invitation not found": "Convite não encontrado ou expirado.",
};

function traduzir(msg: string): string {
  for (const [en, pt] of Object.entries(TRADUCOES)) if (msg.toLowerCase().includes(en.toLowerCase())) return pt;
  return msg;
}

export function formatarReais(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0 });
}

/** Só aceita caminhos internos, para o ?voltar= não virar redirecionamento aberto. */
export function destinoSeguro(voltar: string | undefined | null): string {
  return voltar && voltar.startsWith("/") && !voltar.startsWith("//") && !voltar.startsWith("/\\") ? voltar : "/app";
}
