// Aplica as migrations da pasta drizzle/. Usado no Docker e no CI (não depende do drizzle-kit).
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Defina DATABASE_URL.");
  process.exit(1);
}
const conexao = postgres(url, { max: 1 });
await migrate(drizzle(conexao), { migrationsFolder: "drizzle" });
await conexao.end();
console.log("Migrations aplicadas.");
