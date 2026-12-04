import { useEffect, useState } from "react"
import { Activity, Bell, ChevronRight, CloudRain, Droplet, Leaf, Plus } from "lucide-react"
import { AppShell } from "../../components/AppShell/AppShell"
import { Button } from "../../components/Button/Button"
import { Badge } from "../../components/Badge/Badge"
import { DeviceSetupSection } from "../../components/DeviceSetupSection/DeviceSetupSection"
import { areaSummary, stationStatus, useDashboard, type DashboardArea, type DashboardData } from "../../features/dashboard/dashboard"
import { recommendationLabel, useAreaAssessment } from "../../features/assessment/AssessmentProvider"
import type { DeviceRole } from "../../features/devices/provisioning.ble"
import type { Screen } from "../../types/navigation"
import type { AuthUser } from "../../features/auth/auth.types"
import "../../components/AreaCard/AreaCard.css"
import "./HomeScreen.css"

type Day = { date: string; precipitation_probability_pct: number | null; precipitation_mm: number | null }
type Weather = { current: { temp_c: number }; daily: Day[] }

export function DashboardCard({ area, data, now, open }: {
  area: DashboardArea; data: DashboardData; now: number; open: () => void
}) {
  const summary = areaSummary(area.id, data, now)
  const { latitude, longitude } = area.latitude != null && area.longitude != null
    ? area : data.locations.find(item => item.area_id === area.id) ?? area
  const forecast = useAreaForecast(latitude, longitude)
  const weather = typeof forecast === "object" ? forecast : undefined
  return <AreaCardContent area={area} summary={summary} weather={weather} forecast={forecast} hasLocation={latitude !== null && longitude !== null} open={open} />
}

export function useAreaForecast(latitude: number | null, longitude: number | null) {
  const [forecast, setForecast] = useState<Weather | "unavailable">()
  useEffect(() => {
    if (latitude === null || longitude === null) return
    const controller = new AbortController()
    const base = import.meta.env.VITE_AGROSENSE_API_URL || window.location.origin
    const query = new URLSearchParams({ lat: latitude.toFixed(3), lon: longitude.toFixed(3) })
    fetch(new URL("/api/forecast?" + query, base), { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error()
        const weather: Weather = await response.json()
        if (!Number.isFinite(weather.current?.temp_c) || !Array.isArray(weather.daily)) throw new Error()
        if (!controller.signal.aborted) setForecast(weather)
      })
      .catch(() => { if (!controller.signal.aborted) setForecast("unavailable") })
    return () => controller.abort()
  }, [latitude, longitude])
  return forecast
}

function AreaCardContent({ area, summary, weather, forecast, hasLocation, open }: {
  area: DashboardArea; summary: ReturnType<typeof areaSummary>; weather?: Weather
  forecast: Weather | "unavailable" | undefined; hasLocation: boolean; open: () => void
}) {
  const { analysis, loading, error } = useAreaAssessment(area.id)
  const decision = recommendationLabel(analysis?.action)
  const rain = weather?.daily.find(day => (day.precipitation_mm ?? 0) > 0)
  return <article className="area-card">
    <button className="area-card-open" type="button" aria-label={`Abrir ${area.name}`} onClick={open} />
    <div className="area-card-head">
      <div className="area-title"><p className="dashboard-crop">{area.crop}</p><h3>{area.name}</h3></div>
      <ChevronRight size={19} aria-hidden="true" />
    </div>
    <div className="status-row">
      <Badge tone="neutral">{summary.stations} {summary.stations === 1 ? "estação" : "estações"}</Badge>
      {summary.online > 0 && <Badge tone="success">{summary.online} online</Badge>}
      {summary.offline > 0 && <Badge tone="danger">{summary.offline} offline</Badge>}
    </div>
    <div className="area-stats">
      <div><span>Índice médio do solo</span><strong>{summary.moisture === null ? "—" : `${summary.moisture}%`}</strong>
        {summary.moisture === null ? <p>Sem leitura recente calibrada</p> : <div className="progress"><i style={{ width: `${summary.moisture}%` }} /></div>}
      </div>
      <div><span>Clima da área</span><strong>{weather ? `${weather.current.temp_c.toLocaleString("pt-BR")}°` : "—"}
        {weather?.daily[0]?.precipitation_probability_pct != null &&
          <small><CloudRain size={14} />{weather.daily[0].precipitation_probability_pct}%</small>}
      </strong><p>{rain ? `Chuva: ${rain.date.split("-").reverse().join("/")}` : weather ? "Sem chuva indicada" :
        !hasLocation ? "Localização pendente" : forecast ? "Previsão indisponível" : "Consultando previsão…"}</p></div>
    </div>
    <div className="recommend-strip dashboard-recommend">
      <div><span>Recomendação</span><strong>{decision ?? (loading ? "Atualizando recomendação…" : error ? "Análise indisponível" : "Aguardando dados da área")}</strong></div>
      <span className="round-arrow"><ChevronRight size={17} /></span>
    </div>
  </article>
}

