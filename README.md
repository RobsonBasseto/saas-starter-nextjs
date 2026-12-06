# Starter SaaS — Next.js multiempresa com planos no Stripe

[![CI](https://github.com/RobsonBasseto/saas-starter-nextjs/actions/workflows/ci.yml/badge.svg)](https://github.com/RobsonBasseto/saas-starter-nextjs/actions/workflows/ci.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6)
![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-green)

Base de um SaaS B2B pronta para começar o produto: **login, organizações (multi-tenant), equipe com papéis, convites por link, planos com limites e cobrança recorrente no Stripe**. Roda sem conta no Stripe (modo simulação), então dá para clonar e explorar tudo em dois minutos.

![Demonstração: cadastro, limite do plano grátis, upgrade e convite](docs/demo.gif)

## O que já vem pronto

| Área | Como funciona |
|---|---|
| **Autenticação** | E-mail e senha com [Better Auth](https://www.better-auth.com), sessão em cookie httpOnly, `?voltar=` protegido contra redirecionamento aberto. |
| **Multiempresa** | Uma conta participa de várias organizações e troca entre elas. Tudo que pertence a uma organização tem `organizacao_id`, e **a organização vem sempre da sessão**, nunca de um campo do formulário. |
| **Papéis** | Dono, administrador e membro, numa matriz de permissões única (`src/lib/permissoes.ts`) checada em toda Server Action. |
| **Convites** | Link com validade de 7 dias. Quem recebe cria a conta (ou entra) pelo próprio link e só aceita se estiver logado com o e-mail convidado. |
| **Planos e limites** | Grátis, Pro e Empresa definidos em um arquivo (`src/lib/planos.ts`), que alimenta a landing, a tela de cobrança e as regras. Limites de pessoas e projetos são checados **no servidor**, inclusive ao aceitar convite. Convites pendentes contam no limite. |
| **Cobrança** | Stripe Checkout, portal do cliente e webhook com **assinatura verificada e idempotência** (tabela `evento_stripe`). O plano vem do Price ID cobrado, não do metadata, para que trocas pelo portal funcionem. Assinatura inadimplente ou cancelada volta aos limites do grátis. |
| **Recurso de exemplo** | "Projetos": CRUD simples com limite por plano, para você trocar pelo que o seu produto faz. |

## Telas

| Landing com preços | Limite do plano |
|---|---|
| ![Landing](docs/screenshots/landing.png) | ![Limite do plano grátis](docs/screenshots/limite.png) |
| **Plano e cobrança** | **Equipe e convites** |
| ![Cobrança](docs/screenshots/cobranca.png) | ![Equipe](docs/screenshots/equipe.png) |

## Stack

Next.js 16 (App Router, Server Actions, `proxy.ts`) · React 19 · TypeScript · Tailwind CSS 4 · Better Auth (plugin de organizações) · Drizzle ORM + PostgreSQL · Stripe · Zod · Vitest · Playwright · Docker · GitHub Actions

## Rodando localmente

Requisitos: Node 22 e Docker (ou um PostgreSQL seu).

```bash
git clone https://github.com/RobsonBasseto/saas-starter-nextjs.git
cd saas-starter-nextjs
cp .env.example .env          # troque BETTER_AUTH_SECRET (openssl rand -base64 32)
docker compose up -d db       # Postgres em localhost:5432
npm install
npm run db:migrate
npm run dev                   # http://localhost:3000
```

Ou tudo em contêiner: `docker compose up --build` (as migrations rodam ao subir).

### Ligando o Stripe (modo teste)

1. Crie dois produtos com preço mensal recorrente no [painel do Stripe em modo teste](https://dashboard.stripe.com/test/products) e copie os Price IDs para `STRIPE_PRICE_PRO` e `STRIPE_PRICE_EMPRESA`.
2. Preencha `STRIPE_SECRET_KEY` com a chave `sk_test_...`.
3. Encaminhe os webhooks para o app com a [Stripe CLI](https://docs.stripe.com/stripe-cli) e use o segredo que ela mostra em `STRIPE_WEBHOOK_SECRET`:
   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```
4. Ative o [portal do cliente](https://dashboard.stripe.com/test/settings/billing/portal) para permitir troca de plano e cancelamento.

Eventos tratados: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated` e `customer.subscription.deleted`. Como podem chegar fora de ordem, o webhook busca o estado atual da assinatura em vez de confiar no payload.

## Testes

```bash
npm test            # 44 testes (Vitest): planos, permissões, utilitários e webhook contra o Postgres real
npm run test:e2e    # Playwright: cadastro → organização → limite → upgrade → convite → papel de membro
```

O teste do webhook assina os eventos com o mesmo esquema do Stripe e roda no banco de verdade, cobrindo assinatura inválida, idempotência, troca de plano, cancelamento e reprocessamento após falha. O CI roda lint, typecheck, testes, build e E2E com um Postgres de serviço.

## Estrutura

```
src/
  app/
    page.tsx                  landing com preços
    entrar/ cadastrar/        autenticação
    onboarding/               criação da primeira organização
    convite/[id]/             aceitar convite
    app/                      área logada (layout com seletor de organização)
      projetos/ equipe/ cobranca/ configuracoes/   páginas + acoes.ts (Server Actions)
    api/auth/[...all]/        rotas do Better Auth
    api/stripe/webhook/       webhook do Stripe
  db/                         schema Drizzle (auth-schema gerado pelo Better Auth + app-schema)
  lib/
    contexto.ts               exigirContexto(): usuário, organização ativa, papel e plano
    planos.ts permissoes.ts   regras de negócio (testadas)
    stripe.ts assinaturas.ts  integração de cobrança
  proxy.ts                    barreira rápida de sessão para /app
drizzle/                      migrations SQL
e2e/                          testes Playwright
```

## Como adaptar para o seu produto

1. Troque a tabela `projeto` (em `src/db/app-schema.ts`) pelo recurso do seu produto e gere a migration com `npm run db:generate`.
2. Ajuste nomes, preços e limites em `src/lib/planos.ts`.
3. Em toda Server Action nova, comece com `exigirContexto()`, cheque `pode(papel, ação)` e filtre por `ctx.organizacao.id`.
4. Para enviar convites por e-mail, implemente `sendInvitationEmail` em `src/lib/auth.ts` (Resend, SES, SMTP).

## Licença

MIT. Feito por [Robson Basseto](https://github.com/RobsonBasseto).
