import { useEffect, useState } from "react"
import { getSupabase } from "../../lib/supabase"
import { relativeSoilIndex, type SoilCalibration } from "../../lib/soilIndex"

export type DashboardArea = {
  id: string; name: string; crop: string; latitude: number | null; longitude: number | null
}
type Station = SoilCalibration & Parameters<typeof relativeSoilIndex>[0] & {
  node: string; area_id: string | null; received_at: string | null
  temp_c: number | null; air_rh_pct: number | null; pressure_hpa: number | null
}
type Location = Pick<DashboardArea, "latitude" | "longitude"> & { area_id: string }
export type DashboardData = { areas: DashboardArea[]; stations: Station[]; locations: Location[] }
const empty: DashboardData = { areas: [], stations: [], locations: [] }

export function useDashboard(userId: string | undefined, watch = false) {
  const [state, setState] = useState<{ data: DashboardData; loading: boolean; error: boolean }>({ data: empty, loading: true, error: false })
  useEffect(() => {
    if (!userId) return
    const controller = new AbortController()
    let pending = false
    async function load() {
      if (pending) return
      pending = true
      try {
        const db = getSupabase()
        const [areas, stations, locations] = await Promise.all([
          db.from("agro_areas").select("id,name,crop,latitude,longitude").order("name").abortSignal(controller.signal),
          db.from("agro_dashboard_stations").select("*").order("node").abortSignal(controller.signal),
          db.from("agro_area_weather_station").select("area_id,latitude,longitude").abortSignal(controller.signal),
        ])
        if (areas.error || stations.error || locations.error) throw new Error()
        if (!controller.signal.aborted) setState({
          data: { areas: areas.data, stations: stations.data, locations: locations.data }, loading: false, error: false,
        })
      } catch {
        if (!controller.signal.aborted) setState(previous => ({ ...previous, loading: false, error: true }))
      } finally {
        pending = false
      }
    }
    function refreshVisible() {
      if (!document.hidden) void load()
    }
    void load()
    const timer = watch ? window.setInterval(refreshVisible, 15_000) : undefined
    if (watch) {
      window.addEventListener("focus", refreshVisible)
      document.addEventListener("visibilitychange", refreshVisible)
    }
    return () => {
      controller.abort()
      window.clearInterval(timer)
      window.removeEventListener("focus", refreshVisible)
      document.removeEventListener("visibilitychange", refreshVisible)
    }
  }, [userId, watch])
  return state
}

export function stationStatus(station: Station, now = Date.now()) {
  if (!station.received_at) return "pending"
  const elapsed = now - Date.parse(station.received_at)
  if (!Number.isFinite(elapsed) || elapsed < 0) return "pending"
  if (elapsed > 2 * 60 * 60 * 1000) return "offline"
  if (elapsed > 35 * 60 * 1000) return "stale"
  return "online"
}

export function areaSummary(areaId: string, data: DashboardData, now: number) {
  const stations = data.stations.filter(station => station.area_id === areaId)
  const online = stations.filter(station => stationStatus(station, now) === "online")
  const indices = online.flatMap(station => {
    const index = relativeSoilIndex(station, station)
    return index ? [index.value] : []
  })
  return {
    stations: stations.length, online: online.length,
    offline: stations.filter(station => stationStatus(station, now) === "offline").length,
    moisture: indices.length ? Math.round(indices.reduce((sum, value) => sum + value, 0) / indices.length) : null,
  }
}