export function HomeScreen({ go, user, onAddDevice, onOpenArea }: {
  go: (screen: Screen) => void
  user: AuthUser | null
  onAddDevice: (role: DeviceRole) => void
  onOpenArea: (id: string) => void
}) {
  const { data, loading, error } = useDashboard(user?.id)
  const now = Date.now()
  const online = data.stations.filter(station => stationStatus(station, now) === "online").length
  const offline = data.stations.filter(station => stationStatus(station, now) === "offline").length
  const initials = [user?.firstName?.[0], user?.lastName?.[0]].filter(Boolean).join("") || "P"
  return <AppShell screen="home" go={go}>
    <header className="dashboard-heading">
      <div>
        <span>PAINEL GERAL</span>
        <h1>Olá, {user?.firstName || "Produtor"}</h1>
        <p>Acompanhe suas áreas e tome decisões de irrigação com mais segurança.</p>
      </div>
      <button type="button" className="dashboard-avatar" aria-label="Abrir perfil" onClick={() => go("profile")}>{initials}</button>
      {offline > 0 && <button type="button" className="dashboard-alert" onClick={() => go("alerts")}>
        <Bell size={19} /> {offline} {offline === 1 ? "estação offline" : "estações offline"} <ChevronRight size={18} />
      </button>}
    </header>
    <section className="page dashboard-page">
      <div className="dashboard-indicators">
        <div><span className="dashboard-indicator-icon"><Leaf size={18} /></span><div><small>Áreas monitoradas</small><strong>{loading || error ? "—" : data.areas.length}</strong></div></div>
        <div><span className="dashboard-indicator-icon"><Activity size={18} /></span><div><small>Estações online</small><strong>{loading || error ? "—" : `${online} de ${data.stations.length}`}</strong></div></div>
        <button type="button" onClick={() => go("areas")}><span className="dashboard-indicator-icon"><Droplet size={18} /></span><span><small>Irrigação</small><strong>Ver análise por área</strong></span></button>
      </div>
      <DeviceSetupSection onAddAccessPoint={() => onAddDevice("receiver")} onAddStation={() => onAddDevice("transmitter")} />
      <div className="section-title dashboard-list-title">
        <h2>Minhas áreas</h2>
        {!loading && !error && <span>{data.areas.length} {data.areas.length === 1 ? "área" : "áreas"}</span>}
      </div>
      {loading && <p role="status">Carregando áreas…</p>}
      {error && <p role="alert">Não foi possível carregar o painel. Abra Áreas para tentar novamente.</p>}
      {!loading && !error && data.areas.length === 0 && <p>Você ainda não cadastrou uma área.</p>}
      <div className="cards-stack dashboard-cards">
        {data.areas.map(area => <DashboardCard key={area.id} area={area} data={data} now={now} open={() => onOpenArea(area.id)} />)}
      </div>
      <Button variant="secondary" full icon={Plus} onClick={() => go("new-area")}>Nova área</Button>
    </section>
  </AppShell>
}
