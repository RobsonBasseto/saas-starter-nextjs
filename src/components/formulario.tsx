"use client";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import type { Estado } from "@/lib/texto";

export function BotaoEnviar({ children, className = "botao", pendente = "Aguarde..." }: { children: React.ReactNode; className?: string; pendente?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? pendente : children}
    </button>
  );
}

export function MensagemEstado({ estado }: { estado: Estado }) {
  if (!estado) return null;
  if (estado.erro) return <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{estado.erro}</p>;
  if (estado.ok)
    return (
      <div role="status" className="space-y-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
        <p>{estado.ok}</p>
        {estado.link && <LinkCopiavel link={estado.link} />}
      </div>
    );
  return null;
}

export function LinkCopiavel({ link }: { link: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <input readOnly value={link} className="campo font-mono text-xs" data-testid="link-convite" onFocus={(e) => e.target.select()} />
      <button
        type="button"
        className="botao-secundario shrink-0"
        onClick={() => navigator.clipboard?.writeText(link).then(() => setCopiado(true))}
      >
        {copiado ? "Copiado" : "Copiar"}
      </button>
    </div>
  );
}

/** Formulário ligado a uma Server Action que devolve Estado (erro/ok). */
export function FormAcao({
  acao,
  children,
  className,
}: {
  acao: (estado: Estado, form: FormData) => Promise<Estado>;
  children: React.ReactNode;
  className?: string;
}) {
  const [estado, executar] = useActionState(acao, null);
  return (
    <form action={executar} className={className}>
      {children}
      <MensagemEstado estado={estado} />
    </form>
  );
}
