"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { projeto } from "@/db/schema";
import { exigirContexto } from "@/lib/contexto";
import { pode } from "@/lib/permissoes";
import { cabeMais } from "@/lib/planos";
import type { Estado } from "@/lib/texto";
import { usoDaOrganizacao } from "@/lib/uso";

const esquema = z.object({
  nome: z.string().trim().min(2, "Dê um nome com pelo menos 2 letras.").max(80, "Nome muito longo."),
  descricao: z.string().trim().max(500, "Descrição muito longa.").optional(),
});

export async function criarProjeto(_: Estado, form: FormData): Promise<Estado> {
  const ctx = await exigirContexto();
  if (!pode(ctx.papel, "projeto:criar")) return { erro: "Seu papel não permite criar projetos." };

  const dados = esquema.safeParse({ nome: form.get("nome"), descricao: form.get("descricao") || undefined });
  if (!dados.success) return { erro: dados.error.issues[0].message };

  // O limite é checado no servidor: esconder o botão na tela não protege nada.
  const uso = await usoDaOrganizacao(ctx.organizacao.id);
  if (!cabeMais(ctx.plano.limites.projetos, uso.projetos)) {
    return { erro: `O plano ${ctx.plano.nome} permite ${ctx.plano.limites.projetos} projetos. Faça upgrade para criar mais.` };
  }

  try {
    await db.insert(projeto).values({
      organizacaoId: ctx.organizacao.id,
      nome: dados.data.nome,
      descricao: dados.data.descricao ?? null,
      criadoPor: ctx.usuario.id,
    });
  } catch (e) {
    if ((e as { cause?: { code?: string } }).cause?.code === "23505" || (e as { code?: string }).code === "23505") {
      return { erro: "Já existe um projeto com esse nome." };
    }
    throw e;
  }
  revalidatePath("/app", "layout");
  return { ok: "Projeto criado." };
}

export async function excluirProjeto(form: FormData) {
  const ctx = await exigirContexto();
  if (!pode(ctx.papel, "projeto:excluir")) return;
  const id = String(form.get("id") ?? "");
  // Filtra pela organização da sessão: um id de outra organização simplesmente não casa.
  await db.delete(projeto).where(and(eq(projeto.id, id), eq(projeto.organizacaoId, ctx.organizacao.id)));
  revalidatePath("/app", "layout");
}
