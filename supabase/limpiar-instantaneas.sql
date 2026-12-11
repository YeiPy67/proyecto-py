-- SEED — Limpieza de instantáneas (pegar después de comunidad2.sql). Se puede pegar más de una vez.
-- Supabase solo borra archivos por su API (no con SQL), y para borrar pide permiso de "ver" y de "borrar".
-- Por eso la app hace la limpieza sola:
--   • 1 a 1: quien la recibe la borra apenas la abre (antes de marcarla vista).
--   • Quien la envía borra las suyas viejas al abrir la app: 7 días las de 1 a 1 (si nunca se abrieron), 2 días las de grupos.
-- Así nadie puede volver a pedir una foto ya vista: el archivo deja de existir.

-- Quien envía puede ver (listar) sus propias instantáneas, para poder borrarlas.
drop policy if exists "chat-instantanea mias" on storage.objects;
create policy "chat-instantanea mias" on storage.objects for select to authenticated
  using (
    bucket_id = 'chat-imagenes' and (
      ((storage.foldername(name))[1] = 'snap'  and private.chat_img_carpeta(name, 2) = (select auth.uid()))
      or ((storage.foldername(name))[1] = 'snapg' and private.chat_img_carpeta(name, 3) = (select auth.uid()))));

-- Quien la recibe (1 a 1) puede borrarla.
drop policy if exists "chat-instantanea borrar recibida" on storage.objects;
create policy "chat-instantanea borrar recibida" on storage.objects for delete to authenticated
  using (bucket_id = 'chat-imagenes' and (storage.foldername(name))[1] = 'snap'
         and private.chat_img_carpeta(name, 3) = (select auth.uid()));
