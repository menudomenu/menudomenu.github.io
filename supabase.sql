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
