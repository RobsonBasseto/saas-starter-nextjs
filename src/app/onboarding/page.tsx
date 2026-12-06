import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { criarOrganizacao } from "@/app/acoes/organizacao";
import { BotaoEnviar, FormAcao } from "@/components/formulario";
import { PaginaAuth } from "@/components/pagina-auth";
import { sessaoAtual } from "@/lib/contexto";

export const metadata: Metadata = { title: "Criar organização" };

export default async function Onboarding() {
  const sessao = await sessaoAtual();
  if (!sessao) redirect("/entrar");
  return (
    <PaginaAuth titulo={`Olá, ${sessao.user.name.split(" ")[0]}!`} subtitulo="Crie a sua organização. Você pode convidar a equipe depois.">
      <FormAcao acao={criarOrganizacao} className="space-y-4">
        <div>
          <label className="rotulo" htmlFor="nome">Nome da empresa</label>
          <input id="nome" name="nome" required minLength={2} maxLength={60} className="campo" placeholder="Ex.: Oficina do Zé" />
        </div>
        <BotaoEnviar className="botao w-full">Criar organização</BotaoEnviar>
      </FormAcao>
    </PaginaAuth>
  );
}
