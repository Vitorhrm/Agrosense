import {AppError} from './domain.js';

const freshnessMs = 35 * 60 * 1000;

function soilIndex(reading) {
  if (reading.soil_enabled !== true) return null;
  if (Number.isFinite(reading.soil_index_pct) && reading.soil_index_pct >= 0 && reading.soil_index_pct <= 100) return reading.soil_index_pct;
  const {soil_raw, dry_adc, wet_adc} = reading;
  if (![soil_raw, dry_adc, wet_adc].every(value => Number.isInteger(value) && value >= 0 && value <= 4095) || dry_adc === wet_adc) return null;
  return Math.round(Math.min(100, Math.max(0, (soil_raw - dry_adc) / (wet_adc - dry_adc) * 100)) * 10) / 10;
}

function recentChanges(history, now) {
  const groups = new Map();
  for (const reading of history) {
    const time = Date.parse(reading.received_at);
    if (!reading.node || !Number.isFinite(time) || time > now || now - time > 3 * 60 * 60 * 1000) continue;
    const series = groups.get(reading.node) ?? [];
    series.push({reading, time});
    groups.set(reading.node, series);
  }
  return [...groups.values()].flatMap(series => {
    series.sort((a, b) => a.time - b.time);
    const first = series[0], last = series.at(-1);
    const minutes = Math.round((last.time - first.time) / 60000);
    if (series.length < 3 || minutes < 30) return [];
    const change = (a, b) => Number.isFinite(a) && Number.isFinite(b) ? Math.round((b - a) * 10) / 10 : null;
    return [{
      node: first.reading.node, samples: series.length, minutes_between_receipts: minutes,
      pressure_change_hpa: change(first.reading.pressure_hpa, last.reading.pressure_hpa),
      air_rh_change_points: change(first.reading.air_rh_pct, last.reading.air_rh_pct),
      temp_change_c: change(first.reading.temp_c, last.reading.temp_c),
      soil_index_change_points: change(soilIndex(first.reading), soilIndex(last.reading)),
    }];
  });
}

function soilBenchmark(area, readings) {
  const sample = readings.find(reading => reading.node === area.soil_reference_node);
  const {soil_reference_adc: reference, soil_reference_score: score} = area;
  if (!sample?.soil_enabled || !Number.isInteger(reference) || !Number.isInteger(score)) return null;
  const {soil_raw: raw, dry_adc: dry, wet_adc: wet} = sample;
  if (![raw, dry, wet].every(value => Number.isInteger(value) && value >= 0 && value <= 4095) || dry === wet) return null;
  const difference = (raw - reference) * Math.sign(wet - dry);
  return {score, comparison: difference === 0 ? 'same' : difference > 0 ? 'wetter' : 'drier'};
}

function irrigationSummary(context, proposed) {
  const {soil_reference: range, sensors, weather} = context;
  const primary = sensors[0];
  const index = primary.relative_soil_index;
  const today = weather.daily[0];
  const rainToday = Number.isFinite(today?.precipitation_probability_pct) ? today.precipitation_probability_pct : null;
  const inRange = Number.isFinite(index) && Number.isFinite(range?.min) && Number.isFinite(range?.max) && range.min < range.max;
  const wetEnough = inRange && index >= range.min;
  const rainSoon = weather.next_rain?.days_away === 0;
  const benchmark = context.soil_benchmark;
  const waitAtReference = !inRange && rainSoon && ['same', 'wetter'].includes(benchmark?.comparison);
  const verified = proposed === 'monitor' && wetEnough ||
    proposed === 'wait_rain' && wetEnough && rainSoon ||
    proposed === 'evaluate_irrigation' && inRange && !wetEnough && !rainSoon;
  const action = waitAtReference ? 'wait_rain' : verified ? proposed : 'check_soil';
  const decision = {
    check_soil: 'Ainda não dá para decidir se é preciso irrigar.',
    wait_rain: 'Aguarde para irrigar.',
    monitor: 'Não irrigue agora.',
    evaluate_irrigation: 'Irrigação recomendada.',
  };
  const nextStep = {
    check_soil: rainSoon ? 'Se a terra estiver úmida perto das raízes, aguarde a chuva.' : 'Confira se a terra está úmida perto das raízes.',
    wait_rain: 'Confira a terra de novo depois da chuva.',
    monitor: 'Continue acompanhando a umidade da terra.',
    evaluate_irrigation: 'O sensor indica solo abaixo da faixa da área. Confira perto das raízes antes de regar.',
  };
  const change = context.changes_by_receipt.find(item => item.node === primary.node);
  const signalsSupportRain = rainSoon && change?.pressure_change_hpa < 0 && change?.air_rh_change_points > 0;
  const comparison = benchmark && {
    same: 'está na', wetter: 'está mais úmida que a', drier: 'está mais seca que a',
  }[benchmark.comparison];
  const guidance = context.crop_profile?.irrigation_guidance;
  const text = [
    decision[action],
    guidance ? `${context.crop}: ${guidance}` : null,
    comparison ? `A terra ${comparison} referência de ${benchmark.score}% definida para esta área.` : null,
    rainToday !== null ? `A previsão indica ${rainToday.toLocaleString('pt-BR')}% de chance de chuva hoje.` : null,
    nextStep[action],
    signalsSupportRain ? 'A pressão caiu e a umidade do ar subiu, sinais compatíveis com chuva.' : null,
    proposed === null ? 'A IA está temporariamente indisponível. A orientação usa os dados disponíveis.' : null,
  ].filter(Boolean).join(' ');
  return {text, action, source: waitAtReference || proposed === null ? 'rules' : 'nvidia'};
}

