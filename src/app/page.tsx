import Link from "next/link";
import { Logo } from "@/components/logo";
import { TabelaPrecos } from "@/components/tabela-precos";
import { sessaoAtual } from "@/lib/contexto";

const RECURSOS = [
  { titulo: "Login e sessão", texto: "E-mail e senha com Better Auth, sessão em cookie httpOnly e rotas protegidas no servidor." },
  { titulo: "Multiempresa", texto: "Cada conta cria organizações. Tudo é filtrado pela organização da sessão, nunca por um id do formulário." },
  { titulo: "Papéis e convites", texto: "Dono, administrador e membro, com matriz de permissões testada. Convite por link com validade." },
  { titulo: "Planos com Stripe", texto: "Checkout, portal do cliente e webhook assinado e idempotente. Sem chave, roda em modo simulação." },
  { titulo: "Limites por plano", texto: "Quantidade de pessoas e de projetos checada no servidor, inclusive ao aceitar convite." },
  { titulo: "Pronto para produção", texto: "Migrations com Drizzle, testes com Vitest e Playwright, CI no GitHub Actions e Docker." },
];

export default async function Inicio() {
  const logado = Boolean(await sessaoAtual());
  return (
    <div className="bg-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <nav className="flex items-center gap-3 text-sm">
          <a href="#precos" className="hidden text-zinc-600 hover:text-zinc-900 sm:block">Preços</a>
          {logado ? (
            <Link href="/app" className="botao">Ir para o app</Link>
          ) : (
            <>
              <Link href="/entrar" className="text-zinc-600 hover:text-zinc-900">Entrar</Link>
              <Link href="/cadastrar" className="botao">Criar conta</Link>
            </>
          )}
        </nav>
      </header>

      <section className="mx-auto max-w-4xl px-6 pb-16 pt-14 text-center">
        <span className="rounded-full bg-marca-50 px-3 py-1 text-xs font-semibold text-marca-700">Next.js 16 · Better Auth · Drizzle · Stripe</span>
        <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">A base de um SaaS multiempresa, pronta para você construir o produto.</h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-zinc-600">
          Login, organizações, equipe com papéis, convites, planos e cobrança recorrente já resolvidos. Você começa pelo que diferencia o seu produto.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/cadastrar" className="botao px-6 py-3">Começar grátis</Link>
          <a href="#precos" className="botao-secundario px-6 py-3">Ver planos</a>
        </div>
      </section>

      <section className="border-y border-zinc-100 bg-zinc-50 py-16">
        <div className="mx-auto grid max-w-6xl gap-5 px-6 sm:grid-cols-2 lg:grid-cols-3">
          {RECURSOS.map((r) => (
            <div key={r.titulo} className="cartao">
              <h3 className="font-semibold">{r.titulo}</h3>
              <p className="mt-2 text-sm text-zinc-600">{r.texto}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="precos" className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-center text-3xl font-bold tracking-tight">Planos simples</h2>
        <p className="mt-3 text-center text-zinc-600">Comece grátis. Troque de plano quando a equipe crescer.</p>
        <div className="mt-10">
          <TabelaPrecos
            acao={(id) => (
              <Link href="/cadastrar" className={id === "pro" ? "botao w-full" : "botao-secundario w-full"}>
                {id === "gratis" ? "Criar conta" : "Começar com este plano"}
              </Link>
            )}
          />
        </div>
      </section>

      <footer className="border-t border-zinc-100 py-8 text-center text-sm text-zinc-500">
        Projeto de portfólio de código aberto · Licença MIT
      </footer>
    </div>
  );
}
