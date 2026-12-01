import "./DeviceSetupSection.css";

export type DeviceType = "access-point" | "station";

type DeviceSetupSectionProps = {
  onAddAccessPoint: () => void;
  onAddStation: () => void;
};

function DeviceGlyph({ type }: { type: DeviceType }) {
  if (type === "access-point") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="13" width="16" height="7" rx="2" />
        <path d="M8 17h.01M12 17h.01M12 13V9M8.5 9.5a5 5 0 0 1 7 0M6 7a8.5 8.5 0 0 1 12 0" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 5v16M8 21h8M9 12h6M10 5h4M5 8a9 9 0 0 1 0 8M19 8a9 9 0 0 0 0 8" />
      <circle cx="12" cy="8" r="1" />
    </svg>
  );
}

export function DeviceSetupSection({
  onAddAccessPoint,
  onAddStation,
}: DeviceSetupSectionProps) {
  return (
    <section className="device-setup" aria-labelledby="device-setup-title">
      <div className="device-setup__heading">
        <div>
          <h2 id="device-setup-title">Dispositivos</h2>
          <p>Configure primeiro o AP para conectar suas estações à internet.</p>
        </div>
        <span className="device-setup__step">AP primeiro</span>
      </div>

      <div className="device-setup__actions">
        <button
          className="device-action device-action--primary"
          type="button"
          onClick={onAddAccessPoint}
          aria-label="Adicionar Access Point"
        >
          <span className="device-action__icon">
            <DeviceGlyph type="access-point" />
          </span>
          <span>
            <strong>Adicionar AP</strong>
            <small>Envia leituras à internet</small>
          </span>
        </button>

        <button
          className="device-action"
          type="button"
          onClick={onAddStation}
          aria-label="Adicionar Station"
        >
          <span className="device-action__icon">
            <DeviceGlyph type="station" />
          </span>
          <span>
            <strong>Adicionar Station</strong>
            <small>Coleta dados do talhão</small>
          </span>
        </button>
      </div>
    </section>
  );
}

export function DeviceSetupPreview({ type }: { type: DeviceType }) {
  const isAccessPoint = type === "access-point";

  return (
    <div className="device-preview">
      <div className="device-preview__selected">
        <span className="device-preview__selected-icon">
          <DeviceGlyph type={type} />
        </span>
        <span>
          <small>TIPO SELECIONADO</small>
          <strong>{isAccessPoint ? "Access Point (AP)" : "Station"}</strong>
        </span>
        <span className="device-preview__check" aria-label="Selecionado">
          ✓
        </span>
      </div>

      <div className="device-preview__search" aria-live="polite">
        <span className="device-preview__label">PRÉVIA DO PROTÓTIPO</span>
        <div className="device-preview__radar" aria-hidden="true">
          <span />
          <span />
          <svg viewBox="0 0 24 24">
            <path d="m9 6 6 6-6 6V6Zm0 6 6-6v12L9 12Z" />
          </svg>
        </div>
        <h2>Início da busca Bluetooth</h2>
        <p>
          O aplicativo Android buscará {isAccessPoint ? "APs" : "estações"} próximos
          para continuar a configuração.
        </p>
        <div className="device-preview__status">
          <span />
          Pronto para iniciar a busca no dispositivo
        </div>
      </div>

      <div className="device-preview__note">
        Esta tela representa somente a navegação. O provisionamento Bluetooth será
        realizado nativamente no Android, sem credenciais neste protótipo.
      </div>
    </div>
  );
}