export async function assessArea({store, token, areaId, forecast, areaAI, env}) {
  const data = await store.assessmentData(token, areaId);
  if (!data) throw new AppError(404, 'Área não encontrada.');
  const {area, readings, location} = data;
  const now = Date.now();
  const recent = readings.filter(reading => {
    const received = Date.parse(reading.received_at);
    return received <= now && now - received <= freshnessMs;
  });
  if (!recent.length) throw new AppError(409, 'A área ainda não possui leituras recentes de sensores.');
  if (!location || !Number.isFinite(location.latitude) || !Number.isFinite(location.longitude)) {
    throw new AppError(409, 'Cadastre a localização da área ou da primeira Station para consultar a previsão.');
  }
  const {payload} = await forecast(new URLSearchParams({lat: location.latitude.toFixed(3), lon: location.longitude.toFixed(3)}));
  const days = payload.daily;
  if (!days.some(day => Number.isFinite(day.precipitation_mm))) {
    throw new AppError(409, 'A previsão ainda não tem volume de chuva para os próximos dias.');
  }

  if (!await store.claim('area-assessment:' + data.userId)) {
    throw new AppError(429, 'Aguarde um minuto antes de solicitar outra análise.');
  }
  const sensors = recent.map(reading => ({
    node: reading.node, received_at: reading.received_at,
    temp_c: reading.temp_c,
    air_rh_pct: reading.air_rh_pct,
    pressure_hpa: reading.pressure_hpa,
    relative_soil_index: soilIndex(reading),
  }));
  const rainDay = days.findIndex(day => day.precipitation_mm >= 1 && day.precipitation_probability_pct >= 40);
  const nextRain = rainDay < 0 ? null : {days_away: rainDay, ...days[rainDay]};
  const localDate = new Intl.DateTimeFormat('sv-SE', {timeZone: payload.timezone, dateStyle: 'short'});
  const dailySoil = new Map();
  for (const reading of data.history ?? []) {
    const timestamp = Date.parse(reading.received_at);
    const index = soilIndex(reading);
    if (!Number.isFinite(timestamp) || timestamp > now || index === null) continue;
    const date = localDate.format(timestamp);
    const summary = dailySoil.get(date) ?? {total: 0, samples: 0};
    summary.total += index;
    summary.samples++;
    dailySoil.set(date, summary);
  }
  const history = payload.history.map(day => {
    const soil = dailySoil.get(day.date);
    return {...day, soil_samples: soil?.samples ?? 0, average_soil_index: soil ? Math.round(soil.total / soil.samples) : null};
  });
  const context = {
    crop: area.crop, stage: area.stage, kc: area.kc,
    soil_reference: area.soil_unit === 'relative_index' ? {min: area.soil_min, max: area.soil_max} : null,
    crop_profile: data.cropProfile ?? null,
    soil_benchmark: Number.isFinite(data.cropProfile?.water_depletion_fraction) ? null : soilBenchmark(area, recent),
    sensors, changes_by_receipt: recentChanges(data.history ?? [], now), weather: {source: 'Open-Meteo', fetched_at: payload.fetched_at, daily: days, history, next_rain: nextRain},
  };
  let proposed = null;
  try {
    const result = await areaAI(context, env);
    if (['check_soil', 'wait_rain', 'monitor', 'evaluate_irrigation'].includes(result)) proposed = result;
  } catch (error) {
    if (error.status !== 502 && error.status !== 503) throw error;
  }
  return {...irrigationSummary(context, proposed), sensors, weather: context.weather};
}
