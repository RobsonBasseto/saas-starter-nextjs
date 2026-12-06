import { PLANOS, type IdPlano } from "@/lib/planos";
import { formatarReais } from "@/lib/texto";

/** Tabela de preços lida de PLANOS: a landing e a tela de cobrança nunca ficam diferentes. */
export function TabelaPrecos({ acao }: { acao: (id: IdPlano) => React.ReactNode }) {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {Object.values(PLANOS).map((p) => (
        <div key={p.id} className={`cartao flex flex-col ${p.id === "pro" ? "border-marca-500 ring-2 ring-marca-100" : ""}`}>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">{p.nome}</h3>
            {p.id === "pro" && <span className="rounded-full bg-marca-50 px-2 py-0.5 text-xs font-semibold text-marca-700">Mais escolhido</span>}
          </div>
          <p className="mt-1 text-sm text-zinc-500">{p.descricao}</p>
          <p className="mt-4">
            <span className="text-3xl font-bold">{p.precoMensal === 0 ? "R$ 0" : formatarReais(p.precoMensal)}</span>
            <span className="text-sm text-zinc-500">/mês</span>
          </p>
          <ul className="mt-4 flex-1 space-y-2 text-sm">
            {p.recursos.map((r) => (
              <li key={r} className="flex gap-2">
                <span className="text-marca-600">✓</span>
                {r}
              </li>
            ))}
          </ul>
          <div className="mt-6">{acao(p.id)}</div>
        </div>
      ))}
    </div>
  );
}
