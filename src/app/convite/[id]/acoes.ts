"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { sessaoAtual } from "@/lib/contexto";
import { mensagemDeErro, type Estado } from "@/lib/texto";

export async function aceitarConvite(_: Estado, form: FormData): Promise<Estado> {
  const id = String(form.get("id") ?? "");
  if (!(await sessaoAtual())) redirect(`/entrar?voltar=/convite/${id}`);
  try {
    // O Better Auth confere se o e-mail logado é o do convite, se não expirou e o limite de membros do plano.
    const r = await auth.api.acceptInvitation({ headers: await headers(), body: { invitationId: id } });
    if (r?.member) {
      await auth.api.setActiveOrganization({ headers: await headers(), body: { organizationId: r.member.organizationId } });
    }
  } catch (e) {
    return { erro: mensagemDeErro(e) };
  }
  redirect("/app");
}
