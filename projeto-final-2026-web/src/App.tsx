import { useState, type FormEvent, type ReactNode } from "react";
import {
  DeviceSetupPreview,
  DeviceSetupSection,
  type DeviceType,
} from "./components/DeviceSetupSection";

type Screen =
  | "home"
  | "areas"
  | "weather"
  | "alerts"
  | "devices"
  | "profile"
  | "area"
  | "station"
  | "history"
  | "new-area"
  | "new-station"
  | "device-setup"
  | "culture"
  | "login"
  | "register";

type IconName =
  | "home"
  | "leaf"
  | "cloud"
  | "bell"
  | "user"
  | "plus"
  | "arrow"
  | "droplet"
  | "thermometer"
  | "gauge"
  | "station"
  | "warning"
  | "check"
  | "clock"
  | "location"
  | "search"
  | "chevron"
  | "settings"
  | "lock"
  | "logout"
  | "calendar"
  | "signal"
  | "wind"
  | "history";

const paths: Record<IconName, ReactNode> = {
  home: <><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10M9 20v-6h6v6" /></>,
  leaf: <><path d="M20 4C10 4 5 9 5 16c4 1 10 0 15-12Z" /><path d="M4 21c2-6 7-10 13-13" /></>,
  cloud: <><path d="M7 18h11a4 4 0 0 0 .4-8 6 6 0 0 0-11.5-1.5A4.8 4.8 0 0 0 7 18Z" /><path d="m9 21 1-1m4 1 1-1" /></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  arrow: <><path d="m15 18-6-6 6-6" /></>,
  droplet: <><path d="M12 3S6 10 6 15a6 6 0 0 0 12 0c0-5-6-12-6-12Z" /><path d="M9 16a3 3 0 0 0 3 2" /></>,
  thermometer: <><path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0Z" /><path d="M12 9v7" /></>,
  gauge: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  station: <><path d="M12 5v16M8 21h8M9 12h6M10 5h4" /><path d="M5 8a9 9 0 0 1 0 8M19 8a9 9 0 0 0 0 8" /></>,
  warning: <><path d="M12 3 2 21h20L12 3Z" /><path d="M12 9v5M12 18h.01" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  location: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2" /></>,
  search: <><circle cx="10" cy="10" r="6" /><path d="m15 15 5 5" /></>,
  chevron: <path d="m9 18 6-6-6-6" />,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.5-2.5 1A8 8 0 0 0 15 6l-.4-3h-4L10 6a8 8 0 0 0-1.5 1L6 6 4 9.5 6 11a7 7 0 0 0 0 2l-2 1.5L6 18l2.5-1a8 8 0 0 0 1.5 1l.5 3h4l.5-3a8 8 0 0 0 1.5-1l2.5 1 2-3.5-2-1.5a7 7 0 0 0 .1-1Z" /></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
  logout: <><path d="M10 5H5v14h5M14 8l4 4-4 4M8 12h10" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4m8-4v4M3 10h18" /></>,
  signal: <><path d="M5 16a10 10 0 0 1 14 0M8 19a6 6 0 0 1 8 0M12 22h.01M2 13a14 14 0 0 1 20 0" /></>,
  wind: <><path d="M4 8h10a2 2 0 1 0-2-2M4 12h15a2 2 0 1 1-2 2M4 16h7" /></>,
  history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>,
};

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function Button({ children, onClick, variant = "primary", icon }: { children: ReactNode; onClick?: () => void; variant?: "primary" | "secondary" | "text" | "danger"; icon?: IconName }) {
  return <button type="button" className={`button button-${variant}`} onClick={onClick}>{icon && <Icon name={icon} size={18} />}<span>{children}</span></button>;
}

function TopBar({ title, back, action }: { title: string; back?: () => void; action?: ReactNode }) {
  return <div className="topbar">{back ? <div className="icon-button" role="button" tabIndex={0} onClick={back}><Icon name="arrow" /></div> : <div className="brand-mark small"><Icon name="leaf" size={19} /></div>}<div className="topbar-title">{title}</div><div className="topbar-action">{action}</div></div>;
}

