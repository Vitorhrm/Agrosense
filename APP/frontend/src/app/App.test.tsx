import { act, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, expect, it, vi } from "vitest"
import type { AuthUser } from "../features/auth/auth.types"
const mocks = vi.hoisted(() => ({ subscribe: vi.fn(), login: vi.fn(), signup: vi.fn(), logout: vi.fn(), latest: vi.fn(), getSession: vi.fn() }))
vi.mock("../features/auth/auth.service", () => ({ authService: mocks }))
vi.mock("../lib/supabase", () => ({
  getSupabase: () => ({
    auth: { getSession: mocks.getSession },
    from: (table: string) => {
      const rows = table === "agro_areas" ? [{ id: "tomato-area", name: "Bancada Tomate", crop: "Tomate", latitude: null, longitude: null }] : table === "agro_dashboard_stations" ? mocks.latest() ?? [] : []
      const query = { abortSignal: async () => ({ data: rows, error: null }), order: () => query, maybeSingle: async () => ({ data: null, error: null }), eq: () => query }
      return { select: () => query }
    },
  }),
}))
import App from "./App"
const user: AuthUser = { id: "test", email: "test@example.com", firstName: "Ana", lastName: "Silva" }
let listener: (user: AuthUser | null) => void
beforeEach(() => {
  window.history.replaceState(null, "", "/")
  mocks.subscribe.mockImplementation(callback => { listener = callback; callback(null); return vi.fn() })
})
it.each(["profile", "new-station"])("bloqueia acesso por hash à rota privada %s", async route => {
  window.history.replaceState(null, "", `/#${route}`)
  render(<App />)
  expect(await screen.findByRole("heading", { name: "Bem-vindo de volta" })).toBeInTheDocument()
  expect(window.location.hash).toBe("#login")
})
it("faz login e volta ao login quando a sessão expira", async () => {
  mocks.login.mockResolvedValue(user)
  render(<App />)
  const actions = userEvent.setup()
  await actions.type(screen.getByPlaceholderText("seu@email.com"), user.email)
  await actions.type(screen.getByPlaceholderText("Sua senha"), "senha-segura")
  await actions.click(screen.getByRole("button", { name: "Entrar" }))
  expect(await screen.findByRole("heading", { name: "Olá, Ana" })).toBeInTheDocument()
  act(() => listener(null))
  expect(await screen.findByRole("heading", { name: "Bem-vindo de volta" })).toBeInTheDocument()
})
it("apresenta erro de rede e libera nova tentativa", async () => {
  mocks.login.mockRejectedValue(new Error("Failed to fetch"))
  render(<App />)
  const actions = userEvent.setup()
  await actions.type(screen.getByPlaceholderText("seu@email.com"), user.email)
  await actions.type(screen.getByPlaceholderText("Sua senha"), "senha-segura")
  await actions.click(screen.getByRole("button", { name: "Entrar" }))
  expect(await screen.findByRole("alert")).toHaveTextContent("Verifique sua internet")
  expect(screen.getByRole("button", { name: "Entrar" })).toBeEnabled()
})
it("não envia cadastro com senhas diferentes", async () => {
  render(<App />)
  const actions = userEvent.setup()
  await actions.click(screen.getByRole("button", { name: "Criar conta" }))
  await actions.type(screen.getByPlaceholderText("Como podemos chamar você?"), "Ana")
  await actions.type(screen.getByPlaceholderText("Seu sobrenome"), "Silva")
  await actions.type(screen.getByPlaceholderText("seu@email.com"), user.email)
  await actions.type(screen.getByPlaceholderText("Mínimo de 8 caracteres"), "senha-segura")
  await actions.type(screen.getByPlaceholderText("Repita sua senha"), "senha-diferente")
  await actions.click(screen.getByRole("button", { name: "Criar conta" }))
  expect(await screen.findByRole("alert")).toHaveTextContent("As senhas não coincidem")
  expect(mocks.signup).not.toHaveBeenCalled()
})
it("restaura sessão e faz logout no perfil", async () => {
  mocks.subscribe.mockImplementation(callback => { callback(user); return vi.fn() })
  mocks.logout.mockResolvedValue(undefined)
  render(<App />)
  const actions = userEvent.setup()
  await actions.click(await screen.findByRole("button", { name: "Perfil" }))
  expect(screen.getByText(user.email)).toBeInTheDocument()
  await actions.click(screen.getByRole("button", { name: "Sair da conta" }))
  await waitFor(() => expect(window.location.hash).toBe("#login"))
})


