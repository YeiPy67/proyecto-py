-- SEED — «Avísame cuando abra» (Premium).
-- Pegar COMPLETO en Supabase → SQL Editor → Run. Se puede correr varias veces.
--
-- Todavía no se cobra Premium. Quien toca «Quiero Premium» y luego «Avísame cuando abra» queda anotado aquí
-- si tiene sesión. Sin cuenta: ver más abajo premium_interes_correo (correo opcional con consentimiento). Sirve para avisar a esas personas
-- cuando se abran los pagos, usando el correo de public.perfiles. Nada de montos ni de la cartera.
-- La persona puede quitarse desde la misma ventana (borra su fila). Al eliminar la cuenta se borra en cascada.
-- Sin esta tabla la app sigue funcionando: guarda el interés en el navegador y deja el evento anónimo
-- "premium_avisame" (solo si la persona aceptó estadísticas).

create table if not exists public.premium_interes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan    text check (plan in ('m', 'y')),            -- m = mensual, y = anual
  idioma  text check (char_length(idioma) <= 5),
  moneda  text check (char_length(moneda) <= 5),
  creado  timestamptz not null default now()
);

alter table public.premium_interes enable row level security;
revoke all on public.premium_interes from anon, authenticated;
grant select, insert, update, delete on public.premium_interes to authenticated;

drop policy if exists "premium_interes propio" on public.premium_interes;
create policy "premium_interes propio" on public.premium_interes for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Para el dueño (SQL Editor): a quién avisar cuando se abran los pagos.
-- select p.correo, i.plan, i.idioma, i.moneda, i.creado
--   from public.premium_interes i join public.perfiles p using (user_id) order by i.creado;

-- ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
-- Sin cuenta: correo OPCIONAL para «Avísame cuando abra» (prueba de usabilidad 2: el interés sin cuenta no llegaba).
-- Solo se guarda si la persona escribe su correo y marca la casilla «Acepto que Seed use este correo solo para
-- avisarme una vez cuando abra Premium. Después se borra.» Nada de montos, cartera, nombre ni id del navegador.
-- Con la clave pública (anon) solo se puede INSERTAR: nadie puede leer, cambiar ni borrar filas desde la app.
-- Límites: un correo una sola vez (índice único) y como máximo 60 filas nuevas por hora en total (frena el relleno
-- masivo con la clave pública; si se llena, la app dice «No se pudo guardar ahora»). Se borra solo a los 12 meses.
create table if not exists public.premium_interes_correo (
  id      bigint generated always as identity primary key,
  correo  text not null check (char_length(correo) between 6 and 254 and correo ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  plan    text check (plan in ('m', 'y')),
  idioma  text check (char_length(idioma) <= 5),
  moneda  text check (char_length(moneda) <= 5),
  acepta  boolean not null check (acepta),            -- la casilla de consentimiento; sin ella no entra
  creado  timestamptz not null default now()
);
create unique index if not exists premium_interes_correo_unico on public.premium_interes_correo (lower(correo));

alter table public.premium_interes_correo enable row level security;
revoke all on public.premium_interes_correo from anon, authenticated;
grant insert (correo, plan, idioma, moneda, acepta) on public.premium_interes_correo to anon, authenticated;

drop policy if exists "solo insertar con consentimiento" on public.premium_interes_correo;
create policy "solo insertar con consentimiento" on public.premium_interes_correo for insert to anon, authenticated
  with check (acepta is true);

-- Límite global por hora y fecha puesta por el servidor (no se confía en la que mande el navegador)
create or replace function public.premium_interes_correo_limite() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.premium_interes_correo where creado > now() - interval '1 hour') >= 60 then
    raise exception 'limite' using errcode = 'P0001', hint = 'Demasiadas solicitudes; intenta más tarde.';
  end if;
  new.creado := now();
  new.correo := lower(trim(new.correo));
  return new;
end $$;
revoke all on function public.premium_interes_correo_limite() from public;
drop trigger if exists premium_interes_correo_limite on public.premium_interes_correo;
create trigger premium_interes_correo_limite before insert on public.premium_interes_correo
  for each row execute function public.premium_interes_correo_limite();

-- Retención: se borra todo lo que tenga más de 12 meses (y el dueño lo borra antes, apenas envíe el aviso).
create extension if not exists pg_cron;
select cron.unschedule('py-premium-correo-12-meses') where exists (select 1 from cron.job where jobname = 'py-premium-correo-12-meses');
select cron.schedule('py-premium-correo-12-meses', '23 4 * * *', $$delete from public.premium_interes_correo where creado < now() - interval '12 months'$$);

-- Para el dueño (SQL Editor): a quién avisar sin cuenta, y borrar después de avisar (lo promete el texto de la app).
-- select correo, plan, idioma, moneda, creado from public.premium_interes_correo order by creado;
-- delete from public.premium_interes_correo;   -- después de enviar el aviso
