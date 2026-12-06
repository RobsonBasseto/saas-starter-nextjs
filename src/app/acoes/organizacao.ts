"use server";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { organization } from "@/db/schema";
import { auth } from "@/lib/auth";
import { ehMembro, exigirContexto, sessaoAtual } from "@/lib/contexto";
import { pode } from "@/lib/permissoes";
import { mensagemDeErro, slugDe, type Estado } from "@/lib/texto";

const nomeOrg = z.string().trim().min(2, "Use pelo menos 2 letras.").max(60, "Nome muito longo.");

export async function criarOrganizacao(_: Estado, form: FormData): Promise<Estado> {
  const sessao = await sessaoAtual();
  if (!sessao) redirect("/entrar");
  const nome = nomeOrg.safeParse(form.get("nome"));
  if (!nome.success) return { erro: nome.error.issues[0].message };
  try {
    // createOrganization já deixa a nova organização como ativa na sessão.
    await auth.api.createOrganization({ headers: await headers(), body: { name: nome.data, slug: slugDe(nome.data) } });
  } catch (e) {
    return { erro: mensagemDeErro(e) };
  }
  redirect("/app");
}

export async function trocarOrganizacao(form: FormData) {
  const sessao = await sessaoAtual();
  if (!sessao) redirect("/entrar");
  const id = String(form.get("organizacaoId") ?? "");
  if (id && (await ehMembro(sessao.user.id, id))) {
    await auth.api.setActiveOrganization({ headers: await headers(), body: { organizationId: id } });
  }
  redirect("/app");
}

export async function renomearOrganizacao(_: Estado, form: FormData): Promise<Estado> {
  const ctx = await exigirContexto();
  if (!pode(ctx.papel, "organizacao:editar")) return { erro: "Só donos e administradores podem renomear." };
  const nome = nomeOrg.safeParse(form.get("nome"));
  if (!nome.success) return { erro: nome.error.issues[0].message };
  await db.update(organization).set({ name: nome.data }).where(eq(organization.id, ctx.organizacao.id));
  revalidatePath("/app", "layout");
  return { ok: "Nome atualizado." };
}

export async function sair() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/");
}
