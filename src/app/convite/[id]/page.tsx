import type { Metadata } from "next";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { BotaoEnviar, FormAcao } from "@/components/formulario";
import { PaginaAuth } from "@/components/pagina-auth";
import { db } from "@/db";
import { invitation, organization, user } from "@/db/schema";
import { sessaoAtual } from "@/lib/contexto";
import { ehPapel, NOMES_PAPEIS } from "@/lib/permissoes";
import { aceitarConvite } from "./acoes";

export const metadata: Metadata = { title: "Convite" };

export default async function Convite({ params }: PageProps<"/convite/[id]">) {
  const { id } = await params;
  const [c] = await db
    .select({ id: invitation.id, email: invitation.email, papel: invitation.role, status: invitation.status, expira: invitation.expiresAt, org: organization.name, quem: user.name })
    .from(invitation)
    .innerJoin(organization, eq(invitation.organizationId, organization.id))
    .innerJoin(user, eq(invitation.inviterId, user.id))
    .where(eq(invitation.id, id))
    .limit(1);

  if (!c || c.status !== "pending" || c.expira < new Date()) {
    return (
      <PaginaAuth titulo="Convite indisponível" subtitulo="Este convite não existe, expirou ou já foi usado.">
        <Link href="/" className="botao-secundario w-full">Voltar ao início</Link>
      </PaginaAuth>
    );
  }

  const sessao = await sessaoAtual();
  const voltar = encodeURIComponent(`/convite/${id}`);
  const papel = ehPapel(c.papel) ? NOMES_PAPEIS[c.papel] : "Membro";

  return (
    <PaginaAuth titulo={`Entrar em ${c.org}`} subtitulo={`${c.quem} convidou ${c.email} como ${papel}.`}>
      {!sessao ? (
        <div className="space-y-3">
          <p className="text-sm text-zinc-600">Entre ou crie uma conta com <strong>{c.email}</strong> para aceitar.</p>
          <Link href={`/cadastrar?voltar=${voltar}`} className="botao w-full">Criar conta</Link>
          <Link href={`/entrar?voltar=${voltar}`} className="botao-secundario w-full">Já tenho conta</Link>
        </div>
      ) : sessao.user.email.toLowerCase() !== c.email.toLowerCase() ? (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Você está logado como {sessao.user.email}. Este convite é para {c.email}: saia e entre com o e-mail certo.
        </p>
      ) : (
        <FormAcao acao={aceitarConvite} className="space-y-3">
          <input type="hidden" name="id" value={c.id} />
          <BotaoEnviar className="botao w-full">Aceitar convite</BotaoEnviar>
        </FormAcao>
      )}
    </PaginaAuth>
  );
}
