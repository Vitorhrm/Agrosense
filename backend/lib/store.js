import {createClient} from '@supabase/supabase-js';
import {AppError} from './domain.js';

export function createStore(env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) throw new AppError(503, 'Configure a conexão com o Supabase na Vercel.');
  const client = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {auth: {persistSession: false, autoRefreshToken: false}, global: {fetch: (url, options) => fetch(url, {...options, signal: AbortSignal.timeout(10000)})}});
  function checked(result) {
    if (result.error) { console.error('supabase_operation_failed', {code: result.error.code}); throw new AppError(502, 'Não foi possível acessar o histórico.'); }
    return result.data;
  }
  return {
    async assessmentData(token, areaId) {
      const {data: {user}, error} = await client.auth.getUser(token);
      if (error || !user) throw new AppError(401, 'Sessão do aplicativo inválida ou expirada.');
      const area = checked(await client.from('agro_areas').select('crop,stage,kc,soil_unit,soil_min,soil_max,latitude,longitude,soil_reference_adc,soil_reference_score,soil_reference_node')
        .eq('id', areaId).eq('user_id', user.id).maybeSingle());
      if (!area) return null;
      const [catalogResult, stationsResult] = await Promise.all([
        client.from('agro_crop_catalog')
          .select('root_depth_min_m,root_depth_max_m,water_depletion_fraction,water_reference_url,irrigation_guidance,irrigation_guidance_url')
          .eq('name', area.crop).limit(1).maybeSingle(),
        client.from('agro_station_access').select('node,dry_adc,wet_adc,latitude,longitude')
          .eq('area_id', areaId).eq('user_id', user.id).order('area_linked_at', {nullsFirst: true}).order('node').limit(8),
      ]);
      const cropProfile = checked(catalogResult);
      const stations = checked(stationsResult);
      const readings = await Promise.all(stations.map(async ({node, dry_adc, wet_adc}) => {
        const rows = checked(await client.from('agro_readings')
          .select('received_at,temp_c,air_rh_pct,pressure_hpa,soil_raw,soil_index_pct,soil_enabled')
          .eq('node', node).gte('received_at', new Date(Date.now() - 4 * 86400000).toISOString())
          .order('received_at', {ascending: false}).order('id', {ascending: false}).limit(384));
        return rows.map(row => ({...row, node, dry_adc, wet_adc}));
      }));
      return {userId: user.id, area, cropProfile, readings: readings.flatMap(rows => rows.slice(0, 1)), history: readings.flat(), location: area.latitude != null && area.longitude != null ? area : stations[0] ?? area};
    },
    async insert(reading) {
      const result = await client.from('agro_readings').insert(reading);
      if (result.error?.code === '23505') return false;
      checked(result); return true;
    },
    async stations() { return checked(await client.from('agro_stations').select('*').order('node')); },
    async series(node, hours) { return checked(await client.rpc('agro_series', {p_node: node, p_hours: hours})); },
    async recent(node) { return checked(await client.from('agro_readings').select('received_at,temp_c,air_rh_pct,pressure_hpa,soil_raw,soil_enabled,signal').eq('node', node).order('received_at', {ascending: false}).limit(120)).reverse(); },
    async summary(node) { return checked(await client.from('agro_summaries').select('*').eq('node', node).maybeSingle()); },
    async claim(node) { return checked(await client.rpc('agro_claim_summary', {p_node: node})); },
    async saveSummary(summary) { checked(await client.from('agro_summaries').upsert(summary, {onConflict: 'node'})); },
  };
}
