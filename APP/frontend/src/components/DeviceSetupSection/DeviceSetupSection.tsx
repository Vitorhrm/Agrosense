import { RadioTower, Router } from "lucide-react"
import "./DeviceSetupSection.css"

type DeviceSetupSectionProps = {
  onAddAccessPoint: () => void
  onAddStation: () => void
}

export function DeviceSetupSection({ onAddAccessPoint, onAddStation }: DeviceSetupSectionProps) {
  return (
    <section className="device-setup" aria-labelledby="device-setup-title">
      <h2 id="device-setup-title">Dispositivos</h2>
      <p>Configure primeiro o AP para conectar suas estações à internet.</p>

      <div className="device-setup__actions">
        <button className="device-action device-action--primary" type="button" onClick={onAddAccessPoint} aria-describedby="device-ap-description">
          <span className="device-action__icon"><Router size={20} /></span>
          <span>
            <strong>Adicionar AP</strong>
            <small id="device-ap-description" aria-hidden="true">Envia leituras à internet</small>
          </span>
        </button>
        <button className="device-action" type="button" onClick={onAddStation} aria-describedby="device-station-description">
          <span className="device-action__icon"><RadioTower size={20} /></span>
          <span>
            <strong>Adicionar Station</strong>
            <small id="device-station-description" aria-hidden="true">Coleta dados do talhão</small>
          </span>
        </button>
      </div>
    </section>
  )
}
