alter table public.agro_crop_catalog
  add column root_depth_min_m numeric check (root_depth_min_m > 0),
  add column root_depth_max_m numeric check (root_depth_max_m >= root_depth_min_m),
  add column water_depletion_fraction numeric check (water_depletion_fraction between 0 and 1),
  add column water_reference_url text,
  add column irrigation_guidance text,
  add column irrigation_guidance_url text;

-- FAO 56, quadro 22. Fração da água disponível a ETc de cerca de 5 mm/dia.
-- A fração não corresponde ao índice ADC da Station.
update public.agro_crop_catalog as catalog
set root_depth_min_m = reference.root_min,
    root_depth_max_m = reference.root_max,
    water_depletion_fraction = reference.depletion,
    water_reference_url = 'https://www.fao.org/4/X0490e/x0490e0e.htm'
from (values
  ('alface', 0.3, 0.5, 0.30),
  ('batata', 0.4, 0.6, 0.35),
  ('berinjela', 0.7, 1.2, 0.45),
  ('cebola', 0.3, 0.6, 0.30),
  ('cenoura', 0.5, 1.0, 0.35),
  ('espinafre', 0.3, 0.5, 0.20),
  ('feijao', 0.6, 0.9, 0.45),
  ('melao', 0.8, 1.5, 0.40),
  ('milho-doce', 0.8, 1.2, 0.50),
  ('milho', 1.0, 1.7, 0.55),
  ('pepino', 0.7, 1.2, 0.50),
  ('pimentao', 0.5, 1.0, 0.30),
  ('rabanete', 0.3, 0.5, 0.30),
  ('soja', 0.6, 1.3, 0.50),
  ('tomate', 0.7, 1.5, 0.40)
) as reference(id, root_min, root_max, depletion)
where catalog.id = reference.id;

update public.agro_crop_catalog
set irrigation_guidance = 'Mantenha a umidade do solo equilibrada. O déficit hídrico é mais prejudicial durante o florescimento e o crescimento dos frutos. Evite excesso de água no solo.',
    irrigation_guidance_url = 'https://www.atermaisdigital.cnptia.embrapa.br/web/tomate-de-mesa/irrigacao'
where id = 'tomate';