it("mantém o início sem exemplos e sem os atalhos duplicados", async () => {
  mocks.subscribe.mockImplementation(callback => { callback(user); return vi.fn() })
  render(<App />)
  expect(await screen.findByRole("heading", { name: "Dispositivos" })).toBeInTheDocument()
  expect(await screen.findByRole("button", { name: "Abrir Bancada Tomate" })).toBeInTheDocument()
  expect(screen.queryByText(/Talhão Norte|dados agrícolas de demonstração|alertas precisam/)).not.toBeInTheDocument()
  expect(screen.queryByRole("button", { name: "Áreas e culturas" })).not.toBeInTheDocument()
  expect(screen.queryByRole("button", { name: "Telemetria das estações" })).not.toBeInTheDocument()
})

it.each([
  ["Áreas", "Áreas de cultivo"],
  ["Clima", "Clima por área"],
  ["Alertas", "Alertas"],
])("abre a seção real pela aba %s", async (tab, heading) => {
  mocks.subscribe.mockImplementation(callback => { callback(user); return vi.fn() })
  render(<App />)
  await userEvent.setup().click(await screen.findByRole("button", { name: tab }))
  expect(await screen.findByRole("heading", { name: heading })).toBeInTheDocument()
  expect(screen.queryByText(/Talhão Norte|Fazenda Sul/)).not.toBeInTheDocument()
})

it.each([
  ["Adicionar AP", "Access Point", "receiver"],
  ["Adicionar Station", "Station", "transmitter"],
])("abre %s direto na busca do tipo selecionado", async (button, heading, role) => {
  mocks.subscribe.mockImplementation(callback => { callback(user); return vi.fn() })
  const scan = vi.fn()
  vi.stubGlobal("AgroSenseBle", { scan, disconnect: vi.fn() })
  try {
    render(<App />)
    const actions = userEvent.setup()
    await actions.click(await screen.findByRole("button", { name: button }))
    expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument()
    expect(scan).not.toHaveBeenCalled()
    await actions.click(screen.getByRole("button", { name: "Buscar por Bluetooth" }))
    expect(scan).toHaveBeenCalledExactlyOnceWith(role)
  } finally {
    vi.unstubAllGlobals()
  }
})

it("abre o painel da área com as leituras e mantém a configuração atrás da engrenagem", async () => {
  mocks.subscribe.mockImplementation(callback => { callback(user); return vi.fn() })
  render(<App />)
  const actions = userEvent.setup()
  await actions.click(await screen.findByRole("button", { name: "Abrir Bancada Tomate" }))
  expect(await screen.findByRole("heading", { name: /Condição da área/ })).toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Analisar com IA" })).toBeInTheDocument()
  expect(screen.getByText("Sem leituras recentes")).toBeInTheDocument()
  await actions.click(screen.getByRole("button", { name: "Configurar área" }))
  expect(await screen.findByRole("heading", { name: "Configurar área", level: 1 })).toBeInTheDocument()
})

it("analisa automaticamente ao abrir e ao detectar nova coleta com o app aberto", async () => {
  mocks.subscribe.mockImplementation(callback => { callback(user); return vi.fn() })
  mocks.getSession.mockResolvedValue({ data: { session: { access_token: "test-token" } } })
  let received = Date.now() - 1000
  mocks.latest.mockImplementation(() => [{ node: "station1", area_id: "tomato-area", received_at: new Date(received).toISOString() }])
  const request = vi.fn().mockResolvedValue({ ok: true, json: async () => ({
    text: "Aguarde para irrigar.", action: "wait_rain", sensors: [], weather: { source: "Open-Meteo", fetched_at: new Date().toISOString() },
  }) })
  vi.stubGlobal("fetch", request)
  try {
    render(<App />)
    await waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    expect(await screen.findByText("Aguarde para irrigar")).toBeInTheDocument()
    received += 500
    act(() => window.dispatchEvent(new Event("focus")))
    await waitFor(() => expect(request).toHaveBeenCalledTimes(2))
    await userEvent.setup().click(await screen.findByRole("button", { name: "Abrir Bancada Tomate" }))
    expect(await screen.findByText("Aguarde para irrigar.")).toBeInTheDocument()
    expect(request).toHaveBeenCalledTimes(2)
  } finally {
    mocks.latest.mockReset()
    vi.unstubAllGlobals()
  }
})
