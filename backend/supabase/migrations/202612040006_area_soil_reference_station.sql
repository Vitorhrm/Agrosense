alter table public.agro_areas
  add column soil_reference_node text check (soil_reference_node ~ '^[a-zA-Z0-9_-]{1,24}$');
