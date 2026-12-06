import { index, integer, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { organization, user } from "./auth-schema";

/** Plano de cada organização. Sem linha = plano grátis. Atualizado pelo webhook do Stripe. */
export const assinatura = pgTable("assinatura", {
  organizacaoId: text("organizacao_id")
    .primaryKey()
    .references(() => organization.id, { onDelete: "cascade" }),
  plano: text("plano").notNull().default("gratis"),
  status: text("status").notNull().default("active"),
  stripeCustomerId: text("stripe_customer_id").unique(),
  stripeSubscriptionId: text("stripe_subscription_id").unique(),
  periodoFim: timestamp("periodo_fim"),
  cancelaNoFimDoPeriodo: integer("cancela_no_fim_do_periodo").notNull().default(0),
  atualizadoEm: timestamp("atualizado_em").defaultNow().notNull(),
});

/** Eventos do Stripe já processados: o webhook pode chegar repetido. */
export const eventoStripe = pgTable("evento_stripe", {
  id: text("id").primaryKey(),
  tipo: text("tipo").notNull(),
  processadoEm: timestamp("processado_em").defaultNow().notNull(),
});

/** Recurso de exemplo: tudo que é da organização tem organizacao_id e é sempre filtrado por ele. */
export const projeto = pgTable(
  "projeto",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    organizacaoId: text("organizacao_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    nome: text("nome").notNull(),
    descricao: text("descricao"),
    criadoPor: text("criado_por").references(() => user.id, { onDelete: "set null" }),
    criadoEm: timestamp("criado_em").defaultNow().notNull(),
  },
  (t) => [
    index("projeto_org_idx").on(t.organizacaoId),
    uniqueIndex("projeto_org_nome_idx").on(t.organizacaoId, t.nome),
  ],
);
