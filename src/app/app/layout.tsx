import { sair, trocarOrganizacao } from "@/app/acoes/organizacao";
import { Logo } from "@/components/logo";
import { Navegacao } from "@/components/navegacao";
import { exigirContexto, organizacoesDoUsuario } from "@/lib/contexto";
import { NOMES_PAPEIS } from "@/lib/permissoes";

export default async function LayoutApp({ children }: LayoutProps<"/app">) {
  const ctx = await exigirContexto();
  const orgs = await organizacoesDoUsuario(ctx.usuario.id);

  return (
    <div className="min-h-screen md:flex">
      <aside className="border-b border-zinc-200 bg-white md:sticky md:top-0 md:flex md:h-screen md:w-64 md:flex-col md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-5 py-4">
          <Logo href="/app" />
        </div>
        <div className="px-4">
          <form action={trocarOrganizacao} className="flex gap-2">
            <select
              name="organizacaoId"
              defaultValue={ctx.organizacao.id}
              aria-label="Organização"
              className="campo py-1.5"
              data-testid="seletor-organizacao"
            >
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>{o.nome}</option>
              ))}
            </select>
            {orgs.length > 1 && <button className="botao-secundario px-2 py-1.5 text-xs">Trocar</button>}
          </form>
          <p className="mt-2 text-xs text-zinc-500">
            Plano <strong className="text-zinc-700">{ctx.plano.nome}</strong> · {NOMES_PAPEIS[ctx.papel]}
          </p>
        </div>
        <Navegacao />
        <div className="mt-auto border-t border-zinc-100 px-5 py-4 text-sm">
          <p className="truncate font-medium">{ctx.usuario.nome}</p>
          <p className="truncate text-xs text-zinc-500">{ctx.usuario.email}</p>
          <div className="mt-3 flex gap-3 text-xs">
            <a href="/onboarding" className="text-marca-600 hover:underline">Nova organização</a>
            <form action={sair}>
              <button className="text-zinc-500 hover:text-zinc-900">Sair</button>
            </form>
          </div>
        </div>
      </aside>
      <main className="flex-1 px-5 py-8 md:px-10">
        <div className="mx-auto max-w-4xl">{children}</div>
      </main>
    </div>
  );
}
