import { useState } from "react"
import { Cloud, Droplet, Gauge, Leaf, MapPin, Plus, RadioTower, Search, Settings, Thermometer, Wind } from "lucide-react"
import { AppShell } from "../../components/AppShell/AppShell"
import { Badge } from "../../components/Badge/Badge"
import { TopBar } from "../../components/TopBar/TopBar"
import { areaSummary, stationStatus, useDashboard, type DashboardArea, type DashboardData } from "../../features/dashboard/dashboard"
import { relativeSoilIndex } from "../../lib/soilIndex"
import type { IconType, Screen } from "../../types/navigation"
import { AreaAssessment } from "../CropScreen/AreaAssessment"
import { DashboardCard, useAreaForecast } from "../HomeScreen/HomeScreen"
import "./AreaScreen.css"

type Props = { go: (screen: Screen) => void; userId: string }
type ListProps = Props & { openArea: (id: string) => void }

export function AreasScreen({ go, userId, openArea }: ListProps) {
  const { data, loading, error } = useDashboard(userId)
  const [search, setSearch] = useState("")
  const query = search.trim().toLocaleLowerCase("pt-BR").normalize("NFD").replace(/\p{M}/gu, "")
  const areas = data.areas.filter(area => `${area.name} ${area.crop}`.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/\p{M}/gu, "").includes(query))
  return <AppShell screen="areas" go={go}>
    <TopBar title="Áreas de cultivo" action={<button type="button" className="icon-button" aria-label="Nova área" onClick={() => go("new-area")}><Plus size={21} /></button>} />
    <section className="page figma-area">
      <label className="search-box"><Search size={19} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Buscar área ou cultura" aria-label="Buscar área ou cultura" /></label>
      <DashboardStatus loading={loading} error={error} />
      {!loading && !error && <div className="area-chips"><Badge tone="success">Todas · {data.areas.length}</Badge></div>}
      {!loading && !error && !areas.length && <p>{query ? "Nenhuma área encontrada." : "Você ainda não cadastrou uma área."}</p>}
      <div className="cards-stack">{areas.map(area => <DashboardCard key={area.id} area={area} data={data} now={Date.now()} open={() => openArea(area.id)} />)}</div>
    </section>
  </AppShell>
}

const measurement = (value: number | null | undefined, unit: string) => typeof value === "number" && Number.isFinite(value)
  ? value.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + unit : "—"
const readingTime = (date: string) => new Date(date).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })

function Metric({ icon: Icon, label, value, tone = "green" }: { icon: IconType; label: string; value: string; tone?: string }) {
  return <div className="metric"><span className={`metric-icon tone-${tone}`}><Icon size={18} /></span><span><small>{label}</small><strong>{value}</strong></span></div>
}

function DashboardStatus({ loading, error }: { loading: boolean; error: boolean }) {
  if (loading) return <p role="status">Carregando áreas…</p>
  if (error) return <p role="alert">Não foi possível carregar os dados.</p>
  return null
}

