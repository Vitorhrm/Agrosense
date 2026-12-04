import { useEffect, useState, type FormEvent } from "react"
import { AppShell } from "../../components/AppShell/AppShell"
import { TopBar } from "../../components/TopBar/TopBar"
import { getSupabase } from "../../lib/supabase"
import { type SoilCalibration } from "../../lib/soilIndex"
import type { Screen } from "../../types/navigation"
import { captureStationLocation } from "../../features/devices/stationLocation"
import { CropReference } from "./CropReference"
import { AreaSoil } from "./AreaSoil"
import { AreaAssessment } from "./AreaAssessment"
import "./CropScreen.css"

type Area = {
  id: string; name: string | null; crop: string | null
  latitude: number | null; longitude: number | null
  soil_unit: "relative_index" | "vwc_pct" | null
  soil_min: number | null; soil_max: number | null
}
type Station = SoilCalibration & { node: string; area_id: string | null }
type Forecast = {
  fetched_at: string
  daily: { date: string; temp_min_c: number; temp_max_c: number; precipitation_probability_pct: number | null; precipitation_mm: number | null }[]
}

function AreaForecast({ latitude, longitude }: { latitude: number; longitude: number }) {
  const [result, setResult] = useState<{ forecast: Forecast } | { error: string }>()
  useEffect(() => {
    const controller = new AbortController()
    const base = import.meta.env.VITE_AGROSENSE_API_URL || window.location.origin
    // A previsão não precisa da precisão completa da coordenada cadastrada.
    const query = new URLSearchParams({ lat: latitude.toFixed(3), lon: longitude.toFixed(3) })
    fetch(new URL("/api/forecast?" + query, base), { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error()
        const forecast: Forecast = await response.json()
        if (!Array.isArray(forecast.daily) || !forecast.fetched_at) throw new Error()
        setResult({ forecast })
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ error: "A previsão está indisponível. Tente novamente mais tarde." })
      })
    return () => controller.abort()
  }, [latitude, longitude])

  return <section className="crop-config">
    <h2>Previsão por área</h2>
    {!result && <p role="status">Consultando previsão…</p>}
    {result && "error" in result && <p role="alert">{result.error}</p>}
    {result && "forecast" in result && <>
      <p>Consulta em {new Date(result.forecast.fetched_at).toLocaleString("pt-BR")} · Fonte: <a href="https://open-meteo.com/">Open-Meteo</a></p>
      <ul className="crop-forecast">
        {result.forecast.daily.map(day => <li key={day.date}>
          <strong>{day.date.split("-").reverse().join("/")}</strong>
          <span>{day.temp_min_c} a {day.temp_max_c} °C</span>
          <span>Chuva: {day.precipitation_probability_pct === null ? "sem probabilidade" : day.precipitation_probability_pct + "%"} · {day.precipitation_mm === null ? "sem volume" : day.precipitation_mm + " mm"}</span>
        </li>)}
      </ul>
    </>}
  </section>
}

function AreaWeather({ area }: { area: Area }) {
  type StationLocation = { node: string; latitude: number | null; longitude: number | null }
  const [source, setSource] = useState<{ station: StationLocation | null; error: boolean }>()
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        // A view retorna a primeira Station vinculada, mesmo se ela ainda não tiver GPS.
        const { data, error } = await getSupabase().from("agro_area_weather_station")
          .select("node,latitude,longitude").eq("area_id", area.id).abortSignal(controller.signal).maybeSingle()
        if (!controller.signal.aborted) setSource({ station: data, error: Boolean(error) })
      } catch {
        if (!controller.signal.aborted) setSource({ station: null, error: true })
      }
    }
    void load()
    return () => controller.abort()
  }, [area.id])

  if (!source) return <p role="status">Consultando a localização da área…</p>
  if (source.error) return <p role="alert">Não foi possível consultar a localização da área.</p>
  const station = area.latitude == null || area.longitude == null ? source.station : null
  const { latitude, longitude } = station ?? area
  if (latitude === null || longitude === null) return <p>{station
    ? `A Station ${station.node} ainda não tem localização. Reabra seu cadastro no Android e salve no local da instalação.`
    : "Cadastre as coordenadas desta área para consultar a previsão."}</p>
  return <>
    <p>Localização: {station ? `Station ${station.node}` : "coordenadas da área"}</p>
    <AreaForecast key={`${latitude}:${longitude}`} latitude={latitude} longitude={longitude} />
  </>
}

