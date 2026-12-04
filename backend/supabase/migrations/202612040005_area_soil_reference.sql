alter table public.agro_areas
  add column soil_reference_adc integer,
  add column soil_reference_score integer,
  add constraint agro_area_soil_reference_valid check (
    (soil_reference_adc is null and soil_reference_score is null) or
    (soil_reference_adc is not null and soil_reference_score is not null
      and soil_reference_adc between 0 and 4095 and soil_reference_score between 0 and 100)
  );
