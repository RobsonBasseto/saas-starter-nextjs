import { ILIMITADO, textoLimite } from "@/lib/planos";

export function BarraUso({ rotulo, uso, limite }: { rotulo: string; uso: number; limite: number }) {
  const pct = limite === ILIMITADO ? Math.min(uso, 100) / 10 : Math.min(100, Math.round((uso / limite) * 100));
  const cheio = limite !== ILIMITADO && uso >= limite;
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span className="font-medium">{rotulo}</span>
        <span className={cheio ? "font-semibold text-amber-700" : "text-zinc-500"}>
          {uso} de {textoLimite(limite)}
        </span>
      </div>
      <div className="mt-2 h-2 rounded-full bg-zinc-100">
        <div className={`h-2 rounded-full ${cheio ? "bg-amber-500" : "bg-marca-500"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
