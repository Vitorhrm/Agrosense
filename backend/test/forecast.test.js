import test from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../lib/app.js';
import {assessArea} from '../lib/assessment.js';

const forecastRequest = (query, method = 'GET') => new Request(
  'https://agro.test/api/forecast?' + query, {method, headers: {Origin: 'null'}},
);

function forecastData() {
  const offset = -10800;
  const currentTime = Math.floor(Date.now() / 1000);
  const dayStart = Math.floor((currentTime + offset) / 86400) * 86400 - offset;
  return {
    timezone: 'America/Sao_Paulo', utc_offset_seconds: offset,
    current: {time: currentTime, temperature_2m: 26, weather_code: 1},
    daily: {
      time: Array.from({length: 10}, (_, index) => dayStart + (index - 3) * 86400),
      temperature_2m_min: Array(10).fill(19), temperature_2m_max: Array(10).fill(27),
      precipitation_probability_max: [null, null, null, null, 0, 30, 40, 50, 60, 70],
      precipitation_sum: [0, 1, 2, null, 0, 1, 2, 3, 4, 5], weather_code: Array(10).fill(3),
    },
  };
}

test('previsão pública usa somente as coordenadas arredondadas e reutiliza consultas simultâneas', async () => {
  const data = forecastData();
  const calls = [];
  const app = createApp({env: {}, forecastFetch: async (url, options) => {
    calls.push(url);
    assert.equal(options.headers, undefined);
    assert.ok(options.signal);
    return Response.json(data);
  }});
  const [first, second] = await Promise.all([
    app(forecastRequest('lat=-23.55041&lon=-46.63341')),
    app(forecastRequest('lat=-23.55042&lon=-46.63342')),
  ]);
  assert.equal(first.status, 200);
  assert.equal(first.headers.get('access-control-allow-origin'), '*');
  assert.match(first.headers.get('cache-control'), /^public, max-age=\d+, s-maxage=\d+$/);
  assert.equal(calls.length, 1);
  const url = new URL(calls[0]);
  assert.equal(url.origin, 'https://api.open-meteo.com');
  assert.equal(url.pathname, '/v1/forecast');
  assert.equal(url.searchParams.get('latitude'), '-23.550');
  assert.equal(url.searchParams.get('longitude'), '-46.633');
  assert.equal(url.searchParams.get('timezone'), 'auto');
  assert.equal(url.searchParams.get('timeformat'), 'unixtime');
  assert.equal(url.searchParams.get('forecast_days'), '7');
  const value = await first.json();
  assert.deepEqual(value, await second.json());
  assert.equal(value.provider, 'Open-Meteo');
  assert.equal(value.timezone, 'America/Sao_Paulo');
  assert.equal(value.current.time, new Date(data.current.time * 1000).toISOString());
  assert.equal(value.current.temp_c, 26);
  assert.equal(value.daily.length, 7);
  assert.equal(value.daily[0].date, new Date((data.daily.time[3] + data.utc_offset_seconds) * 1000).toISOString().slice(0, 10));
  assert.equal(value.daily[0].precipitation_probability_pct, null);
  assert.equal(value.daily[1].precipitation_probability_pct, 0);

  const third = await app(forecastRequest('lat=-23.5504&lon=-46.6334'));
  assert.deepEqual(await third.json(), value);
  assert.equal(calls.length, 1);
});