export function AreaScreen({ go, userId, areaId, editArea }: Props & { areaId?: string; editArea: (id: string) => void }) {
  const { data, loading, error } = useDashboard(userId, true)
  const area = data.areas.find(item => item.id === areaId)
  const now = Date.now()
  const stations = data.stations.filter(station => station.area_id === areaId)
  const online = stations.filter(station => stationStatus(station, now) === "online")
  const latest = online.map(station => station.received_at ?? "").sort().at(-1)
  const summary = areaSummary(areaId ?? "", data, now)

  function average(key: "temp_c" | "air_rh_pct" | "pressure_hpa") {
    const values = online.flatMap(station => typeof station[key] === "number" && Number.isFinite(station[key]) ? [station[key]] : [])
    return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null
  }

  return <AppShell screen="area" go={go}>
    <TopBar title={area?.name ?? "Área"} back onBack={() => go("areas")} action={area && <button type="button" className="icon-button" aria-label="Configurar área" onClick={() => editArea(area.id)}><Settings size={21} /></button>} />
    <section className="page figma-area">
      <DashboardStatus loading={loading} error={error} />
      {!loading && !error && !area && <p>Área não encontrada.</p>}
      {area && <>
        <div className="area-title-block"><span className="crop-icon"><Leaf size={24} /></span><span><span className="dashboard-crop">{area.crop}</span><span className="screen-title">{area.name}</span><small>{stations.length} {stations.length === 1 ? "estação" : "estações"} · {summary.online} online{summary.offline > 0 && ` · ${summary.offline} offline`}</small></span></div>
        <AreaAssessment areaId={area.id} />
        <h2 className="section-heading">Condição da área <small>{latest ? readingTime(latest) : "Sem leituras recentes"}</small></h2>
        <div className="sensor-grid">
          <Metric icon={Droplet} label="Índice do solo" value={measurement(summary.moisture, "%")} />
          <Metric icon={Thermometer} label="Temperatura média" value={measurement(average("temp_c"), " °C")} tone="amber" />
          <Metric icon={Wind} label="Umidade do ar" value={measurement(average("air_rh_pct"), "%")} tone="blue" />
          <Metric icon={Gauge} label="Pressão" value={measurement(average("pressure_hpa"), " hPa")} tone="blue" />
        </div>
        {summary.moisture !== null && <p className="soil-index-note">Índice na escala da sonda. A análise usa a referência cadastrada na área.</p>}
        <h2 className="section-heading">Clima desta área</h2>
        <WeatherCard area={area} data={data} />
        <h2 className="section-heading">Estações <button type="button" className="link-text" onClick={() => go("new-station")}>+ Adicionar</button></h2>
        {!stations.length && <p>Nenhuma estação vinculada. Use as configurações da área para vincular uma.</p>}
        {stations.map(station => {
          const status = stationStatus(station, now)
          const label = { online: "Online", stale: "Com atraso", offline: "Offline", pending: "Sem leitura" }[status]
          const moisture = relativeSoilIndex(station, station)
          return <button type="button" className="station-item" key={station.node} onClick={() => go("telemetry")}>
            <span className="station-icon"><RadioTower size={20} /></span>
            <span className="station-info"><strong>{station.node}</strong><small>{station.received_at ? `Última leitura: ${readingTime(station.received_at)}` : "Aguardando primeira leitura"}</small></span>
            <span className="station-end"><Badge tone={status === "online" ? "success" : status === "offline" ? "danger" : "neutral"}>{label}</Badge>{moisture && <small><Droplet size={13} /> {measurement(moisture.value, "%")}</small>}</span>
          </button>
        })}
      </>}
    </section>
  </AppShell>
}

function WeatherCard({ area, data, open }: { area: DashboardArea; data: DashboardData; open?: () => void }) {
  const { latitude, longitude } = area.latitude != null && area.longitude != null
    ? area : data.locations.find(item => item.area_id === area.id) ?? area
  const forecast = useAreaForecast(latitude, longitude)
  const weather = typeof forecast === "object" ? forecast : undefined
  const today = weather?.daily[0]
  const nextRain = weather?.daily.find(day => (day.precipitation_mm ?? 0) > 0)
  const dateLabel = (date: string) => date === today?.date ? "Hoje" : date.slice(5).split("-").reverse().join("/")
  return <article className="weather-detail">
    {open && <div className="climate-head"><div><small className="dashboard-crop">{area.crop}</small><h2>{area.name}</h2></div></div>}
    {weather ? <>
      <div className="weather-main"><span><Cloud size={34} /></span><div><strong>{measurement(weather.current.temp_c, " °C")}</strong><small>Temperatura atual</small></div><div className="rain-prob"><small>Chuva hoje</small><strong>{measurement(today?.precipitation_probability_pct, "%")}</strong></div></div>
      <div className="weather-facts">
        <span><small>Próxima chuva</small><strong>{nextRain ? dateLabel(nextRain.date) : "Sem chuva prevista"}</strong></span>
        <span><small>Volume previsto</small><strong>{measurement(nextRain?.precipitation_mm, " mm")}</strong></span>
      </div>
      <div className="hour-preview" aria-label="Previsão diária">{weather.daily.slice(0, 4).map(day => <span key={day.date}><small>{dateLabel(day.date)}</small><Droplet size={15} /><strong>{measurement(day.precipitation_probability_pct, "%")}</strong></span>)}</div>
      <p className="location-note"><MapPin size={15} /> Previsão local · Open-Meteo</p>
    </> : <p role="status">{latitude == null || longitude == null ? "Localização pendente." : forecast ? "Previsão indisponível." : "Consultando previsão…"}</p>}
    {open && <button type="button" className="link-text" onClick={open}>Ver área</button>}
  </article>
}

export function AreaClimateScreen({ go, userId, openArea }: ListProps) {
  const { data, loading, error } = useDashboard(userId)
  return <AppShell screen="weather" go={go}>
    <TopBar title="Clima por área" />
    <section className="page figma-area">
      <p className="info-banner"><MapPin size={18} /> Cada previsão usa a localização cadastrada para a área ou estação.</p>
      <DashboardStatus loading={loading} error={error} />
      {!loading && !error && !data.areas.length && <p>Cadastre uma área para ver a previsão.</p>}
      {data.areas.map(area => <WeatherCard key={area.id} area={area} data={data} open={() => openArea(area.id)} />)}
    </section>
  </AppShell>
}
