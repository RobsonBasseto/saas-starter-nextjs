import type { Metadata } from "next";
import { BotaoEnviar } from "@/components/formulario";
import { TabelaPrecos } from "@/components/tabela-precos";
import { exigirContexto } from "@/lib/contexto";
import { pode } from "@/lib/permissoes";
import { stripeAtivo } from "@/lib/stripe";
import { abrirPortal, assinar } from "./acoes";

export const metadata: Metadata = { title: "Plano e cobrança" };

export default async function Cobranca({ searchParams }: PageProps<"/app/cobranca">) {
  const ctx = await exigirContexto();
  const params = await searchParams;
  const simulacao = !stripeAtivo();
  const gerencia = pode(ctx.papel, "cobranca:gerenciar");
  const a = ctx.assinatura;
  const temAssinatura = ctx.plano.id !== "gratis";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Plano e cobrança</h1>
        <p className="text-sm text-zinc-500">Só o dono da organização muda o plano.</p>
      </div>

      {simulacao && (
        <p className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
          <strong>Modo simulação:</strong> sem <code>STRIPE_SECRET_KEY</code>, assinar troca o plano na hora. Configure as chaves de teste do Stripe para usar o Checkout de verdade.
        </p>
      )}
      {params.ok && (
        <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {simulacao ? "Plano atualizado." : "Pagamento recebido. O plano é ativado assim que o Stripe confirmar (alguns segundos)."}
        </p>
      )}
      {params.portal && (
        <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">Você já tem uma assinatura. Troque de plano pelo portal de cobrança.</p>
      )}
      {params.erro === "permissao" && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">Só o dono da organização pode mudar o plano.</p>
      )}

      <div className="cartao flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-zinc-500">Plano atual</p>
          <p className="text-xl font-bold" data-testid="plano-atual">{ctx.plano.nome}</p>
          {a?.periodoFim && temAssinatura && (
            <p className="text-sm text-zinc-500">
              {a.cancelaNoFimDoPeriodo ? "Termina em " : "Renova em "}
              {a.periodoFim.toLocaleDateString("pt-BR")}
            </p>
          )}
          {a && !["active", "trialing"].includes(a.status) && (
            <p className="text-sm text-amber-700">Assinatura com status “{a.status}”: valem os limites do plano grátis.</p>
          )}
        </div>
        {gerencia && (temAssinatura || a?.stripeCustomerId) && (
          <form action={abrirPortal}>
            <BotaoEnviar className="botao-secundario">{simulacao ? "Cancelar assinatura (simulação)" : "Gerenciar no Stripe"}</BotaoEnviar>
          </form>
        )}
      </div>

      <TabelaPrecos
        acao={(id) =>
          id === ctx.plano.id ? (
            <p className="rounded-lg bg-zinc-100 py-2 text-center text-sm font-semibold text-zinc-600">Seu plano</p>
          ) : id === "gratis" ? (
            <p className="py-2 text-center text-sm text-zinc-500">Cancele a assinatura para voltar</p>
          ) : gerencia ? (
            <form action={assinar}>
              <input type="hidden" name="plano" value={id} />
              <BotaoEnviar className="botao w-full">Assinar</BotaoEnviar>
            </form>
          ) : (
            <p className="py-2 text-center text-sm text-zinc-500">Peça ao dono para assinar</p>
          )
        }
      />
    </div>
  );
}
