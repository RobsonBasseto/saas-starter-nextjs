import type { Metadata } from "next";
import { renomearOrganizacao } from "@/app/acoes/organizacao";
import { BotaoEnviar, FormAcao } from "@/components/formulario";
import { exigirContexto } from "@/lib/contexto";
import { pode } from "@/lib/permissoes";

export const metadata: Metadata = { title: "Configurações" };

export default async function Configuracoes() {
  const ctx = await exigirContexto();
  const podeEditar = pode(ctx.papel, "organizacao:editar");
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Configurações</h1>
        <p className="text-sm text-zinc-500">Dados da organização.</p>
      </div>
      <div className="cartao max-w-lg">
        <FormAcao acao={renomearOrganizacao} className="space-y-3">
          <div>
            <label className="rotulo" htmlFor="nome">Nome da organização</label>
            <input id="nome" name="nome" defaultValue={ctx.organizacao.nome} disabled={!podeEditar} required minLength={2} maxLength={60} className="campo disabled:bg-zinc-50" />
          </div>
          <p className="text-xs text-zinc-500">Identificador: <code>{ctx.organizacao.slug}</code></p>
          {podeEditar && <BotaoEnviar>Salvar</BotaoEnviar>}
        </FormAcao>
      </div>
    </div>
  );
}
