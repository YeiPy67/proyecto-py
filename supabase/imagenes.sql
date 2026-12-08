-- SEED — Imágenes en los chats y reacciones con cualquier emoji.
-- Pegar en Supabase → SQL Editor → Run (después de social.sql y mensajes.sql). Se puede correr varias veces.
-- Crea un bucket PRIVADO "chat-imagenes": cada imagen vive en <quien envía>/<quien recibe>/<hora>.webp
-- y solo la pueden ver esas dos personas (con un enlace firmado que dura 1 hora). La app ya achica la imagen
-- a 1280 px y máximo 900 KB antes de subirla; aquí se pone el tope duro de 1 MB y solo webp/jpeg.

-- =====================================================================
-- 1) Bucket privado
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat-imagenes', 'chat-imagenes', false, 1048576, array['image/webp', 'image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- ¿La carpeta es un id de usuario válido? (para no romper con rutas raras)
create or replace function private.chat_img_carpeta(n text, i int) returns uuid
language sql immutable set search_path = '' as $$
  select case when (storage.foldername(n))[i] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              then ((storage.foldername(n))[i])::uuid end
$$;
revoke all on function private.chat_img_carpeta(text, int) from public, anon;
grant execute on function private.chat_img_carpeta(text, int) to authenticated;

drop policy if exists "chat-imagenes subir" on storage.objects;
drop policy if exists "chat-imagenes ver" on storage.objects;
drop policy if exists "chat-imagenes borrar" on storage.objects;

-- Subes solo a tu carpeta y solo para un amigo con quien no haya bloqueo.
create policy "chat-imagenes subir" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'chat-imagenes'
    and private.chat_img_carpeta(name, 1) = (select auth.uid())
    and private.chat_img_carpeta(name, 2) is not null
    and private.social_es_amigo(private.chat_img_carpeta(name, 2))
    and not private.social_hay_bloqueo((select auth.uid()), private.chat_img_carpeta(name, 2))
  );
-- La ven solo quien la envió y quien la recibió.
create policy "chat-imagenes ver" on storage.objects for select to authenticated
  using (
    bucket_id = 'chat-imagenes'
    and (select auth.uid()) in (private.chat_img_carpeta(name, 1), private.chat_img_carpeta(name, 2))
  );
-- Borras las que tú enviaste.
create policy "chat-imagenes borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'chat-imagenes' and private.chat_img_carpeta(name, 1) = (select auth.uid()));

-- =====================================================================
-- 2) Mensajes: aceptar el adjunto {t:"img", path, w, h}
--    La ruta tiene que ser la de esta conversación (de/a), así nadie adjunta la imagen de otro chat.
-- =====================================================================
alter table public.social_mensajes drop constraint if exists social_mensajes_adjunto;
alter table public.social_mensajes add constraint social_mensajes_adjunto check (adjunto is null or coalesce(
  jsonb_typeof(adjunto) = 'object' and pg_column_size(adjunto) < 1200
  and adjunto->>'t' in ('post', 'news', 'asset', 'img', 'sim', 'date', 'ins', 'iap')
  and (adjunto->>'t' <> 'img' or (
        (adjunto->>'path') like (de::text || '/' || a::text || '/%')
        and (adjunto->>'path') ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9]{10,16}\.(webp|jpg)$'
        and coalesce((adjunto->>'w')::int, 0) between 1 and 4096
        and coalesce((adjunto->>'h')::int, 0) between 1 and 4096)), false));

-- =====================================================================
-- 3) Reacciones: además de las 6 de siempre, cualquier emoji del selector (máximo 16 caracteres, sin letras ni números)
-- =====================================================================
alter table public.social_likes drop constraint if exists social_likes_emoji;
alter table public.social_likes add constraint social_likes_emoji check (
  emoji in ('util', 'fuego', 'aplauso', 'ups', 'abrazo', 'cerebro')
  or (char_length(emoji) between 1 and 16 and emoji !~ '[[:alnum:][:space:]<>"''&]'));
