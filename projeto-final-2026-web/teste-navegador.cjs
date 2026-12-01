const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { mkdirSync } = require("node:fs");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core");

const base = process.env.AGROSENSE_URL || "http://127.0.0.1:5180/";
let browser;
let caseNumber = 0;

before(async () => {
  browser = await chromium.launch({ channel: "msedge" });
});
after(async () => {
  await browser?.close();
});

async function inBrowser(run) {
  const id = "CP0" + ++caseNumber;
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(4500);
  try {
    await page.goto(base);
    await run(page);
  } finally {
    if (process.env.AGROSENSE_CAPTURES) {
      mkdirSync(process.env.AGROSENSE_CAPTURES, { recursive: true });
      await page.screenshot({ path: path.join(process.env.AGROSENSE_CAPTURES, id + ".png") });
    }
    await page.context().close();
  }
}

async function demo(page) {
  await page.getByRole("button", { name: "Entrar na demonstração" }).click();
  await page.getByText("Dados fictícios para demonstração.", { exact: true }).waitFor();
}

async function openArea(page, name) {
  await demo(page);
  await page.getByText(name, { exact: true }).click();
  const title = page.locator(".area-title-block .screen-title");
  await title.waitFor();
  assert.equal(await title.innerText(), name, "O detalhe deve corresponder ao cartão clicado.");
}

test("Rejeita login com credenciais fictícias", () => inBrowser(async page => {
  await page.getByPlaceholder("seu@email.com").fill("teste@example.test");
  await page.getByPlaceholder("Mínimo de 6 caracteres").fill("invalida");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.getByText(/Login inválido/).waitFor();
}));

test("Abre os detalhes de Talhão Norte", () => inBrowser(page => openArea(page, "Talhão Norte")));

for (const [action, label] of [
  ["Adicionar Access Point", "Access Point (AP)"],
  ["Adicionar Station", "Station"],
]) {
  test(action + " seleciona o tipo correto", () => inBrowser(async page => {
    await demo(page);
    await page.getByRole("button", { name: action, exact: true }).click();
    await page.locator(".device-preview__selected").getByText(label, { exact: true }).waitFor();
    await page.getByRole("heading", { name: "Início da busca Bluetooth" }).waitFor();
  }));
}

test("Abre os detalhes de Fazenda Sul ao selecionar Fazenda Sul",
  () => inBrowser(page => openArea(page, "Fazenda Sul")));
