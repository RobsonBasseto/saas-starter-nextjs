import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { esquecerEvento, organizacaoDaAssinatura, registrarEvento, salvarAssinatura } from "@/lib/assinaturas";
import { dadosDaSubscription, EVENTOS_TRATADOS, stripe } from "@/lib/stripe";

export async function POST(req: NextRequest) {
  const segredo = process.env.STRIPE_WEBHOOK_SECRET;
  if (!segredo || !process.env.STRIPE_SECRET_KEY) {
    return NextResponse.json({ erro: "Stripe não configurado." }, { status: 503 });
  }

  const corpo = await req.text();
  const assinaturaHeader = req.headers.get("stripe-signature");
  if (!assinaturaHeader) return NextResponse.json({ erro: "Sem assinatura." }, { status: 400 });

  let evento: Stripe.Event;
  try {
    evento = await stripe().webhooks.constructEventAsync(corpo, assinaturaHeader, segredo);
  } catch {
    return NextResponse.json({ erro: "Assinatura inválida." }, { status: 400 });
  }

  if (!(EVENTOS_TRATADOS as readonly string[]).includes(evento.type)) {
    return NextResponse.json({ recebido: true, ignorado: true });
  }

  if (!(await registrarEvento(evento.id, evento.type))) {
    return NextResponse.json({ recebido: true, repetido: true });
  }

  try {
    let sub: Stripe.Subscription | null = null;
    let organizacaoDaSessao: string | null = null;

    if (evento.type === "checkout.session.completed") {
      const sessao = evento.data.object as Stripe.Checkout.Session;
      organizacaoDaSessao = sessao.client_reference_id ?? sessao.metadata?.organizacaoId ?? null;
      const id = typeof sessao.subscription === "string" ? sessao.subscription : sessao.subscription?.id;
      // Lê a assinatura criada para ter o preço e o período reais.
      if (id) sub = await stripe().subscriptions.retrieve(id);
    } else {
      // Os eventos podem chegar fora de ordem: busca o estado atual em vez de confiar no payload.
      const doEvento = evento.data.object as Stripe.Subscription;
      sub = await stripe().subscriptions.retrieve(doEvento.id);
    }

    if (sub) {
      const dados = dadosDaSubscription(sub);
      const organizacaoId = organizacaoDaSessao ?? (await organizacaoDaAssinatura(dados));
      if (organizacaoId) await salvarAssinatura(organizacaoId, dados);
      else console.warn(`[stripe] assinatura ${dados.stripeSubscriptionId} sem organização conhecida`);
    }
    return NextResponse.json({ recebido: true });
  } catch (erro) {
    // Libera o evento para o Stripe tentar de novo.
    await esquecerEvento(evento.id);
    console.error("[stripe] falha ao processar", evento.id, erro);
    return NextResponse.json({ erro: "Falha ao processar." }, { status: 500 });
  }
}
