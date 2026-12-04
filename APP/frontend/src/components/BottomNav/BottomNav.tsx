import { Bell, CloudRain, Home, Map, RadioTower, User } from "lucide-react"
import type { Screen, IconType } from "../../types/navigation"
import "./BottomNav.css"

export function BottomNav({
  screen,
  go,
}: {
  screen: Screen
  go: (screen: Screen) => void
}) {
  const items: {
    label: string
    icon: IconType
    screen: Screen
  }[] = [
    { label: "Início", icon: Home, screen: "home" },
    { label: "Áreas", icon: Map, screen: "areas" },
    { label: "Clima", icon: CloudRain, screen: "weather" },
    { label: "Alertas", icon: Bell, screen: "alerts" },
    { label: "Dispositivos", icon: RadioTower, screen: "devices" },
    { label: "Perfil", icon: User, screen: "profile" },
  ]
  return (
    <nav className="bottom-nav" aria-label="Navegação principal">
      {items.map((item) => {
        const active =
          screen === item.screen ||
          (item.screen === "devices" && screen === "new-station") ||
          (item.screen === "areas" &&
            ["area", "station", "new-area", "crop"].includes(
              screen,
            )) ||
          (item.screen === "weather" && (screen === "weather-detail" || screen === "live-weather"))
        const Icon = item.icon
        return (
          <button
            key={item.label}
            className={active ? "active" : ""}
            onClick={() => go(item.screen)}
          >
            <span className="nav-icon">
              <Icon size={21} strokeWidth={active ? 2.5 : 2} />
            </span>
            <span>{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
