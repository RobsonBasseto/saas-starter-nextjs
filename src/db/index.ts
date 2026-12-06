import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Defina DATABASE_URL (veja .env.example).");

// Em dev o Next recarrega módulos: reaproveita a conexão para não abrir uma nova a cada salvamento.
const global = globalThis as unknown as { conexao?: ReturnType<typeof postgres> };
const conexao = global.conexao ?? postgres(url, { max: 10 });
if (process.env.NODE_ENV !== "production") global.conexao = conexao;

export const db = drizzle(conexao, { schema });
export type Db = typeof db;
