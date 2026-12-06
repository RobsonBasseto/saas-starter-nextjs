"use server";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { invitation, member } from "@/db/schema";
import { auth } from "@/lib/auth";
import { exigirContexto } from "@/lib/contexto";
import { pode } from "@/lib/permissoes";
import { cabeMais } from "@/lib/planos";
import { mensagemDeErro, type Estado } from "@/lib/texto";
import { usoDaOrganizacao } from "@/lib/uso";

const convite = z.object({
  email: z.email("Informe um e-mail válido.").transform((e) => e.toLowerCase()),
  papel: z.enum(["admin", "member"]),
});

export async function convidar(_: Estado, form: FormData): Promise<Estado> {
  const ctx = await exigirContexto();
  if (!pode(ctx.papel, "equipe:convidar")) return { erro: "Só donos e administradores podem convidar." };

  const dados = convite.safeParse({ email: form.get("email"), papel: form.get("papel") });
  if (!dados.success) return { erro: dados.error.issues[0].message };

  // Convites pendentes contam: senão daria para estourar o limite convidando muita gente de uma vez.
  const uso = await usoDaOrganizacao(ctx.organizacao.id);
  if (!cabeMais(ctx.plano.limites.membros, uso.membros + uso.convitesPendentes)) {
    return { erro: `O plano ${ctx.plano.nome} permite ${ctx.plano.limites.membros} pessoas (contando convites pendentes).` };
  }

  try {
    const criado = await auth.api.createInvitation({
      headers: await headers(),
      body: { email: dados.data.email, role: dados.data.papel, organizationId: ctx.organizacao.id },
    });
    revalidatePath("/app/equipe");
    const base = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
    return { ok: `Convite criado para ${dados.data.email}. Envie o link:`, link: `${base}/convite/${criado.id}` };
  } catch (e) {
    return { erro: mensagemDeErro(e) };
  }
}

export async function cancelarConvite(form: FormData) {
  const ctx = await exigirContexto();
  if (!pode(ctx.papel, "equipe:convidar")) return;
  const id = String(form.get("id") ?? "");
  await db
    .update(invitation)
    .set({ status: "canceled" })
    .where(and(eq(invitation.id, id), eq(invitation.organizationId, ctx.organizacao.id)));
  revalidatePath("/app/equipe");
}

async function membroDaOrganizacao(id: string, organizacaoId: string) {
  const [m] = await db
    .select()
    .from(member)
    .where(and(eq(member.id, id), eq(member.organizationId, organizacaoId)))
    .limit(1);
  return m ?? null;
}

export async function alterarPapel(form: FormData) {
  const ctx = await exigirContexto();
  if (!pode(ctx.papel, "equipe:alterarPapel")) return;
  const papel = z.enum(["admin", "member"]).safeParse(form.get("papel"));
  const alvo = await membroDaOrganizacao(String(form.get("id") ?? ""), ctx.organizacao.id);
  if (!papel.success || !alvo || alvo.userId === ctx.usuario.id || alvo.role === "owner") return;
  await db.update(member).set({ role: papel.data }).where(eq(member.id, alvo.id));
  revalidatePath("/app/equipe");
}

export async function removerMembro(form: FormData) {
  const ctx = await exigirContexto();
  if (!pode(ctx.papel, "equipe:remover")) return;
  const alvo = await membroDaOrganizacao(String(form.get("id") ?? ""), ctx.organizacao.id);
  // Ninguém remove o dono nem a si mesmo; administrador só remove membros.
  if (!alvo || alvo.role === "owner" || alvo.userId === ctx.usuario.id) return;
  if (ctx.papel === "admin" && alvo.role !== "member") return;
  await db.delete(member).where(eq(member.id, alvo.id));
  revalidatePath("/app", "layout");
}
