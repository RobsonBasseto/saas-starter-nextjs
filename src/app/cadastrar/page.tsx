import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormAuth } from "@/components/form-auth";
import { destinoSeguro } from "@/lib/texto";
import { PaginaAuth } from "@/components/pagina-auth";
import { sessaoAtual } from "@/lib/contexto";

export const metadata: Metadata = { title: "Criar conta" };

export default async function Cadastrar({ searchParams }: PageProps<"/cadastrar">) {
  const { voltar } = await searchParams;
  const v = typeof voltar === "string" ? voltar : undefined;
  if (await sessaoAtual()) redirect(destinoSeguro(v));
  return (
    <PaginaAuth titulo="Criar conta" subtitulo="Grátis, sem cartão de crédito.">
      <FormAuth modo="cadastrar" voltar={v} />
    </PaginaAuth>
  );
}
