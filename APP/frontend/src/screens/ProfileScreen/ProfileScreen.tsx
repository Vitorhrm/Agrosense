import { useState } from "react"
import { ChevronRight, Leaf, LogOut } from "lucide-react"
import { TopBar } from "../../components/TopBar/TopBar"
import { AppShell } from "../../components/AppShell/AppShell"
import { stationStatus, useDashboard } from "../../features/dashboard/dashboard"
import { Badge } from "../../components/Badge/Badge"
import type { Screen } from "../../types/navigation"
import type { AuthUser } from "../../features/auth/auth.types"
import { authService } from "../../features/auth/auth.service"
import { errorMessage } from "../../features/auth/auth.errors"
import "./ProfileScreen.css"

export function ProfileScreen({ go, user, onLogout }: { go: (screen: Screen) => void, user: AuthUser | null, onLogout: () => void }) {
  const { data, loading, error } = useDashboard(user?.id)
  const online = data.stations.filter(station => stationStatus(station) === "online").length
  const offline = data.stations.filter(station => stationStatus(station) === "offline").length
  const menu = [
    [Leaf, "Parâmetros das culturas", "crop"],
  ] as const

  const [logoutError, setLogoutError] = useState("")
  const [loggingOut, setLoggingOut] = useState(false)
  const handleLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    setLogoutError("")
    try {
      await authService.logout()
      onLogout()
    } catch (e: unknown) {
      setLogoutError(errorMessage(e))
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <AppShell screen="profile" go={go}>
      <TopBar
        title="Perfil"
        subtitle="Sua conta e configurações"
      />
      <section className="page">
        <div className="profile-card">
          <div className="avatar">{user?.firstName?.[0] || "U"}{user?.lastName?.[0] || ""}</div>
          <div>
            <h2>{user?.firstName} {user?.lastName}</h2>
            <p>{user?.email}</p>
            <Badge tone="success">Produtor conectado</Badge>
          </div>
        </div>
        {!loading && !error && <div className="profile-stats">
          <div><strong>{data.areas.length}</strong><span>Áreas</span></div>
          <div><strong>{data.stations.length}</strong><span>Estações</span></div>
          <div><strong className="green-text">{online}</strong><span>Online</span></div>
          <div><strong className="red-text">{offline}</strong><span>Offline</span></div>
        </div>}
        <div className="section-title">
          <div>
            <span>CONTA E DADOS</span>
          </div>
        </div>
        <div className="menu-list">
          {menu.map(([Icon, label, target]) => (
            <button key={label} onClick={() => go(target)}>
              <span>
                <Icon size={19} />
              </span>
              <strong>{label}</strong>
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
        {logoutError && <div className="inline-alert" role="alert">{logoutError}</div>}
        <button className="logout-button" onClick={handleLogout} disabled={loggingOut}>
          <LogOut size={19} /> {loggingOut ? "Saindo..." : "Sair da conta"}
        </button>
        <p className="app-version">
          AgroSense · Versão 1.0.0
          <br />
          Projeto acadêmico de monitoramento agrícola
        </p>
      </section>
    </AppShell>
  )
}
