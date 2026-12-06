"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { salvarClienteStripe, simularPlano } from "@/lib/assinaturas";
import { exigirContexto } from "@/lib/contexto";
import { pode } from "@/lib/permissoes";
import { ehPlano, PLANOS } from "@/lib/planos";
import { stripe, stripeAtivo } from "@/lib/stripe";

async function origem() {
  const h = await headers();
  return process.env.BETTER_AUTH_URL ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
}

export async function assinar(form: FormData) {
  const ctx = await exigirContexto();
  if (!pode(ctx.papel, "cobranca:gerenciar")) redirect("/app/cobranca?erro=permissao");
  const plano = String(form.get("plano") ?? "");
  if (!ehPlano(plano) || plano === "gratis") redirect("/app/cobranca");

  if (!stripeAtivo()) {
    await simularPlano(ctx.organizacao.id, plano);
    revalidatePath("/app", "layout");
    redirect("/app/cobranca?ok=1");
  }

  // Já tem assinatura no Stripe: troca de plano e cartão ficam no portal (evita cobrança dupla).
  if (ctx.assinatura?.stripeSubscriptionId && ctx.assinatura.status !== "canceled") redirect("/app/cobranca?portal=1");

  const priceId = process.env[PLANOS[plano].variavelPreco ?? ""];
  if (!priceId) throw new Error(`Defina ${PLANOS[plano].variavelPreco} com o Price ID do Stripe.`);

  let cliente = ctx.assinatura?.stripeCustomerId;
  if (!cliente) {
    const criado = await stripe().customers.create({
      email: ctx.usuario.email,
      name: ctx.organizacao.nome,
      metadata: { organizacaoId: ctx.organizacao.id },
    });
    cliente = criado.id;
    await salvarClienteStripe(ctx.organizacao.id, cliente);
  }

  const base = await origem();
  const sessao = await stripe().checkout.sessions.create({
    mode: "subscription",
    customer: cliente,
    client_reference_id: ctx.organizacao.id,
    line_items: [{ price: priceId, quantity: 1 }],
    subscription_data: { metadata: { organizacaoId: ctx.organizacao.id, plano } },
    metadata: { organizacaoId: ctx.organizacao.id, plano },
    success_url: `${base}/app/cobranca?ok=1`,
    cancel_url: `${base}/app/cobranca`,
  });
  redirect(sessao.url!);
}

export async function abrirPortal() {
  const ctx = await exigirContexto();
  if (!pode(ctx.papel, "cobranca:gerenciar")) redirect("/app/cobranca?erro=permissao");

  if (!stripeAtivo()) {
    // Simulação do "cancelar assinatura" do portal.
    await simularPlano(ctx.organizacao.id, "gratis");
    revalidatePath("/app", "layout");
    redirect("/app/cobranca");
  }

  const cliente = ctx.assinatura?.stripeCustomerId;
  if (!cliente) redirect("/app/cobranca");
  const portal = await stripe().billingPortal.sessions.create({ customer: cliente, return_url: `${await origem()}/app/cobranca` });
  redirect(portal.url);
}
