import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import App from "../src/App";

beforeEach(() => vi.spyOn(window, "scrollTo").mockImplementation(() => {}));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function openDemo() {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Entrar na demonstração" }));
}

it("I01 integra a entrada da demonstração com painel e navegação", () => {
  openDemo();
  expect(screen.queryByRole("button", { name: "Entrar na demonstração" })).toBeNull();
  expect(screen.getByText("Dados fictícios para demonstração.")).toBeTruthy();
  expect(screen.getAllByRole("navigation", { name: "Navegação principal" }).length).toBeGreaterThan(0);
});

it("I02 integra o atalho de AP com o estado e a tela de configuração", () => {
  openDemo();
  fireEvent.click(screen.getByRole("button", { name: "Adicionar Access Point" }));
  expect(screen.getByRole("heading", { name: "Adicionar Access Point" })).toBeTruthy();
  expect(screen.getByText("Access Point (AP)")).toBeTruthy();
});

it("I03 integra o atalho de Station com o estado e a tela de configuração", () => {
  openDemo();
  fireEvent.click(screen.getByRole("button", { name: "Adicionar Station" }));
  expect(screen.getByRole("heading", { name: "Adicionar Station" })).toBeTruthy();
  expect(screen.getByText("Station")).toBeTruthy();
});

function navigate(name: string) {
  const desktopNav = within(screen.getByRole("complementary")).getByRole("navigation");
  fireEvent.click(within(desktopNav).getByRole("button", { name }));
}

it.each([
  ["I04", "Al", "ana@example.test", "senhaforte", "senhaforte", "Informe seu nome completo."],
  ["I05", "Ana Silva", "ana", "senhaforte", "senhaforte", "Informe um e-mail válido."],
  ["I06", "Ana Silva", "ana@example.test", "12345", "12345", "A senha deve ter pelo menos 6 caracteres."],
  ["I07", "Ana Silva", "ana@example.test", "senhaforte", "outrasenha", "As senhas não coincidem."],
  ["I08", "Ana Silva", "ana@example.test", "senhaforte", "senhaforte", "Cadastro indisponível na demonstração."],
])("%s verifica as regras do formulário de cadastro", (_id, name, email, password, confirm, message) => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));
  for (const [placeholder, value] of [
    ["Seu nome completo", name],
    ["seu@email.com", email],
    ["Mínimo de 6 caracteres", password],
    ["Digite a senha novamente", confirm],
  ]) {
    fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });
  }
  fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));
  expect(screen.getByRole("alert").textContent).toContain(message);
});

it("I09 mostra previsões distintas e abre os detalhes climáticos de Talhão Norte", () => {
  openDemo();
  navigate("Clima");
  const north = screen.getByRole("button", { name: /Talhão Norte/ });
  const south = screen.getByRole("button", { name: /Fazenda Sul/ });
  expect(within(north).getByText("11,4 mm previstos")).toBeTruthy();
  expect(within(south).getByText("0 mm nas próximas 24h")).toBeTruthy();
  fireEvent.click(north);
  expect(screen.getByText("AGUARDAR CHUVA", { exact: true })).toBeTruthy();
});

it("I10 abre os detalhes da estação a partir do alerta crítico", () => {
  openDemo();
  fireEvent.click(screen.getByRole("button", { name: /2 alertas precisam/ }));
  fireEvent.click(screen.getByText("Estação Sul offline", { exact: true }));
  expect(screen.getByText("Detalhes da estação", { exact: true })).toBeTruthy();
  expect(screen.getByText("Última leitura às 14:20", { exact: true })).toBeTruthy();
});

it("I11 encerra a demonstração pelo perfil", () => {
  openDemo();
  navigate("Perfil");
  fireEvent.click(screen.getByRole("button", { name: "Sair da demonstração" }));
  expect(screen.getByText("Boas-vindas", { exact: true })).toBeTruthy();
  expect(screen.queryByRole("complementary")).toBeNull();
});

it("I12 abre o histórico de recomendações pelo perfil", () => {
  openDemo();
  navigate("Perfil");
  fireEvent.click(screen.getByText("Histórico de recomendações", { exact: true }));
  expect(screen.getByText("Histórico de recomendações", { exact: true })).toBeTruthy();
  expect(screen.getByText("AGUARDAR CHUVA", { exact: true })).toBeTruthy();
});

it("I13 abre o formulário de nova área e volta à lista ao concluir", () => {
  openDemo();
  fireEvent.click(screen.getByRole("button", { name: "Nova área" }));
  expect(screen.getByText("Nova área", { exact: true })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Criar área" }));
  expect(screen.getByText("Áreas de cultivo", { exact: true })).toBeTruthy();
});

it("I14 abre a seção de dispositivos pela navegação principal", () => {
  openDemo();
  navigate("Dispositivos");
  expect(screen.getByRole("button", { name: "Adicionar Access Point" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Adicionar Station" })).toBeTruthy();
});