export function CropScreen({ go, mode = "manage", initialAreaId, onBack }: { go: (screen: Screen) => void; mode?: "manage" | "weather" | "new"; initialAreaId?: string; onBack?: () => void }) {
  const [areas, setAreas] = useState<Area[]>([])
  const [stations, setStations] = useState<Station[]>([])
  const [selected, setSelected] = useState("")
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState("")
  const [error, setError] = useState("")
  const area = areas.find(item => item.id === selected)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const client = getSupabase()
        // O Supabase aplica as permissões da sessão às duas consultas.
        const [areaRows, stationRows] = await Promise.all([
          client.from("agro_areas").select("*").order("name").abortSignal(controller.signal),
          mode === "weather" ? { data: [], error: null } :
            client.from("agro_station_access").select("node,area_id,dry_adc,wet_adc").order("node").abortSignal(controller.signal),
        ])
        if (controller.signal.aborted) return
        if (areaRows.error || stationRows.error) throw new Error()
        setAreas(areaRows.data)
        setStations(stationRows.data)
        setSelected(mode === "new" ? "" : (areaRows.data.find(item => item.id === initialAreaId)?.id ?? areaRows.data[0]?.id ?? ""))
      } catch {
        if (!controller.signal.aborted) setError("Não foi possível carregar as áreas. Confira a conexão e reabra a tela.")
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    void load()
    return () => controller.abort()
  }, [mode, initialAreaId])

  function nextAreaName(crop: string) {
    const base = `Área de ${crop.toLocaleLowerCase("pt-BR")}`
    const names = new Set(areas.map(item => item.name?.toLocaleLowerCase("pt-BR")))
    let name = base
    for (let suffix = 2; names.has(name.toLocaleLowerCase("pt-BR")); suffix++) {
      name = `${base} ${suffix}`
    }
    return name
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = (field: string) => String(data.get(field) ?? "").trim() || null
    const crop = text("crop")
    const name = area ? text("name") : crop && nextAreaName(crop)
    setError("")
    setStatus("")
    if (!name || !crop) {
      setError("Informe o nome da área e selecione uma cultura.")
      return
    }
    const cropChanged = crop !== area?.crop
    const catalogFields = {
      stage: "Meio do ciclo (referência)",
      kc: Number(text("kc")),
      source: text("source"),
      conditions: "Kc indicativo da FAO para umidade do ar e vento moderados. Ajuste ao clima e ao manejo local.",
      soil_unit: null, soil_min: null, soil_max: null, rain_min_mm: null, rain_window_hours: null,
    }
    if (cropChanged && (!catalogFields.kc || !catalogFields.source)) {
      setError("Selecione uma cultura do catálogo.")
      return
    }
    const needsLocation = area?.latitude == null || area?.longitude == null
    setBusy(true)
    try {
      if (needsLocation) setStatus("Obtendo localização do celular…")
      const location = needsLocation ? await captureStationLocation() : undefined
      const record = { name, crop, ...(cropChanged ? catalogFields : {}), ...location }
      const table = getSupabase().from("agro_areas")
      const query = area ? table.update(record).eq("id", area.id) : table.insert(record)
      const { data: saved, error: failure } = await query.select().single()
      if (failure) throw failure
      setAreas(items => [...items.filter(item => item.id !== saved.id), saved].sort((a, b) => (a.name ?? "").localeCompare(b.name ?? "")))
      setSelected(saved.id)
      setStatus(needsLocation && !location ? "Área salva. Localização pendente. Salve novamente para tentar obter pelo GPS." : "Área salva.")
    } catch {
      setError("Não foi possível salvar a área. Verifique os dados e tente novamente.")
    } finally {
      setBusy(false)
    }
  }

  async function assign(node: string, areaId: string) {
    setBusy(true)
    setError("")
    setStatus("")
    try {
      const { data, error: failure } = await getSupabase().from("agro_station_access")
        .update({ area_id: areaId || null }).eq("node", node).select("node,area_id,dry_adc,wet_adc").single()
      if (failure) throw failure
      setStations(items => items.map(item => item.node === node ? data : item))
      setStatus("Vínculo da estação atualizado.")
    } catch {
      setError("Não foi possível vincular a estação.")
    } finally {
      setBusy(false)
    }
  }

  if (mode === "weather") return <AppShell screen="live-weather" go={go}>
    <TopBar title="Clima das áreas" subtitle="Previsão por área" />
    <section className="page crop-management">
      {loading ? <p role="status">Carregando áreas…</p> : error ? <p role="alert">{error}</p> : <>
        {areas.length > 0 ? <label>Área
          <select value={selected} onChange={event => setSelected(event.target.value)}>
            {areas.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label> : <p>Cadastre uma área para consultar a previsão.</p>}
        {area && <AreaWeather key={area.id} area={area} />}
        {area && <AreaAssessment key={area.id} areaId={area.id} />}
        <button type="button" onClick={() => go("areas")}>Gerenciar áreas</button>
      </>}
    </section>
  </AppShell>

  return <AppShell screen="crop" go={go}>
    <TopBar title={mode === "new" ? "Nova área" : "Configurar área"} back onBack={onBack ?? (() => go("areas"))} />
    <section className="page crop-management">
      {error && <p role="alert">{error}</p>}
      {status && <p role="status">{status}</p>}
      {loading ? <p role="status">Carregando áreas…</p> : <>
        <label>Área
          <select value={selected} disabled={busy} onChange={event => {
            setSelected(event.target.value)
            setStatus("")
            setError("")
          }}>
            <option value="">Nova área</option>
            {areas.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <form key={selected} className="crop-config" onSubmit={save}>
          <h2>{area ? "Configurar área" : "Cadastrar área"}</h2>
          <fieldset disabled={busy}>
            {area && <label>Nome da área<input name="name" defaultValue={area.name ?? ""} maxLength={80} required /></label>}
            <CropReference current={area?.crop ?? ""} />
          </fieldset>
          {area && <p>{area.latitude == null || area.longitude == null ? "Localização pendente. O app tenta obtê-la ao salvar." : "Localização cadastrada."}</p>}
          <button type="submit" disabled={busy}>{area ? "Salvar área" : "Criar área"}</button>
        </form>
        {area && <section className="crop-config">
          <h2>Estações</h2>
          {stations.length === 0 && <p>Nenhuma estação autorizada para esta conta.</p>}
          {stations.map(station => <div className="crop-config" key={station.node}><label>{station.node}
            <select value={station.area_id ?? ""} disabled={busy} onChange={event => void assign(station.node, event.target.value)}>
              <option value="">Sem área</option>
              {areas.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          </div>)}
          <button type="button" onClick={() => go("telemetry")}>Ver leituras</button>
        </section>}
        {area && <AreaSoil key={area.id} unit={area.soil_unit} min={area.soil_min} max={area.soil_max}
          stations={stations.filter(station => station.area_id === area.id)} />}
        {area && <AreaAssessment key={area.id} areaId={area.id} />}
      </>}
    </section>
  </AppShell>
}
