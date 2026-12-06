import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { organization } from "better-auth/plugins";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { planoDaOrganizacao } from "@/lib/uso";

export const auth = betterAuth({
  appName: "Starter SaaS",
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true, minPasswordLength: 8, autoSignIn: true },
  session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
  plugins: [
    organization({
      creatorRole: "owner",
      invitationExpiresIn: 60 * 60 * 24 * 7,
      // O limite de pessoas vem do plano da organização, também na hora de aceitar um convite.
      membershipLimit: async (_user, org) => (await planoDaOrganizacao(org.id)).limites.membros,
      // Sem provedor de e-mail no starter: o link do convite aparece na tela de equipe para copiar.
      // Para enviar por e-mail, troque por Resend/SES/SMTP aqui.
      sendInvitationEmail: async () => {},
    }),
    nextCookies(),
  ],
});

export type Sessao = typeof auth.$Infer.Session;
