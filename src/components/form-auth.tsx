"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { destinoSeguro } from "@/lib/texto";

export function FormAuth({ modo, voltar }: { modo: "entrar" | "cadastrar"; voltar?: string }) {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const destino = destinoSeguro(voltar);

  async function enviar(form: FormData) {
    setErro(null);
    setEnviando(true);
    const email = String(form.get("email"));
    const senha = String(form.get("senha"));
    const r =
      modo === "entrar"
        ? await authClient.signIn.email({ email, password: senha })
        : await authClient.signUp.email({ email, password: senha, name: String(form.get("nome")) });
    setEnviando(false);
    if (r.error) {
      setErro(traduzirErro(r.error.code, r.error.message));
      return;
    }
    router.push(destino);
    router.refresh();
  }

  const outro = modo === "entrar" ? "/cadastrar" : "/entrar";
  const sufixo = voltar ? `?voltar=${encodeURIComponent(destino)}` : "";

  return (
    <form action={enviar} className="space-y-4">
      {modo === "cadastrar" && (
        <div>
          <label className="rotulo" htmlFor="nome">Seu nome</label>
          <input id="nome" name="nome" required minLength={2} className="campo" autoComplete="name" />
        </div>
      )}
      <div>
        <label className="rotulo" htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" required className="campo" autoComplete="email" />
      </div>
      <div>
        <label className="rotulo" htmlFor="senha">Senha</label>
        <input
          id="senha"
          name="senha"
          type="password"
          required
          minLength={8}
          className="campo"
          autoComplete={modo === "entrar" ? "current-password" : "new-password"}
        />
        {modo === "cadastrar" && <p className="mt-1 text-xs text-zinc-500">Pelo menos 8 caracteres.</p>}
      </div>
      {erro && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{erro}</p>}
      <button type="submit" className="botao w-full" disabled={enviando}>
        {enviando ? "Aguarde..." : modo === "entrar" ? "Entrar" : "Criar conta"}
      </button>
      <p className="text-center text-sm text-zinc-600">
        {modo === "entrar" ? "Ainda não tem conta? " : "Já tem conta? "}
        <Link href={`${outro}${sufixo}`} className="font-semibold text-marca-600 hover:underline">
          {modo === "entrar" ? "Criar conta" : "Entrar"}
        </Link>
      </p>
    </form>
  );
}

function traduzirErro(codigo: string | undefined, msg: string | undefined): string {
  switch (codigo) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "E-mail ou senha incorretos.";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "Já existe uma conta com esse e-mail.";
    case "PASSWORD_TOO_SHORT":
      return "A senha precisa de pelo menos 8 caracteres.";
    default:
      return msg ?? "Não foi possível entrar. Tente de novo.";
  }
}
