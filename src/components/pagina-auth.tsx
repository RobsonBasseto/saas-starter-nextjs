import { Logo } from "@/components/logo";

export function PaginaAuth({ titulo, subtitulo, children }: { titulo: string; subtitulo?: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <Logo />
      <div className="cartao mt-8 w-full max-w-sm p-7">
        <h1 className="text-xl font-bold">{titulo}</h1>
        {subtitulo && <p className="mt-1 text-sm text-zinc-500">{subtitulo}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}
