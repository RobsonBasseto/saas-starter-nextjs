import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormAuth } from "@/components/form-auth";
import { destinoSeguro } from "@/lib/texto";
import { PaginaAuth } from "@/components/pagina-auth";
import { sessaoAtual } from "@/lib/contexto";

export const metadata: Metadata = { title: "Entrar" };

export default async function Entrar({ searchParams }: PageProps<"/entrar">) {
  const { voltar } = await searchParams;
  const v = typeof voltar === "string" ? voltar : undefined;
  if (await sessaoAtual()) redirect(destinoSeguro(v));
  return (
    <PaginaAuth titulo="Entrar" subtitulo="Bem-vindo de volta.">
      <FormAuth modo="entrar" voltar={v} />
    </PaginaAuth>
  );
}
