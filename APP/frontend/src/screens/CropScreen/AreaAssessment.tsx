import { Droplet } from "lucide-react"
import { useAreaAssessment } from "../../features/assessment/AssessmentProvider"

export function AreaAssessment({ areaId }: { areaId: string }) {
  const { analysis, error, loading, analyze } = useAreaAssessment(areaId)

  const decision = analysis?.text.match(/^[^.]+\./u)?.[0] ?? analysis?.text ?? ""

  return <section className="recommendation-card">
    <div className="rec-header"><span className="rec-symbol"><Droplet size={20} /></span><span><small>Recomendação atual</small><strong>Irrigação</strong></span></div>
    <p>Cruza as leituras do solo com o histórico de chuva e a previsão da área.</p>
    <button type="button" disabled={loading} onClick={analyze}>{loading ? "Atualizando análise…" : "Analisar com IA"}</button>
    {error && <p role="alert">{error}</p>}
    {analysis && <div role="status">
      <p><strong>{decision}</strong>{analysis.text.slice(decision.length)}</p>
      {analysis.weather.next_rain && <p>Próxima chuva prevista {analysis.weather.next_rain.days_away === 0 ? "hoje" :
        `em cerca de ${analysis.weather.next_rain.days_away} ${analysis.weather.next_rain.days_away === 1 ? "dia" : "dias"}`}
        {" "}({analysis.weather.next_rain.precipitation_probability_pct}% de chance).</p>}
      <p className="assessment-source">Estações consultadas: {analysis.sensors.length}. Previsão de {analysis.weather.source}, consultada em {new Date(analysis.weather.fetched_at).toLocaleString("pt-BR")}.</p>
    </div>}
  </section>
}
