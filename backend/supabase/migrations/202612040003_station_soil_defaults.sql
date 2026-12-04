alter table public.agro_station_access
  alter column dry_adc set default 2600,
  alter column wet_adc set default 930;

update public.agro_station_access
set dry_adc = 2600, wet_adc = 930
where dry_adc is null and wet_adc is null;
