import { expect, test, type Page } from "@playwright/test";

const sufixo = Date.now().toString(36);
const dona = { nome: "Ana Dona", email: `ana-${sufixo}@exemplo.com`, senha: "senha-forte-123" };
const colega = { nome: "Bruno Colega", email: `bruno-${sufixo}@exemplo.com`, senha: "senha-forte-456" };

async function cadastrar(page: Page, p: typeof dona, url = "/cadastrar") {
  await page.goto(url);
  await page.getByLabel("Seu nome").fill(p.nome);
  await page.getByLabel("E-mail").fill(p.email);
  await page.getByLabel("Senha").fill(p.senha);
  await page.getByRole("button", { name: "Criar conta" }).click();
}

async function criarProjeto(page: Page, nome: string) {
  await page.getByLabel("Nome", { exact: true }).fill(nome);
  await page.getByRole("button", { name: "Criar projeto" }).click();
}

test("cadastro, organização, limite do plano, upgrade e convite", async ({ page, browser }) => {
  // Cadastro leva ao onboarding, que cria a organização.
  await cadastrar(page, dona);
  await expect(page).toHaveURL(/\/onboarding/);
  await page.getByLabel("Nome da empresa").fill("Oficina da Ana");
  await page.getByRole("button", { name: "Criar organização" }).click();
  await expect(page.getByRole("heading", { name: "Oficina da Ana" })).toBeVisible();

  // Plano grátis: 3 projetos. O quarto é barrado no servidor.
  await page.getByRole("link", { name: "Projetos" }).first().click();
  for (const nome of ["Site novo", "App de pedidos", "Painel interno"]) {
    await criarProjeto(page, nome);
    await expect(page.getByTestId("lista-projetos").getByText(nome)).toBeVisible();
  }
  await expect(page.getByTestId("aviso-limite")).toBeVisible();
  await criarProjeto(page, "Quarto projeto");
  await expect(page.getByText("O plano Grátis permite 3 projetos")).toBeVisible();

  // Upgrade (modo simulação, sem chave do Stripe) libera mais projetos.
  await page.getByRole("link", { name: "Plano e cobrança" }).click();
  await page.locator("form", { has: page.locator('input[name="plano"][value="pro"]') }).getByRole("button", { name: "Assinar" }).click();
  await expect(page.getByTestId("plano-atual")).toHaveText("Pro");
  await page.getByRole("link", { name: "Projetos" }).first().click();
  await criarProjeto(page, "Quarto projeto");
  await expect(page.getByTestId("lista-projetos").getByText("Quarto projeto")).toBeVisible();

  // Convite por link: a outra pessoa cria conta pelo link e entra na organização.
  await page.getByRole("link", { name: "Equipe" }).click();
  await page.getByLabel("Convidar por e-mail").fill(colega.email);
  await page.getByRole("button", { name: "Gerar convite" }).click();
  const link = await page.getByTestId("link-convite").first().inputValue();
  expect(link).toContain("/convite/");

  const outro = await browser.newContext();
  const p2 = await outro.newPage();
  await p2.goto(new URL(link).pathname);
  await expect(p2.getByRole("heading", { name: "Entrar em Oficina da Ana" })).toBeVisible();
  await p2.getByRole("link", { name: "Criar conta" }).click();
  await expect(p2).toHaveURL(/\/cadastrar\?voltar=/);
  await cadastrar(p2, colega, p2.url());
  await expect(p2).toHaveURL(/\/convite\//);
  await p2.getByRole("button", { name: "Aceitar convite" }).click();
  await expect(p2.getByRole("heading", { name: "Oficina da Ana" })).toBeVisible();

  // Membro vê os projetos, mas não pode excluir nem mudar o plano.
  await p2.getByRole("link", { name: "Projetos" }).first().click();
  await expect(p2.getByTestId("lista-projetos").getByText("Site novo")).toBeVisible();
  await expect(p2.getByRole("button", { name: "Excluir" })).toHaveCount(0);
  await p2.getByRole("link", { name: "Plano e cobrança" }).click();
  await expect(p2.getByText("Peça ao dono para assinar").first()).toBeVisible();
  await outro.close();

  await page.reload();
  await expect(page.getByTestId("lista-membros")).toContainText(colega.email);
});

test("isolamento: outra conta não vê os projetos de outra organização", async ({ page }) => {
  await cadastrar(page, { nome: "Carla", email: `carla-${sufixo}@exemplo.com`, senha: "senha-forte-789" });
  await page.getByLabel("Nome da empresa").fill("Loja da Carla");
  await page.getByRole("button", { name: "Criar organização" }).click();
  await page.getByRole("link", { name: "Projetos" }).first().click();
  await expect(page.getByText("Nenhum projeto ainda.")).toBeVisible();
  await expect(page.getByText("Site novo")).toHaveCount(0);
});

test("área logada exige login", async ({ page }) => {
  await page.goto("/app/projetos");
  await expect(page).toHaveURL(/\/entrar\?voltar=%2Fapp%2Fprojetos/);
});
