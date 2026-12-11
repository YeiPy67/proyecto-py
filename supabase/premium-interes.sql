-- SEED — «Avísame cuando abra» (Premium).
-- Pegar COMPLETO en Supabase → SQL Editor → Run. Se puede correr varias veces.
--
-- Todavía no se cobra Premium. Quien toca «Quiero Premium» y luego «Avísame cuando abra» queda anotado aquí
-- SOLO si tiene sesión (sin cuenta se guarda únicamente en su navegador). Sirve para avisar a esas personas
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