function Badge({ tone, children }: { tone: "green" | "amber" | "red" | "blue" | "neutral"; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

function BottomNav({ screen, go }: { screen: Screen; go: (s: Screen) => void }) {
  const items: { id: Screen; label: string; icon: IconName; badge?: string }[] = [
    { id: "home", label: "Início", icon: "home" },
    { id: "areas", label: "Áreas", icon: "leaf" },
    { id: "weather", label: "Clima", icon: "cloud" },
    { id: "alerts", label: "Alertas", icon: "bell", badge: "2" },
    { id: "devices", label: "Dispositivos", icon: "station" },
    { id: "profile", label: "Perfil", icon: "user" },
  ];
  return <nav className="bottom-nav" aria-label="Navegação principal">{items.map((item) => <button type="button" key={item.id} onClick={() => go(item.id)} className={`nav-item ${screen === item.id ? "active" : ""}`} aria-current={screen === item.id ? "page" : undefined}><span className="nav-icon"><Icon name={item.icon} size={21} />{item.badge && <span className="nav-badge">{item.badge}</span>}</span><span>{item.label}</span></button>)}</nav>;
}

function Sidebar({ screen, go }: { screen: Screen; go: (s: Screen) => void }) {
  const items: { id: Screen; label: string; icon: IconName; badge?: string }[] = [
    { id: "home", label: "Início", icon: "home" },
    { id: "areas", label: "Áreas", icon: "leaf" },
    { id: "weather", label: "Clima", icon: "cloud" },
    { id: "alerts", label: "Alertas", icon: "bell", badge: "2" },
    { id: "devices", label: "Dispositivos", icon: "station" },
    { id: "profile", label: "Perfil", icon: "user" },
  ];
  return <aside className="sidebar"><div className="sidebar-brand"><div className="brand-mark small"><Icon name="leaf" size={19} /></div><span>AgroSense</span></div><div className="demo-label">Ambiente de demonstração</div><nav aria-label="Navegação principal">{items.map((item) => <button type="button" key={item.id} className={`sidebar-item ${screen === item.id ? "active" : ""}`} onClick={() => go(item.id)} aria-current={screen === item.id ? "page" : undefined}><Icon name={item.icon} /><span>{item.label}</span>{item.badge && <span className="sidebar-badge">{item.badge}</span>}</button>)}</nav><div className="sidebar-user"><div className="avatar">VS</div><span><strong>Vitor Santos</strong><small>Dados fictícios</small></span></div></aside>;
}

function Metric({ icon, label, value, tone = "green" }: { icon: IconName; label: string; value: string; tone?: string }) {
  return <div className="metric"><span className={`metric-icon tone-${tone}`}><Icon name={icon} size={18} /></span><span><small>{label}</small><strong>{value}</strong></span></div>;
}

const areas = [
  { name: "Talhão Norte", crop: "Milho", stations: 3, online: 2, offline: 1, moisture: "34%", temp: "27°", rain: "82%", next: "Hoje, 21:00", recommendation: "AGUARDAR CHUVA", tone: "amber" as const },
  { name: "Fazenda Sul", crop: "Café", stations: 4, online: 4, offline: 0, moisture: "23%", temp: "31°", rain: "12%", next: "Daqui a 3 dias", recommendation: "IRRIGAR", tone: "red" as const },
  { name: "Horta Leste", crop: "Alface", stations: 2, online: 2, offline: 0, moisture: "49%", temp: "25°", rain: "63%", next: "Amanhã, 06:00", recommendation: "NÃO IRRIGAR", tone: "green" as const },
];

function AreaCard({ area, open }: { area: typeof areas[number]; open: () => void }) {
  return <div className="card area-card" role="button" tabIndex={0} onClick={open}>
    <div className="card-head"><div><div className="eyebrow">{area.crop}</div><div className="card-title">{area.name}</div></div><Icon name="chevron" /></div>
    <div className="station-summary"><Icon name="station" size={18} /><span><strong>{area.stations}</strong> estações</span><span className="dot green" /><span>{area.online} online</span>{area.offline > 0 && <><span className="dot red" /><span className="danger-text">{area.offline} offline</span></>}</div>
    <div className="area-metrics"><Metric icon="droplet" label="Umidade média" value={area.moisture} /><Metric icon="cloud" label="Clima da área" value={`${area.temp} · ${area.rain}`} tone="blue" /></div>
    <div className="rain-row"><span><Icon name="clock" size={16} /> Próxima chuva</span><strong>{area.next}</strong></div>
    <div className={`recommendation-strip rec-${area.tone}`}><span>Recomendação</span><strong>{area.recommendation}</strong></div>
    {area.offline > 0 && <div className="inline-alert"><Icon name="warning" size={17} /><span>Estação Sul está offline há 2h 14min</span></div>}
  </div>;
}

function Home({ go, addDevice }: { go: (s: Screen) => void; addDevice: (type: DeviceType) => void }) {
  return <><div className="home-hero"><div className="home-header"><div><div className="eyebrow hero-eyebrow">PAINEL GERAL</div><div className="greeting">Olá, Vitor</div><div className="hero-copy">Acompanhe suas áreas e tome decisões de irrigação com mais segurança.</div></div><div className="avatar">VS</div></div><button type="button" className="attention-card" onClick={() => go("alerts")}><span className="attention-icon"><Icon name="bell" /></span><span><strong>2 alertas precisam da sua atenção</strong><small>1 crítico · 1 de irrigação</small></span><Icon name="chevron" /></button></div>
    <main className="content home-content"><div className="data-notice"><Icon name="check" size={17} /><span><strong>Dados fictícios para demonstração.</strong> Nenhuma informação representa uma operação agrícola real.</span></div><div className="dashboard-summary"><div><span className="metric-icon tone-green"><Icon name="leaf" /></span><span><small>Áreas monitoradas</small><strong>3</strong></span></div><div><span className="metric-icon tone-green"><Icon name="station" /></span><span><small>Estações online</small><strong>8 de 9</strong></span></div><div><span className="metric-icon tone-amber"><Icon name="droplet" /></span><span><small>Requer irrigação</small><strong>1 área</strong></span></div></div><DeviceSetupSection onAddAccessPoint={() => addDevice("access-point")} onAddStation={() => addDevice("station")} /><div className="section-heading"><span>Minhas áreas</span><span className="section-count">3 áreas</span></div><div className="area-grid">{areas.map((area) => <AreaCard key={area.name} area={area} open={() => go("area")} />)}</div><div className="home-action"><Button onClick={() => go("new-area")} icon="plus">Nova área</Button></div><div className="spacer" /></main></>;
}

function Areas({ go }: { go: (s: Screen) => void }) {
  return <><TopBar title="Áreas de cultivo" action={<div className="icon-button" onClick={() => go("new-area")}><Icon name="plus" /></div>} /><main className="content"><div className="search-box"><Icon name="search" size={19} /><span>Buscar área ou cultura</span></div><div className="chips"><Badge tone="green">Todas · 3</Badge><Badge tone="neutral">Precisa irrigar · 1</Badge><Badge tone="neutral">Com alerta · 1</Badge></div>{areas.map((a) => <AreaCard key={a.name} area={a} open={() => go("area")} />)}<div className="spacer" /></main></>;
}

const hourly = [
  ["18h", "21%", "0 mm"], ["19h", "35%", "0 mm"], ["20h", "61%", "1,2 mm"], ["21h", "82%", "5,8 mm"], ["22h", "89%", "6,4 mm"],
];

function HourlyWeather() {
  return <div className="hourly-list">{hourly.map(([time, chance, mm], i) => <div className={`hour-card ${i === 3 ? "selected" : ""}`} key={time}><strong>{time}</strong><Icon name={i < 2 ? "cloud" : "droplet"} size={19} /><span>{chance}</span><small>{mm}</small></div>)}</div>;
}

function RecommendationCard() {
  return <div className="recommendation-card amber-card"><div className="rec-header"><span className="rec-symbol"><Icon name="clock" /></span><span><small>Recomendação atual</small><strong>AGUARDAR CHUVA</strong></span></div><p>A umidade do solo está abaixo do recomendado para o milho, porém há alta probabilidade de chuva significativa nas próximas horas.</p><div className="rec-facts"><span><small>Umidade</small><strong>31%</strong></span><span><small>Limite</small><strong>35%</strong></span><span><small>Chuva em</small><strong>3h 40min</strong></span><span><small>Precipitação</small><strong>11,4 mm</strong></span></div><div className="explain"><Icon name="check" size={17} /> Evite irrigar agora e reavalie após a chuva.</div></div>;
}

function AreaDetails({ go }: { go: (s: Screen) => void }) {
  return <><TopBar title="Talhão Norte" back={() => go("home")} action={<div className="icon-button"><Icon name="settings" /></div>} /><main className="content">
    <div className="area-title-block" role="button" tabIndex={0} onClick={() => go("culture")}><span className="crop-icon"><Icon name="leaf" /></span><span><div className="eyebrow">MILHO · SAFRA 2025</div><div className="screen-title">Talhão Norte</div><small>3 estações · 2 online · <span className="danger-text">1 offline</span></small></span><Icon name="chevron" size={18} /></div>
    <RecommendationCard />
    <div className="section-heading">Condição da área <small>Atualizado há 4 min</small></div><div className="sensor-grid"><Metric icon="droplet" label="Umidade do solo" value="34%" /><Metric icon="thermometer" label="Temperatura média" value="27 °C" tone="amber" /><Metric icon="wind" label="Umidade do ar" value="66%" tone="blue" /><Metric icon="gauge" label="Pressão" value="1012 hPa" tone="blue" /></div>
    <div className="section-heading">Clima desta área <small className="link-text" onClick={() => go("weather")}>Ver detalhes</small></div><div className="card weather-detail"><div className="weather-main"><span><Icon name="cloud" size={34} /></span><div><strong>27 °C</strong><small>Parcialmente nublado</small></div><div className="rain-prob"><small>Chuva</small><strong>82%</strong></div></div><div className="weather-facts"><span><small>Próxima chuva</small><strong>Hoje, 21h</strong></span><span><small>Precipitação</small><strong>11,4 mm</strong></span><span><small>Tempo restante</small><strong>3h 40min</strong></span></div><HourlyWeather /><div className="location-note"><Icon name="location" size={15} /> Previsão baseada na localização das estações desta área.</div></div>
    <div className="section-heading">Estações <small className="link-text" onClick={() => go("new-station")}>+ Adicionar</small></div><StationItem name="Estação Norte" status="ONLINE" detail="Última leitura há 4 min" moisture="42%" /><StationItem name="Estação Centro" status="ONLINE" detail="Última leitura há 7 min" moisture="31%" /><StationItem name="Estação Sul" status="OFFLINE" detail="Sem comunicação há 2h 14min" moisture="Última: 27%" open={() => go("station")} />
    <Button variant="secondary" icon="history" onClick={() => go("history")}>Histórico de recomendações</Button><div className="spacer" /></main></>;
}

function StationItem({ name, status, detail, moisture, open }: { name: string; status: "ONLINE" | "OFFLINE"; detail: string; moisture: string; open?: () => void }) {
  return <div className={`station-item ${status === "OFFLINE" ? "station-offline" : ""}`} onClick={open} role="button" tabIndex={0}><span className="station-icon"><Icon name="station" /></span><span className="station-info"><strong>{name}</strong><small>{detail}</small></span><span className="station-end"><Badge tone={status === "ONLINE" ? "green" : "red"}>{status}</Badge><small><Icon name="droplet" size={13} /> {moisture}</small></span></div>;
}

function StationDetails({ go }: { go: (s: Screen) => void }) {
  return <><TopBar title="Detalhes da estação" back={() => go("area")} action={<div className="icon-button"><Icon name="settings" /></div>} /><main className="content"><div className="offline-hero"><span className="offline-icon"><Icon name="warning" size={25} /></span><div><div className="screen-title">Estação Sul</div><small>Talhão Norte · Milho</small></div><Badge tone="red">OFFLINE</Badge><div className="offline-time"><small>Sem comunicação há</small><strong>2h 14min</strong><span>Última leitura às 14:20</span></div></div><div className="stale-note"><Icon name="clock" size={18} /><span>Os valores abaixo correspondem à <strong>última leitura recebida.</strong></span></div><div className="sensor-grid"><Metric icon="droplet" label="Umidade do solo" value="27%" /><Metric icon="thermometer" label="Temperatura" value="29,4 °C" tone="amber" /><Metric icon="wind" label="Umidade do ar" value="58%" tone="blue" /><Metric icon="gauge" label="Pressão" value="1010 hPa" tone="blue" /></div><div className="card signal-card"><div><Icon name="signal" /><span><small>RSSI</small><strong>-112 dBm</strong></span></div><div><Icon name="wind" /><span><small>SNR</small><strong>7,2 dB</strong></span></div></div><div className="section-heading">Histórico de umidade</div><div className="chips"><Badge tone="green">24 horas</Badge><Badge tone="neutral">7 dias</Badge><Badge tone="neutral">30 dias</Badge></div><Chart /><div className="card location-card"><span className="metric-icon tone-green"><Icon name="location" /></span><span><strong>Localização</strong><small>-21.1767, -47.8208</small></span><Icon name="chevron" /></div><Button variant="secondary">Ver histórico de indisponibilidade</Button><div className="spacer" /></main></>;
}

function Chart() {
  return <div className="card chart"><div className="chart-summary"><span><small>Mínima</small><strong>27%</strong></span><span><small>Média</small><strong>34%</strong></span><span><small>Máxima</small><strong>43%</strong></span></div><svg viewBox="0 0 340 130" preserveAspectRatio="none" aria-label="Gráfico de umidade nas últimas 24 horas"><defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--green-500)" stopOpacity=".22" /><stop offset="1" stopColor="var(--green-500)" stopOpacity="0" /></linearGradient></defs><path className="chart-grid" d="M0 25H340M0 65H340M0 105H340" /><path className="chart-fill" d="M0 30 C40 45,55 38,85 60 S145 88,180 70 S230 52,260 78 S310 90,340 104 L340 130 L0 130Z" /><path className="chart-line" d="M0 30 C40 45,55 38,85 60 S145 88,180 70 S230 52,260 78 S310 90,340 104" /></svg><div className="chart-axis"><span>18h</span><span>00h</span><span>06h</span><span>12h</span><span>14h</span></div></div>;
}

function Weather({ go }: { go: (s: Screen) => void }) {
  return <><TopBar title="Clima por área" /><main className="content"><div className="info-banner"><Icon name="location" /><span>Cada previsão usa a localização das estações da respectiva área.</span></div>{areas.map((a, i) => <div className="card climate-card" key={a.name} onClick={() => i === 0 && go("area")} role="button" tabIndex={0}><div className="climate-head"><div><div className="eyebrow">{a.crop}</div><div className="card-title">{a.name}</div></div><div className="climate-temp"><Icon name="cloud" /><strong>{a.temp}C</strong></div></div><div className="climate-rain"><div className="rain-ring" style={{ "--rain": a.rain } as React.CSSProperties}><span>{a.rain}</span><small>chuva</small></div><div><small>Próxima chuva</small><strong>{a.next}</strong><span>{i === 0 ? "11,4 mm previstos" : i === 1 ? "0 mm nas próximas 24h" : "6,8 mm previstos"}</span></div></div><div className="hour-preview">{["Agora", "+3h", "+6h", "+9h"].map((t, x) => <span key={t}><small>{t}</small><Icon name={x > 1 ? "droplet" : "cloud"} size={18} /><strong>{Math.max(8, Number(a.rain.replace("%", "")) - 20 + x * 7)}%</strong></span>)}</div><div className="card-link">Ver detalhes climáticos <Icon name="chevron" size={17} /></div></div>)}<div className="spacer" /></main></>;
}

function Alerts({ go }: { go: (s: Screen) => void }) {
  return <><TopBar title="Central de alertas" action={<span className="text-action">Marcar lidos</span>} /><main className="content"><div className="chips"><Badge tone="green">Ativos · 2</Badge><Badge tone="neutral">Resolvidos</Badge><Badge tone="neutral">Todos</Badge></div><div className="priority-label danger-text">CRÍTICOS · 1</div><AlertCard tone="red" icon="warning" title="Estação Sul offline" text="Não envia dados há 2 horas e 14 minutos." meta="Talhão Norte · Estação Sul" time="Agora" onClick={() => go("station")} /><div className="priority-label amber-text">IRRIGAÇÃO · 1</div><AlertCard tone="amber" icon="droplet" title="Irrigação recomendada" text="A umidade da Fazenda Sul está abaixo do limite e não há chuva prevista." meta="Fazenda Sul · Café" time="Há 18 min" onClick={() => go("area")} /><div className="priority-label blue-text">CLIMA</div><AlertCard tone="blue" icon="cloud" title="Chuva prevista" text="11,4 mm previstos para as próximas horas." meta="Talhão Norte" time="Há 1h" /><div className="section-heading">Resolvidos recentemente</div><AlertCard tone="green" icon="check" title="Estação Norte voltou a ficar online" text="A comunicação foi restabelecida normalmente." meta="Horta Leste · Estação Norte" time="Ontem, 17:42" /><div className="spacer" /></main></>;
}

function Devices({ addDevice }: { addDevice: (type: DeviceType) => void }) {
  return <><TopBar title="Dispositivos" /><main className="content"><div className="page-intro"><div><div className="eyebrow">CONECTIVIDADE</div><h1>Dispositivos da propriedade</h1><p>O Access Point conecta as Stations à internet e deve ser configurado primeiro.</p></div><Badge tone="green">8 online</Badge></div><DeviceSetupSection onAddAccessPoint={() => addDevice("access-point")} onAddStation={() => addDevice("station")} /><div className="info-banner"><Icon name="signal" /><span><strong>Configuração pelo Android.</strong> A busca, o pareamento Bluetooth e o provisionamento são realizados no aplicativo AgroSense para Android.</span></div><div className="section-heading"><span>Dispositivos cadastrados</span><span className="section-count">Dados fictícios</span></div><div className="device-list-grid"><StationItem name="AP Sede" status="ONLINE" detail="Gateway principal · Atualizado agora" moisture="4 Stations" /><StationItem name="Station Norte" status="ONLINE" detail="Talhão Norte · Há 4 min" moisture="42%" /><StationItem name="Station Centro" status="ONLINE" detail="Talhão Norte · Há 7 min" moisture="31%" /><StationItem name="Station Sul" status="OFFLINE" detail="Talhão Norte · Sem comunicação há 2h 14min" moisture="Última: 27%" /></div></main></>;
}

function AlertCard({ tone, icon, title, text, meta, time, onClick }: { tone: string; icon: IconName; title: string; text: string; meta: string; time: string; onClick?: () => void }) {
  return <div className={`alert-card alert-${tone}`} onClick={onClick} role="button" tabIndex={0}><span className="alert-icon"><Icon name={icon} /></span><div><div className="alert-head"><strong>{title}</strong><small>{time}</small></div><p>{text}</p><span className="alert-meta"><Icon name="location" size={14} /> {meta}</span></div><Icon name="chevron" size={18} /></div>;
}

function Profile({ go }: { go: (s: Screen) => void }) {
  const menu: { icon: IconName; label: string; value?: string; screen?: Screen }[] = [
    { icon: "settings", label: "Configurações" }, { icon: "lock", label: "Alterar senha" }, { icon: "bell", label: "Preferências de notificação" }, { icon: "history", label: "Histórico de recomendações", screen: "history" },
  ];
  return <><TopBar title="Perfil" /><main className="content"><div className="profile-block"><div className="profile-avatar">VS</div><div className="screen-title">Vitor Santos</div><span>vitor.santos@email.com · perfil fictício</span></div><div className="profile-stats"><span><strong>3</strong><small>Áreas</small></span><span><strong>9</strong><small>Estações</small></span><span><strong className="success-text">8</strong><small>Online</small></span><span><strong className="danger-text">1</strong><small>Offline</small></span></div><div className="card profile-menu">{menu.map((m) => <div className="menu-row" key={m.label} onClick={() => m.screen && go(m.screen)}><span className="metric-icon tone-green"><Icon name={m.icon} size={18} /></span><strong>{m.label}</strong><Icon name="chevron" size={18} /></div>)}</div><div className="card optional-card"><div className="eyebrow">FUNCIONALIDADE OPCIONAL</div><strong>Resumo diário</strong><p>Receba toda manhã um resumo das áreas, chuvas e recomendações.</p><div className="toggle on"><span /></div></div><Button variant="danger" icon="logout" onClick={() => go("login")}>Sair da demonstração</Button><div className="app-version">AgroSense · Protótipo TCC · Versão 1.0.0</div><div className="spacer" /></main></>;
}

function FormField({ label, placeholder, icon, hint }: { label: string; placeholder: string; icon?: IconName; hint?: string }) {
  return <label className="field"><span>{label}</span><div className="field-box" role="textbox" tabIndex={0}>{icon && <Icon name={icon} size={18} />}<span className="field-placeholder">{placeholder}</span></div>{hint && <small>{hint}</small>}</label>;
}

function Auth({ register, go }: { register?: boolean; go: (s: Screen) => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (register && name.trim().length < 3) return setError("Informe seu nome completo.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Informe um e-mail válido.");
    if (password.length < 6) return setError("A senha deve ter pelo menos 6 caracteres.");
    if (register && password !== confirm) return setError("As senhas não coincidem.");
    setError(register ? "Cadastro indisponível na demonstração. Use “Entrar na demonstração”." : "Login inválido. Esta prévia não utiliza contas reais.");
  };
  return <main className="auth"><section className="auth-aside"><div className="auth-brand"><div className="brand-mark"><Icon name="leaf" size={29} /></div><div className="logo-text">AgroSense</div><p>Monitoramento agrícola inteligente para decisões de irrigação mais seguras.</p></div><div className="auth-feature"><Icon name="droplet" /><span><strong>Decisões explicadas</strong><small>Umidade, clima e chuva combinados em cada recomendação.</small></span></div></section><section className="auth-panel"><form className="auth-card" onSubmit={submit} noValidate><div className="auth-title">{register ? "Crie sua conta" : "Boas-vindas"}</div><p>{register ? "Preencha os dados para visualizar a validação." : "Entre para acompanhar suas áreas."}</p><div className="demo-pill">Protótipo acadêmico · dados fictícios</div>{register && <label className="field"><span>Nome</span><div className="field-box"><Icon name="user" size={18} /><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome completo" autoComplete="name" /></div></label>}<label className="field"><span>E-mail</span><div className="field-box"><Icon name="user" size={18} /><input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" type="email" autoComplete="email" /></div></label><label className="field"><span>Senha</span><div className="field-box"><Icon name="lock" size={18} /><input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo de 6 caracteres" type="password" autoComplete={register ? "new-password" : "current-password"} /></div></label>{register && <label className="field"><span>Confirmar senha</span><div className="field-box"><Icon name="lock" size={18} /><input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Digite a senha novamente" type="password" autoComplete="new-password" /></div></label>}{error && <div className="form-error" role="alert"><Icon name="warning" size={18} /><span>{error}</span></div>}<button type="submit" className="button button-primary">{register ? "Criar conta" : "Entrar"}</button><div className="auth-divider"><span>ou</span></div><button type="button" className="button button-secondary demo-button" onClick={() => go("home")}>Entrar na demonstração</button><div className="auth-switch">{register ? "Já possui conta?" : "Ainda não possui conta?"} <button type="button" onClick={() => go(register ? "login" : "register")}>{register ? "Entrar" : "Criar conta"}</button></div></form><div className="auth-footer"><Icon name="lock" size={16} /> Sem contas reais, chaves ou backend externo</div></section></main>;
}

function FormScreen({ kind, go }: { kind: "area" | "station"; go: (s: Screen) => void }) {
  const isArea = kind === "area";
  return <><TopBar title={isArea ? "Nova área" : "Nova estação"} back={() => go(isArea ? "areas" : "area")} /><main className="content form-content"><div className="step"><span>1</span><div><strong>{isArea ? "Dados da área" : "Identificação e localização"}</strong><small>Preencha as informações abaixo</small></div></div><FormField label={isArea ? "Nome da área" : "Nome da estação"} placeholder={isArea ? "Ex.: Talhão Oeste" : "Ex.: Estação Noroeste"} icon={isArea ? "leaf" : "station"} />{isArea ? <><FormField label="Cultura" placeholder="Selecione uma cultura" icon="leaf" /><FormField label="Data de início" placeholder="dd/mm/aaaa" icon="calendar" /><FormField label="Descrição (opcional)" placeholder="Adicione observações sobre a área" /></> : <><FormField label="Identificador" placeholder="Ex.: EST-0042" hint="Código único configurado no dispositivo." /><FormField label="Área vinculada" placeholder="Selecione uma área" icon="leaf" /><div className="two-fields"><FormField label="Latitude" placeholder="-21.1767" /><FormField label="Longitude" placeholder="-47.8208" /></div><Button variant="secondary" icon="location">Usar localização atual</Button></>}<div className="info-banner"><Icon name="location" /><span>{isArea ? "A localização climática da área será calculada automaticamente a partir das estações cadastradas." : "A localização será usada para definir a referência climática da área."}</span></div><Button onClick={() => go(isArea ? "areas" : "area")}>{isArea ? "Criar área" : "Cadastrar estação"}</Button></main></>;
}

function History({ go }: { go: (s: Screen) => void }) {
  return <><TopBar title="Histórico de recomendações" back={() => go("profile")} /><main className="content"><div className="chips"><Badge tone="green">Todas as áreas</Badge><Badge tone="neutral">30 dias</Badge><Badge tone="neutral">Tipo</Badge></div><div className="timeline-date">HOJE</div><HistoryItem time="18:30" area="Talhão Norte · Milho" status="AGUARDAR CHUVA" tone="amber" text="Há previsão de chuva suficiente nas próximas horas." facts="31% umidade · 11,4 mm previstos" /><HistoryItem time="15:10" area="Fazenda Sul · Café" status="IRRIGAR" tone="red" text="Solo abaixo do limite e sem chuva significativa prevista." facts="23% umidade · 0 mm previstos" /><div className="timeline-date">ONTEM</div><HistoryItem time="09:25" area="Horta Leste · Alface" status="NÃO IRRIGAR" tone="green" text="A umidade está dentro da faixa adequada para a cultura." facts="49% umidade · faixa adequada" /></main></>;
}

function HistoryItem({ time, area, status, tone, text, facts }: { time: string; area: string; status: string; tone: string; text: string; facts: string }) {
  return <div className="history-item"><div className="timeline"><span>{time}</span><i className={`dot ${tone}`} /></div><div className="card"><small>{area}</small><Badge tone={tone as "green" | "amber" | "red"}>{status}</Badge><p>{text}</p><div className="history-facts">{facts}</div></div></div>;
}

function CultureDetails({ go }: { go: (s: Screen) => void }) {
  return <><TopBar title="Parâmetros da cultura" back={() => go("area")} /><main className="content"><div className="culture-hero"><span className="crop-icon"><Icon name="leaf" size={25} /></span><div><div className="eyebrow">CULTURA ATIVA</div><div className="screen-title">Milho</div><small>Parâmetros agronômicos usados nas recomendações</small></div></div><div className="section-heading">Faixa de umidade do solo</div><div className="card moisture-range"><div className="range-values"><span><small>Mínima</small><strong>35%</strong></span><span><small>Ideal</small><strong>40–55%</strong></span><span><small>Máxima</small><strong>65%</strong></span></div><div className="range-bar"><i /><i /></div><p>Quando a média fica abaixo de 35%, o sistema avalia chuva e precipitação antes de recomendar irrigação.</p></div><div className="section-heading">Critérios para decisão</div><div className="card parameter-list"><div><span>Precipitação mínima considerada</span><strong>5 mm</strong></div><div><span>Tempo máximo para aguardar chuva</span><strong>6 horas</strong></div><div><span>Coeficiente da cultura (Kc)</span><strong>1,20</strong></div><div><span>Fase atual</span><strong>Floração</strong></div></div><div className="info-banner"><Icon name="check" /><span>Esses parâmetros ajudam a explicar cada recomendação e podem ser ajustados futuramente por um responsável técnico.</span></div><Button variant="secondary" icon="settings">Editar parâmetros futuramente</Button></main></>;
}

function DeviceSetup({ type, go }: { type: DeviceType; go: (s: Screen) => void }) {
  return <><TopBar title="Configurar dispositivo" back={() => go("devices")} /><main className="content"><div className="page-intro"><div><div className="eyebrow">NOVO DISPOSITIVO</div><h1>{type === "access-point" ? "Adicionar Access Point" : "Adicionar Station"}</h1><p>{type === "access-point" ? "Configure o gateway que levará as leituras das Stations à internet." : "Antes de adicionar uma Station, confirme que o Access Point já foi configurado."}</p></div></div><DeviceSetupPreview type={type} /></main></>;
}

function App() {
  const [screen, setScreen] = useState<Screen>("login");
  const [deviceType, setDeviceType] = useState<DeviceType>("access-point");
  const go = (next: Screen) => { setScreen(next); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const addDevice = (type: DeviceType) => { setDeviceType(type); go("device-setup"); };
  const mainScreens: Screen[] = ["home", "areas", "weather", "alerts", "devices", "profile"];
  let view: ReactNode;
  switch (screen) {
    case "home": view = <Home go={go} addDevice={addDevice} />; break;
    case "areas": view = <Areas go={go} />; break;
    case "weather": view = <Weather go={go} />; break;
    case "alerts": view = <Alerts go={go} />; break;
    case "devices": view = <Devices addDevice={addDevice} />; break;
    case "profile": view = <Profile go={go} />; break;
    case "area": view = <AreaDetails go={go} />; break;
    case "station": view = <StationDetails go={go} />; break;
    case "new-area": view = <FormScreen kind="area" go={go} />; break;
    case "new-station": view = <FormScreen kind="station" go={go} />; break;
    case "device-setup": view = <DeviceSetup type={deviceType} go={go} />; break;
    case "history": view = <History go={go} />; break;
    case "culture": view = <CultureDetails go={go} />; break;
    case "register": view = <Auth register go={go} />; break;
    case "login": view = <Auth go={go} />; break;
    default: view = <Home go={go} addDevice={addDevice} />;
  }
  const isAuth = screen === "login" || screen === "register";
  return <div className={`app-shell ${isAuth ? "auth-shell" : ""}`}>{!isAuth && <Sidebar screen={screen} go={go} />}<div className="phone">{view}{mainScreens.includes(screen) && <BottomNav screen={screen} go={go} />}</div></div>;
}

export default App;
