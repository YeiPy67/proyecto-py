
-- =====================================================================
-- 4) Marca de bot en el perfil: mostrar.bot = true SOLO si la cuenta está en private.bots.
--    Lo pone la base (nadie puede marcarse ni desmarcarse desde la app). La app muestra "Perfil de prueba".
-- =====================================================================
create or replace function private.bots_marca() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_typeof(new.mostrar) = 'object' then
    if exists (select 1 from private.bots b where b.user_id = new.user_id) then
      new.mostrar := new.mostrar || '{"bot":true}'::jsonb;
    else
      new.mostrar := new.mostrar - 'bot';
    end if;
  end if;
  return new;
end $$;
revoke all on function private.bots_marca() from public, anon, authenticated;
drop trigger if exists bots_marca on public.social_perfiles;
create trigger bots_marca before insert or update on public.social_perfiles
  for each row execute function private.bots_marca();