test('previsão rejeita coordenadas ausentes, duplicadas e inválidas sem chamar provedor', async () => {
  let calls = 0;
  const app = createApp({env: {}, forecastFetch: async () => { calls++; }});
  for (const query of ['lat=91&lon=0', 'lat=0&lon=-181', 'lat=&lon=1', 'lat=0', 'lat=1,2&lon=0',
    'lat=0x10&lon=0', 'lat=1&lat=2&lon=3', 'lat=Infinity&lon=0']) {
    const response = await app(forecastRequest(query));
    assert.equal(response.status, 400, query);
    assert.equal(response.headers.get('access-control-allow-origin'), '*');
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
  assert.equal(calls, 0);
});

test('previsão retorna erro controlado para limite, horário inválido e payload incompleto', async () => {
  const data = forecastData();
  const responses = [
    new Response(null, {status: 429}),
    Response.json({...data, current: {...data.current, time: 0}}),
    Response.json({...data, daily: {...data.daily, time: []}}),
    Response.json(data),
  ];
  const app = createApp({env: {}, forecastFetch: async () => responses.shift()});
  for (const status of [503, 502, 502, 200]) {
    const response = await app(forecastRequest('lat=1e-7&lon=0'));
    assert.equal(response.status, status);
    assert.equal(response.headers.get('access-control-allow-origin'), '*');
    if (status !== 200) {
      assert.equal(response.headers.get('cache-control'), 'no-store');
      assert.equal(typeof (await response.json()).error, 'string');
    }
  }
});

test('análise da área combina chuva e sensores autorizados sem repassar coordenadas à IA', async () => {
  const data = forecastData();
  data.daily.precipitation_sum[3] = 2;
  const received = (minutesAgo) => new Date(Date.now() - minutesAgo * 60000).toISOString();
  const sample = {node: 'station1', received_at: received(0), temp_c: 20, air_rh_pct: 82,
    pressure_hpa: 903, soil_enabled: true, soil_raw: 1765, dry_adc: 2600, wet_adc: 930};
  let context;
  const app = createApp({
    env: {},
    forecastFetch: async url => {
      assert.equal(url.searchParams.get('latitude'), '-20.501');
      return Response.json(data);
    },
    storeFactory: () => ({
      assessmentData: async () => ({
        userId: 'user-test', location: {latitude: -20.5009, longitude: -43.6},
        area: {crop: 'Tomate', stage: 'Meio do ciclo', kc: 1.15, soil_unit: null,
          soil_reference_node: 'station1', soil_reference_adc: 2000, soil_reference_score: 70},
        cropProfile: {root_depth_min_m: 0.7, root_depth_max_m: 1.5, water_depletion_fraction: 0.4,
          irrigation_guidance: 'Mantenha a umidade do solo equilibrada.'},
        readings: [sample],
        history: [sample,
          {...sample, received_at: received(20), pressure_hpa: 904},
          {...sample, received_at: received(40), pressure_hpa: 905, air_rh_pct: 75},
          {...sample, received_at: received(1), node: 'station2', pressure_hpa: 980},
        ],
      }),
      claim: async key => key === 'area-assessment:user-test',
    }),
    areaAI: async value => {context = value; return 'wait_rain';},
  });
  const origin = 'https://appassets.androidplatform.net';
  const response = await app(new Request('https://agro.test/api/area-assessment', {
    method: 'POST', headers: {Origin: origin, Authorization: 'Bearer sessao-app', 'Content-Type': 'application/json'},
    body: JSON.stringify({area_id: '12345678-1234-4123-8123-123456789abc'}),
  }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('access-control-allow-origin'), origin);
  const result = await response.json();
  assert.equal(result.action, 'check_soil');
  assert.match(result.text, /^Ainda não dá para decidir se é preciso irrigar/);
  assert.doesNotMatch(result.text, /50\/100|903 hPa|82 % de umidade/);
  assert.doesNotMatch(result.text, /referência de 70%/);
  assert.match(result.text, /Tomate: Mantenha a umidade do solo equilibrada/);
  assert.equal(context.soil_benchmark, null);
  assert.equal(context.crop, 'Tomate');
  assert.equal(context.sensors[0].relative_soil_index, 50);
  assert.equal(context.changes_by_receipt.length, 1);
  assert.equal(context.changes_by_receipt[0].pressure_change_hpa, -2);
  assert.equal(context.changes_by_receipt[0].air_rh_change_points, 7);
  assert.equal(context.crop_profile.water_depletion_fraction, 0.4);
  assert.match(context.crop_profile.irrigation_guidance, /umidade do solo equilibrada/);
  assert.equal(context.weather.daily[0].precipitation_mm, 2);
  assert.equal(context.weather.next_rain.days_away, 3);
  assert.equal(context.weather.history.length, 3);
  assert.equal(context.location, undefined);
});


test('indica aguardar quando a leitura coincide com a referência e há chuva prevista hoje', async () => {
  const reading = {node: 'station1', received_at: new Date().toISOString(), soil_enabled: true,
    soil_raw: 2588, soil_index_pct: 0.7, dry_adc: 2600, wet_adc: 930};
  const result = await assessArea({
    store: {
      assessmentData: async () => ({
        userId: 'test', area: {crop: 'Tomate', soil_reference_node: reading.node,
          soil_reference_adc: reading.soil_raw, soil_reference_score: 70},
        readings: [reading], location: {latitude: 0, longitude: 0},
      }),
      claim: async () => true,
    },
    forecast: async () => ({payload: {
      timezone: 'UTC', daily: [{precipitation_mm: 3, precipitation_probability_pct: 90}], history: [],
    }}),
    areaAI: async () => 'check_soil',
  });
  assert.equal(result.action, 'wait_rain');
  assert.match(result.text, /^Aguarde para irrigar\./);
  assert.match(result.text, /referência de 70%/);
  assert.match(result.text, /90% de chance de chuva hoje/);
});
