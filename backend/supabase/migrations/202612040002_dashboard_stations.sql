create view public.agro_dashboard_stations with (security_invoker = true) as
select access.node, access.area_id, access.dry_adc, access.wet_adc,
       latest.received_at, latest.soil_enabled, latest.soil_raw, latest.soil_index_pct
from public.agro_station_access access
left join lateral (
  select received_at, soil_enabled, soil_raw, soil_index_pct
  from public.agro_readings
  where node = access.node
  order by received_at desc, id desc
  limit 1
) latest on true;

revoke all on public.agro_dashboard_stations from public, anon, authenticated;
grant select on public.agro_dashboard_stations to authenticated;
