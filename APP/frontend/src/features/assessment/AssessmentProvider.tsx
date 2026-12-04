import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import { getSupabase } from "../../lib/supabase"
import { stationStatus, useDashboard } from "../dashboard/dashboard"

type Assessment = { text: string; action?: string; sensors: unknown[]; weather: {
  source: string; fetched_at: string; next_rain?: { days_away: number; precipitation_probability_pct: number } | null
} }
type Result = { analysis?: Assessment; error?: string; loading?: boolean }
type AssessmentState = { results: Record<string, Result>; refresh: (id: string) => void }

const AssessmentContext = createContext<AssessmentState>({ results: {}, refresh: () => {} })

async function requestAssessment(areaId: string, signal: AbortSignal) {
  const { data: { session } } = await getSupabase().auth.getSession()
  if (!session) throw new Error("Entre no aplicativo para analisar a área.")
  const base = import.meta.env.VITE_AGROSENSE_API_URL || window.location.origin
  const response = await fetch(new URL("/api/area-assessment", base), {
    method: "POST", signal,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ area_id: areaId }),
  })
  if (response.status === 429) return null
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || "Não foi possível analisar a área.")
  if (typeof result.text !== "string" || !Array.isArray(result.sensors) || !result.weather?.fetched_at) {
    throw new Error("A API retornou uma análise incompleta.")
  }
  return result as Assessment
}

const recommendations = new Map([
  ["wait_rain", "Aguarde para irrigar"],
  ["monitor", "Não irrigue agora"],
  ["evaluate_irrigation", "Irrigue"],
  ["check_soil", "Confira a terra antes de irrigar"],
])

export function recommendationLabel(action?: string) {
  return action ? recommendations.get(action) : undefined
}

export function useAreaAssessment(areaId: string) {
  const { results, refresh } = useContext(AssessmentContext)
  return { ...results[areaId], analyze: () => refresh(areaId) }
}

export function AssessmentProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const { data, loading, error } = useDashboard(userId, true)
  const [results, setResults] = useState<Record<string, Result>>({})
  const [revision, wake] = useState(0)
  const [opening, setOpening] = useState(0)
  const completed = useRef(new Map<string, string>())
  const manual = useRef(new Set<string>())
  const running = useRef<AbortController | null>(null)
  const retryAfter = useRef(0)

  useEffect(() => {
    function onVisibility() {
      if (!document.hidden) setOpening(value => value + 1)
    }
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      document.removeEventListener("visibilitychange", onVisibility)
      running.current?.abort()
      running.current = null
    }
  }, [])

  useEffect(() => {
    if (loading || error || running.current || Date.now() < retryAfter.current) return
    const now = Date.now()
    const candidates = data.areas.flatMap(area => {
      const readings = data.stations.filter(station => station.area_id === area.id && stationStatus(station, now) === "online")
      if (!readings.length && !manual.current.has(area.id)) return []
      const version = JSON.stringify([opening, readings.map(station => [station.node, station.received_at])])
      return [{ id: area.id, version }]
    })
    const next = candidates.find(({ id }) => manual.current.has(id)) ??
      candidates.find(({ id, version }) => completed.current.get(id) !== version)
    if (!next) return

    const { id, version } = next
    const controller = new AbortController()
    running.current = controller
    const requestedManually = manual.current.delete(id)
    setResults(previous => ({ ...previous, [id]: { analysis: previous[id]?.analysis, loading: true } }))

    void (async () => {
      try {
        const analysis = await requestAssessment(id, controller.signal)
        if (controller.signal.aborted) return
        if (!analysis) {
          // The server limits analyses per account. Keep the request pending during its cooldown.
          retryAfter.current = Date.now() + 60_000
          if (requestedManually) manual.current.add(id)
          setResults(previous => ({ ...previous, [id]: { analysis: previous[id]?.analysis, loading: true } }))
          return
        }
        completed.current.set(id, version)
        setResults(previous => ({ ...previous, [id]: { analysis } }))
      } catch (failure) {
        if (controller.signal.aborted) return
        completed.current.set(id, version)
        const error = failure instanceof Error ? failure.message : "Não foi possível analisar a área."
        setResults(previous => ({ ...previous, [id]: { analysis: previous[id]?.analysis, error } }))
      } finally {
        if (!controller.signal.aborted) {
          running.current = null
          wake(value => value + 1)
        }
      }
    })()
  }, [data, loading, error, opening, revision])

  function refresh(id: string) {
    manual.current.add(id)
    setResults(previous => ({ ...previous, [id]: { analysis: previous[id]?.analysis, loading: true } }))
    wake(value => value + 1)
  }

  return <AssessmentContext.Provider value={{ results, refresh }}>{children}</AssessmentContext.Provider>
}
