import { useEffect, useState, type ReactNode } from "react"
import type { DeviceRole } from "../features/devices/provisioning.ble"
import type { Screen } from "../types/navigation"
import type { AuthUser } from "../features/auth/auth.types"
import { authService } from "../features/auth/auth.service"
import { errorMessage } from "../features/auth/auth.errors"
import { AppShell } from "../components/AppShell/AppShell"
import { DeviceSetupSection } from "../components/DeviceSetupSection/DeviceSetupSection"
import { stationStatus, useDashboard } from "../features/dashboard/dashboard"
import { TopBar } from "../components/TopBar/TopBar"
import { Register } from "../screens/Register/Register"
import { NewStation } from "../screens/NewStation/NewStation"
import { CropScreen } from "../screens/CropScreen/CropScreen"
import { Login } from "../screens/Login/Login"
import { ProfileScreen } from "../screens/ProfileScreen/ProfileScreen"
import { HomeScreen } from "../screens/HomeScreen/HomeScreen"
import { TelemetryScreen } from "../screens/TelemetryScreen/TelemetryScreen"
import { AreaScreen, AreasScreen, AreaClimateScreen } from "../screens/AreaScreen/AreaScreen"
import { AssessmentProvider } from "../features/assessment/AssessmentProvider"
import "./App.css"

const screens = ["login", "register", "home", "devices", "areas", "area", "crop", "weather", "alerts", "profile", "new-area", "new-station", "telemetry"] as const
type ActiveScreen = typeof screens[number]
const previousScreens = new Map<string, ActiveScreen>([
  ["station", "telemetry"],
  ["weather-detail", "weather"], ["live-weather", "weather"], ["history", "alerts"],
])
const isPublicScreen = (screen: Screen) => screen === "login" || screen === "register"

export default function App() {
  const [screen, setScreen] = useState<ActiveScreen>("login")
  const [deviceRole, setDeviceRole] = useState<DeviceRole>()
  const [selectedAreaId, setSelectedAreaId] = useState<string>()
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [sessionError, setSessionError] = useState("")

  const navigate = (next: ActiveScreen, replace = false, role?: DeviceRole, areaId?: string) => {
    if (replace) window.history.replaceState({ screen: next, deviceRole: role, areaId }, "", `#${next}`)
    else window.history.pushState({ screen: next, deviceRole: role, areaId }, "", `#${next}`)
    setScreen(next)
    setDeviceRole(role)
    setSelectedAreaId(areaId)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const safeScreen = (requested: ActiveScreen) =>
    !user && !isPublicScreen(requested) ? "login" : user && isPublicScreen(requested) ? "home" : requested

  useEffect(() => {
    try {
      return authService.subscribe(session => {
        setUser(session)
        setLoading(false)
      })
    } catch (error: unknown) {
      setSessionError(errorMessage(error))
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (loading) return
    const update = () => {
      const hash = window.location.hash.slice(1)
      const next = safeScreen(screens.find(item => item === hash) ?? previousScreens.get(hash) ?? (user ? "home" : "login"))
      const role = window.history.state?.deviceRole
      const areaId = window.history.state?.areaId
      navigate(next, true, next === "new-station" && (role === "receiver" || role === "transmitter") ? role : undefined,
        (next === "area" || next === "crop") && typeof areaId === "string" ? areaId : undefined)
    }
    update()
    window.addEventListener("popstate", update)
    window.addEventListener("hashchange", update)
    return () => { window.removeEventListener("popstate", update); window.removeEventListener("hashchange", update) }
  }, [user, loading])

  const go = (next: Screen) => navigate(safeScreen(previousScreens.get(next) ?? (next as ActiveScreen)))
  const openArea = (id: string) => navigate("area", false, undefined, id)
  const handleLogin = (newUser: AuthUser) => { setSessionError(""); setUser(newUser); navigate("home", true) }
  const handleLogout = () => { setUser(null); navigate("login", true) }
  if (loading) return <div className="session-loading">Carregando...</div>

  const views: Record<ActiveScreen, ReactNode> = {
    login: <Login go={go} onLogin={handleLogin} />,
    register: <Register go={go} onLogin={handleLogin} />,
    home: <HomeScreen go={go} user={user} onAddDevice={role => navigate("new-station", false, role)} onOpenArea={openArea} />,
    devices: <AppShell screen="devices" go={go}>
      <TopBar title="Dispositivos" />
      <section className="page">
        <DeviceSetupSection onAddAccessPoint={() => navigate("new-station", false, "receiver")} onAddStation={() => navigate("new-station", false, "transmitter")} />
      </section>
    </AppShell>,
    areas: user && <AreasScreen go={go} userId={user.id} openArea={openArea} />,
    area: user && <AreaScreen key={selectedAreaId} go={go} userId={user.id} areaId={selectedAreaId} editArea={id => navigate("crop", false, undefined, id)} />,
    crop: user && <CropScreen key={selectedAreaId} go={go} initialAreaId={selectedAreaId} onBack={() => selectedAreaId ? openArea(selectedAreaId) : go("areas")} />,
    weather: user && <AreaClimateScreen go={go} userId={user.id} openArea={openArea} />,
    alerts: <LiveAlerts go={go} userId={user?.id} />,
    profile: <ProfileScreen go={go} user={user} onLogout={handleLogout} />,
    "new-area": user && <CropScreen key={user.id + ":new"} go={go} mode="new" onBack={() => go("areas")} />,
    "new-station": user && <NewStation key={`${user.id}:${deviceRole ?? ""}`} go={go} userId={user.id} initialRole={deviceRole} />,
    telemetry: user && <TelemetryScreen key={user.id} userId={user.id} go={go} />,
  }
  return <>{sessionError && <div className="session-error" role="alert">{sessionError}</div>}{user ? <AssessmentProvider key={user.id} userId={user.id}>{views[safeScreen(screen)]}</AssessmentProvider> : views[safeScreen(screen)]}</>
}

function LiveAlerts({ go, userId }: { go: (screen: Screen) => void; userId?: string }) {
  const { data, loading, error } = useDashboard(userId)
  const offline = data.stations.filter(station => stationStatus(station) === "offline")
  return <AppShell screen="alerts" go={go}>
    <TopBar title="Alertas" />
    <section className="page crop-management">
      {loading ? <p role="status">Consultando estações…</p> :
        error ? <p role="alert">Não foi possível consultar os alertas.</p> :
        offline.length ? offline.map(station => <article key={station.node} className="crop-config">
          <h2>{station.node} offline</h2>
          <p>Última leitura em {new Date(station.received_at ?? "").toLocaleString("pt-BR")}.</p>
          <button type="button" onClick={() => go("telemetry")}>Ver leituras</button>
        </article>) : <p>Nenhuma estação com atraso superior a duas horas.</p>}
    </section>
  </AppShell>
}