-- FAO, Irrigation Water Needs, capítulo 3, tabela 8.
insert into public.agro_crop_catalog
  (id, name, kc_initial, kc_development, kc_mid, kc_late, source_url)
select crop.*, 'https://www.fao.org/4/S2022E/s2022e07.htm'
from (values
  ('berinjela', 'Berinjela', 0.45, 0.75, 1.15, 0.80),
  ('espinafre', 'Espinafre', 0.45, 0.60, 1.00, 0.90),
  ('melao', 'Melão', 0.45, 0.75, 1.00, 0.75),
  ('milho-doce', 'Milho doce', 0.40, 0.80, 1.15, 1.00),
  ('rabanete', 'Rabanete', 0.45, 0.60, 0.90, 0.90),
  ('tomate', 'Tomate', 0.45, 0.75, 1.15, 0.80)
) as crop(id, name, kc_initial, kc_development, kc_mid, kc_late)
on conflict (id) do nothing;
