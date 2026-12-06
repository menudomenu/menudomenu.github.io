-- Menudo · precios compartidos (anónimos)
-- Pega todo esto en Supabase → SQL Editor → New query → Run.

create table if not exists public.precios (
  id bigint generated always as identity primary key,
  prod text not null check (prod ~ '^[a-z_]{2,20}$'),
  cadena text not null check (cadena in ('mercadona','lidl','carrefour','dia','alcampo','aldi','eroski','consum','ahorramas')),
  unidad numeric not null check (unidad > 0 and unidad < 50),
  semana date not null check (semana > date '2026-01-01' and semana <= current_date + 7)
);

alter table public.precios enable row level security;
grant usage on schema public to anon;
revoke all on public.precios from anon;
grant insert on public.precios to anon;

-- Cualquiera puede añadir precios, pero nadie puede leer las filas sueltas.
drop policy if exists "insertar anonimo" on public.precios;
create policy "insertar anonimo" on public.precios for insert to anon with check (true);

-- Lo único que se publica: la mediana por producto y cadena de los últimos 90 días.
-- Puesta en marcha: hasta el 6 de enero de 2027 basta 1 ticket; después, al menos 2.
-- (Aviso para el futuro: con mucha gente, subir a 3 o más para que un precio falso no cuente.)
create or replace function public.medianas()
returns table(prod text, cadena text, unidad numeric, n bigint, ultima date)
language sql security definer set search_path = public stable as $$
  select prod, cadena,
         (percentile_cont(0.5) within group (order by unidad))::numeric,
         count(*), max(semana)
  from precios
  where semana > current_date - 90
  group by prod, cadena
  having count(*) >= case when current_date < date '2027-01-06' then 1 else 2 end;
$$;

revoke all on function public.medianas() from public;
grant execute on function public.medianas() to anon;

-- ===== Estadísticas anónimas (añadido el 6 dic 2026) =====
create table if not exists public.eventos (
  id bigint generated always as identity primary key,
  e text not null check (e ~ '^[a-z0-9_]{2,30}$'),
  u text not null check (u ~ '^[a-z0-9]{4,12}$'),
  v int not null default 0 check (v between 0 and 100000),
  d date not null default current_date
);
alter table public.eventos enable row level security;
revoke all on public.eventos from anon;
grant insert (e, u, v) on public.eventos to anon;
drop policy if exists "eventos anonimos" on public.eventos;
create policy "eventos anonimos" on public.eventos for insert to anon with check (true);

create table if not exists public.panel_clave (clave text primary key);
alter table public.panel_clave enable row level security;
revoke all on public.panel_clave from anon, authenticated;
-- Pon tu clave (larga, inventada) una sola vez:  insert into public.panel_clave values ('TU-CLAVE-AQUI');

drop function if exists public.estadisticas();
create or replace function public.estadisticas(clave text)
returns json language sql security definer set search_path = public stable as $$
  select case when not exists (select 1 from panel_clave p where p.clave = estadisticas.clave) then null else json_build_object(
    'dias', (select coalesce(json_agg(x order by x.d),'[]') from (select d, count(distinct u) usuarios, count(*) filter (where e='app_abierta') aperturas from eventos where d > current_date - 30 group by d) x),
    'eventos', (select coalesce(json_agg(x order by x.n desc),'[]') from (select e, count(*) n, count(distinct u) usuarios from eventos where d > current_date - 30 and e !~ '^(pant_|paso_)' group by e) x),
    'pasos', (select coalesce(json_agg(x order by x.paso),'[]') from (select substr(e,6)::int paso, count(distinct u) usuarios from eventos where d > current_date - 30 and e ~ '^paso_[0-9]+$' group by e) x),
    'pantallas', (select coalesce(json_agg(x order by x.min desc),'[]') from (select substr(e,6) pantalla, round(sum(v)/60.0,1) min, round(avg(v)) seg_media from eventos where d > current_date - 30 and e ~ '^pant_' group by e) x),
    'repiten', (select count(*) from (select u from eventos where d > current_date - 30 group by u having count(distinct d) > 1) r),
    'usuarios_30d', (select count(distinct u) from eventos where d > current_date - 30),
    'meses', (select coalesce(json_agg(x order by x.mes),'[]') from (select to_char(d,'YYYY-MM') mes, count(distinct u) usuarios, count(*) filter (where e='menu_generado') menus from eventos group by 1) x),
    'total', json_build_object(
      'desde', (select min(d) from eventos),
      'dispositivos', greatest((select count(*) from eventos where e='dispositivo_nuevo'), (select coalesce(max(n),0) from (select count(distinct u) n from eventos group by to_char(d,'YYYY-MM')) m)),
      'menus', (select count(*) from eventos where e='menu_generado'),
      'tickets', (select count(*) from eventos where e='ticket_guardado'),
      'cocinadas', (select count(*) from eventos where e='cocinar'),
      'aperturas', (select count(*) from eventos where e='app_abierta'))
  ) end;
$$;
revoke all on function public.estadisticas(text) from public;
grant execute on function public.estadisticas(text) to anon;
