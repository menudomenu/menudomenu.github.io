-- Portalito · base de datos
-- Pega TODO esto en Supabase → SQL Editor → New query → Run.
-- Se puede ejecutar varias veces sin romper nada. Usa tablas con prefijo pt_
-- para poder convivir con otras tablas en el mismo proyecto.
--
-- Seguridad:
--  * Nadie puede leer las tablas directamente: solo se usan las funciones pt_*.
--  * Los regalos van en cofres (carta corta, dibujo o foto) o, si son cartas, al buzón real
--    (con la firma dibujada a mano, que se guarda como imagen).
--  * El contenido de los regalos (texto / imagen) NO sale de la base de datos
--    hasta el 6 de enero (hora de Madrid), y solo para el dueño del portal.
--  * El dueño se identifica con un código de acceso (ABCD-EFGH) que solo él conoce
--    (aquí solo se guarda su huella sha256).

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.pt_portales (
  id bigint generated always as identity primary key,
  codigo text not null unique check (codigo ~ '^[a-z0-9]{6,12}$'),
  nombre text not null check (char_length(nombre) between 1 and 40),
  clave_hash text not null,
  abre timestamptz not null,
  creado timestamptz not null default now()
);

create table if not exists public.pt_regalos (
  id bigint generated always as identity primary key,
  portal_id bigint not null references public.pt_portales(id) on delete cascade,
  de text not null check (char_length(de) between 1 and 40),
  tipo text not null check (tipo in ('texto','dibujo','foto')),
  texto text check (texto is null or char_length(texto) <= 300),
  imagen text check (imagen is null or (length(imagen) <= 200000 and imagen ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$')),
  forma text not null check (forma in ('cubo','alargado','achatado','pelota','disco','cono')),
  color text not null check (color ~ '^#[0-9a-f]{6}$'),
  lazo text not null check (lazo ~ '^#[0-9a-f]{6}$'),
  estampado text not null default 'liso' check (estampado in ('liso','lunares','rayas','estrellas')),
  creado timestamptz not null default now(),
  check ((tipo = 'texto' and texto is not null and char_length(btrim(texto)) > 0) or (tipo <> 'texto' and imagen is not null))
);
alter table public.pt_regalos add column if not exists estampado text not null default 'liso' check (estampado in ('liso','lunares','rayas','estrellas'));

-- Reglas de la tabla (se rehacen cada vez, así se pueden ampliar sin borrar nada):
--  texto → carta corta en un cofre · dibujo / foto → imagen en un cofre · carta → al buzón, con firma dibujada
do $$
declare c record;
begin
  for c in select conname from pg_constraint where conrelid = 'public.pt_regalos'::regclass and contype = 'c' loop
    execute format('alter table public.pt_regalos drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.pt_regalos
  add constraint pt_regalos_de_ok check (char_length(de) between 1 and 40),
  add constraint pt_regalos_tipo_ok check (tipo in ('texto','dibujo','foto','carta')),
  add constraint pt_regalos_texto_ok check (texto is null or char_length(texto) <= 600),
  add constraint pt_regalos_imagen_ok check (imagen is null or (length(imagen) <= 200000 and imagen ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$')),
  add constraint pt_regalos_forma_ok check (forma in ('cubo','alargado','achatado','pelota','disco','cono','buzon')),
  add constraint pt_regalos_color_ok check (color ~ '^#[0-9a-f]{6}$'),
  add constraint pt_regalos_lazo_ok check (lazo ~ '^#[0-9a-f]{6}$'),
  add constraint pt_regalos_estampado_ok check (estampado in ('liso','lunares','rayas','estrellas')),
  add constraint pt_regalos_contenido_ok check (
    (tipo = 'texto' and texto is not null and char_length(btrim(texto)) > 0 and char_length(texto) <= 300 and forma <> 'buzon')
    or (tipo in ('dibujo','foto') and imagen is not null and (texto is null or char_length(texto) <= 300) and forma <> 'buzon')
    or (tipo = 'carta' and texto is not null and char_length(btrim(texto)) > 0 and imagen is not null and forma = 'buzon'));
create index if not exists pt_regalos_portal on public.pt_regalos(portal_id);
create index if not exists pt_portales_creado on public.pt_portales(creado);
create index if not exists pt_portales_abre on public.pt_portales(abre);

alter table public.pt_portales enable row level security;
alter table public.pt_regalos enable row level security;
revoke all on public.pt_portales from anon, authenticated;
revoke all on public.pt_regalos from anon, authenticated;

-- Huella de la clave del dueño
create or replace function public.pt_huella(clave text)
returns text language sql immutable set search_path = public, extensions as $$
  select encode(extensions.digest(upper(regexp_replace(coalesce(clave,''), '[^A-Za-z0-9]', '', 'g')), 'sha256'), 'hex');
$$;
revoke all on function public.pt_huella(text) from public, anon, authenticated;

-- Crear un portal. Se abre el próximo 6 de enero (00:00 hora de Madrid).
-- Privacidad: los portales (y sus regalos) se borran solos 90 días después de su Día de Reyes
create or replace function public.pt_limpiar()
returns integer language sql volatile security definer set search_path = public as $$
  with b as (delete from pt_portales where abre < now() - interval '90 days' returning 1)
  select count(*)::int from b;
$$;
revoke all on function public.pt_limpiar() from public, anon, authenticated;

create or replace function public.pt_crear_portal(nombre text)
returns json language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  n text := btrim(regexp_replace(coalesce(nombre,''), '\s+', ' ', 'g'));
  k text := '';
  mayus text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  letras text := 'abcdefghjkmnpqrstuvwxyz23456789';
  c text;
  hoy date := (now() at time zone 'Europe/Madrid')::date;
  y int := extract(year from hoy)::int;
  dia date;
  a timestamptz;
  i int;
begin
  if char_length(n) < 1 or char_length(n) > 40 then
    raise exception 'El nombre debe tener entre 1 y 40 letras';
  end if;
  if (select count(*) from pt_portales where creado > now() - interval '1 minute') > 40 then
    raise exception 'Hay muchísima gente abriendo portales. Prueba en un minuto';
  end if;
  perform pt_limpiar();   -- de paso, se borran los portales viejos (ver pt_limpiar)
  for i in 1..8 loop
    k := k || substr(mayus, 1 + floor(random() * length(mayus))::int, 1);
  end loop;
  k := substr(k, 1, 4) || '-' || substr(k, 5, 4);
  dia := case when hoy < make_date(y, 1, 6) then make_date(y, 1, 6) else make_date(y + 1, 1, 6) end;
  a := dia::timestamp at time zone 'Europe/Madrid';
  loop
    c := '';
    for i in 1..7 loop
      c := c || substr(letras, 1 + floor(random() * length(letras))::int, 1);
    end loop;
    exit when not exists (select 1 from pt_portales p where p.codigo = c);
  end loop;
  insert into pt_portales(codigo, nombre, clave_hash, abre) values (c, n, pt_huella(k), a);
  return json_build_object('codigo', c, 'clave', k, 'nombre', n, 'abre', a, 'ahora', now());
end;
$$;

-- Ver un portal (sin el contenido de los regalos)
create or replace function public.pt_ver_portal(codigo text, clave text default null)
returns json language sql stable security definer set search_path = public, extensions as $$
  select case when p.id is null then null else json_build_object(
    'codigo', p.codigo,
    'nombre', p.nombre,
    'abre', p.abre,
    'creado', p.creado,
    'ahora', now(),
    'dueno', (clave is not null and p.clave_hash = pt_huella(clave)),
    'regalos', coalesce((
      -- es sorpresa: hasta el Día de Reyes no se dice de quién es cada regalo (a nadie, tampoco al dueño)
      select json_agg(json_build_object('id', r.id, 'de', case when now() >= p.abre then r.de end, 'tipo', r.tipo, 'forma', r.forma,
                                        'color', r.color, 'lazo', r.lazo, 'estampado', r.estampado, 'creado', r.creado) order by r.id)
      from pt_regalos r where r.portal_id = p.id), '[]'::json)
  ) end
  from (select 1) uno left join pt_portales p on p.codigo = lower(btrim(pt_ver_portal.codigo));
$$;

-- Dejar un regalo
drop function if exists public.pt_dejar_regalo(text, text, text, text, text, text, text, text);
create or replace function public.pt_dejar_regalo(codigo text, de text, tipo text, texto text, imagen text, forma text, color text, lazo text, estampado text default 'liso')
returns json language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  p pt_portales;
  nid bigint;
  d text := btrim(regexp_replace(coalesce(de,''), '\s+', ' ', 'g'));
  t text := nullif(btrim(coalesce(texto,'')), '');
begin
  select * into p from pt_portales x where x.codigo = lower(btrim(pt_dejar_regalo.codigo));
  if p.id is null then raise exception 'Ese portal no existe'; end if;
  if now() >= p.abre then raise exception 'Los Reyes ya pasaron por este portal: ya no se pueden dejar regalos'; end if;
  if (select count(*) from pt_regalos r where r.portal_id = p.id) >= 300 then
    raise exception 'Este portal ya está llenísimo de regalos';
  end if;
  if (select count(*) from pt_regalos r where r.portal_id = p.id and r.creado > now() - interval '10 minutes') >= 30 then
    raise exception 'Demasiados regalos seguidos. Espera unos minutos';
  end if;
  if char_length(d) < 1 or char_length(d) > 40 then raise exception 'Pon tu nombre (máximo 40 letras)'; end if;
  if pt_dejar_regalo.tipo not in ('texto','dibujo','foto','carta') then raise exception 'Tipo de regalo desconocido'; end if;
  if pt_dejar_regalo.tipo in ('texto','carta') and t is null then raise exception 'La carta está vacía'; end if;
  if pt_dejar_regalo.tipo = 'carta' and char_length(t) > 600 then raise exception 'La carta puede tener como mucho 600 caracteres'; end if;
  if pt_dejar_regalo.tipo <> 'carta' and char_length(coalesce(t,'')) > 300 then raise exception 'El texto puede tener como mucho 300 caracteres'; end if;
  if pt_dejar_regalo.tipo <> 'texto' and (pt_dejar_regalo.imagen is null or length(pt_dejar_regalo.imagen) > 200000
      or pt_dejar_regalo.imagen !~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$') then
    raise exception '%', case when pt_dejar_regalo.tipo = 'carta' then 'Falta la firma (hay que dibujarla)' else 'La imagen no es válida o es demasiado grande' end;
  end if;
  if (pt_dejar_regalo.tipo = 'carta') <> (pt_dejar_regalo.forma = 'buzon')
     or pt_dejar_regalo.forma not in ('cubo','alargado','achatado','pelota','disco','cono','buzon')
     or lower(coalesce(pt_dejar_regalo.color,'')) !~ '^#[0-9a-f]{6}$' or lower(coalesce(pt_dejar_regalo.lazo,'')) !~ '^#[0-9a-f]{6}$'
     or coalesce(pt_dejar_regalo.estampado, 'liso') not in ('liso','lunares','rayas','estrellas') then
    raise exception 'Envoltorio no válido';
  end if;
  insert into pt_regalos(portal_id, de, tipo, texto, imagen, forma, color, lazo, estampado)
  values (p.id, d, pt_dejar_regalo.tipo, t, case when pt_dejar_regalo.tipo = 'texto' then null else pt_dejar_regalo.imagen end,
          pt_dejar_regalo.forma, lower(pt_dejar_regalo.color), lower(pt_dejar_regalo.lazo), coalesce(pt_dejar_regalo.estampado, 'liso'))
  returning id into nid;
  return json_build_object('id', nid);
end;
$$;

-- Abrir los regalos: solo el dueño y solo desde el 6 de enero
create or replace function public.pt_abrir_regalos(codigo text, clave text)
returns json language plpgsql stable security definer set search_path = public, extensions as $$
declare p pt_portales;
begin
  select * into p from pt_portales x where x.codigo = lower(btrim(pt_abrir_regalos.codigo));
  if p.id is null or p.clave_hash <> pt_huella(clave) then raise exception 'Solo quien abrió el portal puede abrir sus regalos'; end if;
  if now() < p.abre then raise exception 'Todavía no: los regalos se abren el 6 de enero'; end if;
  return coalesce((select json_agg(json_build_object('id', r.id, 'de', r.de, 'texto', r.texto, 'imagen', r.imagen) order by r.id)
                   from pt_regalos r where r.portal_id = p.id), '[]'::json);
end;
$$;

-- El dueño puede retirar un regalo (por si alguien deja algo feo)
create or replace function public.pt_quitar_regalo(codigo text, clave text, id bigint)
returns boolean language plpgsql volatile security definer set search_path = public, extensions as $$
declare p pt_portales;
begin
  select * into p from pt_portales x where x.codigo = lower(btrim(pt_quitar_regalo.codigo));
  if p.id is null or p.clave_hash <> pt_huella(clave) then raise exception 'Solo quien abrió el portal puede quitar regalos'; end if;
  delete from pt_regalos r where r.portal_id = p.id and r.id = pt_quitar_regalo.id;
  return found;
end;
$$;

-- El dueño puede borrar su portal entero, con todos sus regalos (derecho de supresión)
create or replace function public.pt_borrar_portal(codigo text, clave text)
returns boolean language plpgsql volatile security definer set search_path = public, extensions as $$
declare p pt_portales;
begin
  select * into p from pt_portales x where x.codigo = lower(btrim(pt_borrar_portal.codigo));
  if p.id is null or p.clave_hash <> pt_huella(clave) then raise exception 'Solo quien abrió el portal puede borrarlo'; end if;
  delete from pt_portales x where x.id = p.id;   -- los regalos se van con él (on delete cascade)
  return true;
end;
$$;

revoke all on function public.pt_crear_portal(text) from public;
revoke all on function public.pt_ver_portal(text, text) from public;
revoke all on function public.pt_dejar_regalo(text, text, text, text, text, text, text, text, text) from public;
revoke all on function public.pt_abrir_regalos(text, text) from public;
revoke all on function public.pt_quitar_regalo(text, text, bigint) from public;
grant usage on schema public to anon;
grant execute on function public.pt_crear_portal(text) to anon;
grant execute on function public.pt_ver_portal(text, text) to anon;
grant execute on function public.pt_dejar_regalo(text, text, text, text, text, text, text, text, text) to anon;
grant execute on function public.pt_abrir_regalos(text, text) to anon;
grant execute on function public.pt_quitar_regalo(text, text, bigint) to anon;
revoke all on function public.pt_borrar_portal(text, text) from public;
grant execute on function public.pt_borrar_portal(text, text) to anon;

-- Si tu proyecto tiene pg_cron (Database → Extensions), la limpieza corre además cada noche
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('pt-limpiar', '23 4 * * *', 'select public.pt_limpiar()');
  end if;
end $$;
