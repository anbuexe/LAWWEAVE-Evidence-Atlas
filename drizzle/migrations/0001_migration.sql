
create policy "evidence read by members" on storage.objects for select to authenticated
  using (bucket_id = 'evidence' and public.is_ws_member(((storage.foldername(name))[1])::uuid));
create policy "evidence upload by editors" on storage.objects for insert to authenticated
  with check (bucket_id = 'evidence' and public.ws_has_role(((storage.foldername(name))[1])::uuid, array['owner','admin','analyst']::public.ws_role[]));
-- no update/delete policies: original evidence is immutable
drop function public.record_integrity(uuid, boolean);
