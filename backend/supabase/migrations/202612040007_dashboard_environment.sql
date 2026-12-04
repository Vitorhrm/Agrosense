create or replace view public.agro_dashboard_stations with (security_invoker = true) as
select access.node, access.area_id, access.dry_adc, access.wet_adc,
       latest.received_at, latest.soil_enabled, latest.soil_raw, latest.soil_index_pct,
       latest.temp_c, latest.air_rh_pct, latest.pressure_hpa
from public.agro_station_access access
left join lateral (
  select received_at, soil_enabled, soil_raw, soil_index_pct, temp_c, air_rh_pct, pressure_hpa
  from public.agro_readings
  where node = access.node
  order by received_at desc, id desc
  limit 1
) latest on true;
