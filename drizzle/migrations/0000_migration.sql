
-- ========== ENUMS ==========
create type public.ws_role as enum ('owner','admin','analyst','reviewer','legal_approver','viewer');
create type public.finding_stage as enum ('draft','automated_analysis','analyst_review','independent_review','legal_approval','verified','rejected','archived');
create type public.finding_class as enum ('confirmed_textual_inconsistency','potential_conflict','unresolved_interpretation');
create type public.verif_status as enum ('unverified','verified','disputed');

-- ========== WORKSPACES ==========
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
create table public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null,
  role public.ws_role not null,
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);
grant select on public.workspaces to authenticated;
grant select on public.workspace_members to authenticated;
grant all on public.workspaces, public.workspace_members to service_role;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;

create or replace function public.is_ws_member(_ws uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.workspace_members where workspace_id=_ws and user_id=auth.uid())
$$;
create or replace function public.ws_has_role(_ws uuid, _roles public.ws_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.workspace_members where workspace_id=_ws and user_id=auth.uid() and role = any(_roles))
$$;
revoke execute on function public.is_ws_member(uuid) from public, anon;
revoke execute on function public.ws_has_role(uuid, public.ws_role[]) from public, anon;
grant execute on function public.is_ws_member(uuid), public.ws_has_role(uuid, public.ws_role[]) to authenticated, service_role;

create policy "members read workspace" on public.workspaces for select to authenticated using (public.is_ws_member(id));
create policy "members read membership" on public.workspace_members for select to authenticated using (public.is_ws_member(workspace_id));

-- ========== AUDIT ==========
create table public.audit_events (
  id bigint generated always as identity primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  actor uuid,
  action text not null,
  entity_type text not null,
  entity_id text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index on public.audit_events (workspace_id, created_at desc);
grant select on public.audit_events to authenticated;
grant all on public.audit_events to service_role;
alter table public.audit_events enable row level security;
create policy "members read audit" on public.audit_events for select to authenticated using (public.is_ws_member(workspace_id));

create or replace function public.audit_row() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if tg_op = 'DELETE' then r := old; else r := new; end if;
  insert into public.audit_events(workspace_id, actor, action, entity_type, entity_id, meta)
  values (r.workspace_id, auth.uid(), lower(tg_op), tg_table_name, r.id::text,
    case when tg_op='UPDATE' then jsonb_build_object('changed', (select jsonb_agg(key) from jsonb_each(to_jsonb(new)) e where e.value is distinct from to_jsonb(old)->e.key)) else '{}'::jsonb end);
  return r;
end $$;

create or replace function public.log_event(_ws uuid, _action text, _entity_type text, _entity_id text, _meta jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_ws_member(_ws) then raise exception 'not a member'; end if;
  if _action not in ('view','download','export','integrity_check') then raise exception 'action not allowed'; end if;
  insert into public.audit_events(workspace_id, actor, action, entity_type, entity_id, meta) values (_ws, auth.uid(), _action, _entity_type, _entity_id, coalesce(_meta,'{}'::jsonb));
end $$;
revoke execute on function public.log_event(uuid,text,text,text,jsonb) from public, anon;
grant execute on function public.log_event(uuid,text,text,text,jsonb) to authenticated;

create trigger audit_members after insert or update or delete on public.workspace_members for each row execute function public.audit_row();

-- create workspace RPC
create or replace function public.create_workspace(_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare _id uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if char_length(trim(_name)) < 2 or char_length(_name) > 120 then raise exception 'invalid name'; end if;
  insert into public.workspaces(name, created_by) values (trim(_name), auth.uid()) returning id into _id;
  insert into public.workspace_members(workspace_id, user_id, role) values (_id, auth.uid(), 'owner');
  return _id;
end $$;
revoke execute on function public.create_workspace(text) from public, anon;
grant execute on function public.create_workspace(text) to authenticated;

create or replace function public.list_members(_ws uuid)
returns table(user_id uuid, email text, role public.ws_role, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_ws_member(_ws) then raise exception 'not a member'; end if;
  return query select m.user_id, u.email::text, m.role, m.created_at from public.workspace_members m join auth.users u on u.id=m.user_id where m.workspace_id=_ws order by m.created_at;
end $$;
revoke execute on function public.list_members(uuid) from public, anon;
grant execute on function public.list_members(uuid) to authenticated;

create or replace function public.set_member(_ws uuid, _email text, _role public.ws_role) returns void
language plpgsql security definer set search_path = public as $$
declare _uid uuid;
begin
  if not public.ws_has_role(_ws, array['owner','admin']::public.ws_role[]) then raise exception 'only owners and admins can manage members'; end if;
  if _role = 'owner' and not public.ws_has_role(_ws, array['owner']::public.ws_role[]) then raise exception 'only owners can grant owner'; end if;
  select id into _uid from auth.users where lower(email)=lower(trim(_email));
  if _uid is null then raise exception 'no account with that email — they must sign up first'; end if;
  if _uid = auth.uid() then raise exception 'you cannot change your own role'; end if;
  insert into public.workspace_members(workspace_id, user_id, role) values (_ws, _uid, _role)
  on conflict (workspace_id, user_id) do update set role = excluded.role;
end $$;
create or replace function public.remove_member(_ws uuid, _user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.ws_has_role(_ws, array['owner','admin']::public.ws_role[]) then raise exception 'not allowed'; end if;
  if _user = auth.uid() then raise exception 'you cannot remove yourself'; end if;
  if exists(select 1 from public.workspace_members where workspace_id=_ws and user_id=_user and role='owner') and not public.ws_has_role(_ws, array['owner']::public.ws_role[]) then raise exception 'only owners can remove owners'; end if;
  delete from public.workspace_members where workspace_id=_ws and user_id=_user;
end $$;
revoke execute on function public.set_member(uuid,text,public.ws_role), public.remove_member(uuid,uuid) from public, anon;
grant execute on function public.set_member(uuid,text,public.ws_role), public.remove_member(uuid,uuid) to authenticated;

-- ========== CONTENT TABLES ==========
create table public.jurisdictions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  code text not null check (char_length(code) between 1 and 12),
  created_at timestamptz not null default now(),
  unique (workspace_id, code)
);
create table public.authorities (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  jurisdiction_id uuid not null references public.jurisdictions(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  official_url text check (official_url is null or official_url ~ '^https://'),
  created_at timestamptz not null default now()
);
create table public.sources (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  jurisdiction_id uuid not null references public.jurisdictions(id),
  authority_id uuid references public.authorities(id),
  title text not null check (char_length(title) between 1 and 300),
  source_type text not null default 'regulation',
  official_publication boolean not null default false,
  publication_date date,
  effective_date date,
  provenance text check (char_length(provenance) <= 2000),
  source_url text check (source_url is null or source_url ~ '^https://'),
  verification_status public.verif_status not null default 'unverified',
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
create table public.source_versions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  source_id uuid not null references public.sources(id) on delete cascade,
  version_no int not null,
  storage_path text not null,
  file_name text not null,
  mime_type text,
  size_bytes bigint not null,
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  effective_date date,
  extracted_text text,
  extraction_meta jsonb not null default '{}'::jsonb,
  integrity_checked_at timestamptz,
  integrity_ok boolean,
  uploaded_by uuid not null default auth.uid(),
  uploaded_at timestamptz not null default now(),
  unique (source_id, version_no)
);
create table public.obligations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  source_id uuid not null references public.sources(id) on delete cascade,
  source_version_id uuid references public.source_versions(id),
  title text not null check (char_length(title) between 1 and 300),
  clause_ref text check (char_length(clause_ref) <= 120),
  excerpt text not null check (char_length(excerpt) between 1 and 5000),
  subject text not null check (char_length(subject) between 1 and 80),
  business_process text check (char_length(business_process) <= 120),
  effective_from date,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
create table public.relationships (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  from_obligation uuid not null references public.obligations(id) on delete cascade,
  to_obligation uuid not null references public.obligations(id) on delete cascade,
  kind text not null check (kind in ('depends_on','implements','supersedes','potential_conflict','references')),
  basis_excerpt text check (char_length(basis_excerpt) <= 5000),
  status public.verif_status not null default 'unverified',
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  check (from_obligation <> to_obligation)
);
create sequence public.finding_seq;
create table public.findings (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  code text not null default ('LFX-' || lpad(nextval('public.finding_seq')::text, 5, '0')),
  classification public.finding_class not null,
  obligation_a uuid not null references public.obligations(id),
  obligation_b uuid not null references public.obligations(id),
  explanation text not null check (char_length(explanation) between 1 and 5000),
  reasoning text check (char_length(reasoning) <= 5000),
  confidence text not null default 'low' check (confidence in ('low','medium','high')),
  missing_evidence text[] not null default '{}',
  alternative_interpretations text[] not null default '{}',
  origin text not null default 'human' check (origin in ('human','deterministic','ai')),
  stage public.finding_stage not null default 'draft',
  assigned_to uuid,
  verified_by uuid,
  verified_at timestamptz,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  check (obligation_a <> obligation_b)
);
create table public.review_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  finding_id uuid not null references public.findings(id) on delete cascade,
  actor uuid not null default auth.uid(),
  kind text not null check (kind in ('transition','comment','disagreement')),
  from_stage public.finding_stage,
  to_stage public.finding_stage,
  body text check (char_length(body) <= 5000),
  coi_declared boolean,
  created_at timestamptz not null default now()
);

grant select, insert, update, delete on public.jurisdictions, public.authorities, public.sources, public.obligations, public.relationships to authenticated;
grant select, insert on public.source_versions, public.review_events to authenticated;
grant select, insert, update on public.findings to authenticated;
grant usage on sequence public.finding_seq to authenticated;
grant all on public.jurisdictions, public.authorities, public.sources, public.source_versions, public.obligations, public.relationships, public.findings, public.review_events to service_role;

alter table public.jurisdictions enable row level security;
alter table public.authorities enable row level security;
alter table public.sources enable row level security;
alter table public.source_versions enable row level security;
alter table public.obligations enable row level security;
alter table public.relationships enable row level security;
alter table public.findings enable row level security;
alter table public.review_events enable row level security;

-- read: members; write: owner/admin/analyst; delete: owner/admin
do $$ declare t text; begin
  foreach t in array array['jurisdictions','authorities','sources','obligations','relationships'] loop
    execute format('create policy "members read" on public.%I for select to authenticated using (public.is_ws_member(workspace_id))', t);
    execute format($p$create policy "editors insert" on public.%I for insert to authenticated with check (public.ws_has_role(workspace_id, array['owner','admin','analyst']::public.ws_role[]))$p$, t);
    execute format($p$create policy "editors update" on public.%I for update to authenticated using (public.ws_has_role(workspace_id, array['owner','admin','analyst']::public.ws_role[])) with check (public.ws_has_role(workspace_id, array['owner','admin','analyst']::public.ws_role[]))$p$, t);
    execute format($p$create policy "admins delete" on public.%I for delete to authenticated using (public.ws_has_role(workspace_id, array['owner','admin']::public.ws_role[]))$p$, t);
    execute format('create trigger audit_%s after insert or update or delete on public.%I for each row execute function public.audit_row()', t, t);
  end loop;
end $$;

create policy "members read" on public.source_versions for select to authenticated using (public.is_ws_member(workspace_id));
create policy "editors insert" on public.source_versions for insert to authenticated with check (public.ws_has_role(workspace_id, array['owner','admin','analyst']::public.ws_role[]) and uploaded_by = auth.uid());
create trigger audit_source_versions after insert or update on public.source_versions for each row execute function public.audit_row();

create policy "members read" on public.findings for select to authenticated using (public.is_ws_member(workspace_id));
create policy "editors insert" on public.findings for insert to authenticated with check (public.ws_has_role(workspace_id, array['owner','admin','analyst']::public.ws_role[]));
create policy "editors update" on public.findings for update to authenticated using (public.ws_has_role(workspace_id, array['owner','admin','analyst']::public.ws_role[])) with check (public.ws_has_role(workspace_id, array['owner','admin','analyst']::public.ws_role[]));
create trigger audit_findings after insert or update on public.findings for each row execute function public.audit_row();

create policy "members read" on public.review_events for select to authenticated using (public.is_ws_member(workspace_id));
create policy "members comment" on public.review_events for insert to authenticated with check (
  public.is_ws_member(workspace_id) and actor = auth.uid() and kind in ('comment','disagreement') and from_stage is null and to_stage is null
  and exists(select 1 from public.findings f where f.id = finding_id and f.workspace_id = review_events.workspace_id));

-- ========== INTEGRITY TRIGGERS ==========
create or replace function public.guard_source_version() returns trigger
language plpgsql security definer set search_path = public as $$
declare s record;
begin
  select workspace_id into s from public.sources where id = new.source_id;
  if s.workspace_id is distinct from new.workspace_id then raise exception 'source not in workspace'; end if;
  if split_part(new.storage_path,'/',1) <> new.workspace_id::text then raise exception 'storage path must be inside workspace folder'; end if;
  select coalesce(max(version_no),0)+1 into new.version_no from public.source_versions where source_id = new.source_id;
  new.uploaded_at := now(); new.integrity_checked_at := null; new.integrity_ok := null;
  return new;
end $$;
create trigger guard_source_version before insert on public.source_versions for each row execute function public.guard_source_version();

-- obligations/relationships/findings must reference same-workspace rows
create or replace function public.guard_same_ws() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'obligations' then
    if not exists(select 1 from public.sources where id=new.source_id and workspace_id=new.workspace_id) then raise exception 'cross-workspace reference'; end if;
    if new.source_version_id is not null and not exists(select 1 from public.source_versions where id=new.source_version_id and source_id=new.source_id) then raise exception 'version not of source'; end if;
  elsif tg_table_name = 'relationships' then
    if (select count(*) from public.obligations where id in (new.from_obligation,new.to_obligation) and workspace_id=new.workspace_id) <> 2 then raise exception 'cross-workspace reference'; end if;
  elsif tg_table_name = 'findings' then
    if (select count(*) from public.obligations where id in (new.obligation_a,new.obligation_b) and workspace_id=new.workspace_id) <> 2 then raise exception 'cross-workspace reference'; end if;
  elsif tg_table_name = 'sources' then
    if not exists(select 1 from public.jurisdictions where id=new.jurisdiction_id and workspace_id=new.workspace_id) then raise exception 'cross-workspace reference'; end if;
    if new.authority_id is not null and not exists(select 1 from public.authorities where id=new.authority_id and workspace_id=new.workspace_id) then raise exception 'cross-workspace reference'; end if;
  elsif tg_table_name = 'authorities' then
    if not exists(select 1 from public.jurisdictions where id=new.jurisdiction_id and workspace_id=new.workspace_id) then raise exception 'cross-workspace reference'; end if;
  end if;
  if tg_op = 'UPDATE' and new.workspace_id <> old.workspace_id then raise exception 'workspace cannot change'; end if;
  return new;
end $$;
create trigger same_ws before insert or update on public.obligations for each row execute function public.guard_same_ws();
create trigger same_ws before insert or update on public.relationships for each row execute function public.guard_same_ws();
create trigger same_ws before insert or update on public.findings for each row execute function public.guard_same_ws();
create trigger same_ws before insert or update on public.sources for each row execute function public.guard_same_ws();
create trigger same_ws before insert or update on public.authorities for each row execute function public.guard_same_ws();

-- relationship verification only by reviewer roles
create or replace function public.guard_relationship() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op='INSERT' then new.status := 'unverified'; new.reviewed_by := null; new.reviewed_at := null; new.created_by := auth.uid(); return new; end if;
  if new.status is distinct from old.status then
    if not public.ws_has_role(new.workspace_id, array['owner','reviewer','legal_approver']::public.ws_role[]) then raise exception 'only reviewers can change verification status'; end if;
    if old.created_by = auth.uid() then raise exception 'creator cannot verify their own relationship'; end if;
    new.reviewed_by := auth.uid(); new.reviewed_at := now();
  else new.reviewed_by := old.reviewed_by; new.reviewed_at := old.reviewed_at; end if;
  new.created_by := old.created_by;
  return new;
end $$;
create trigger guard_relationship before insert or update on public.relationships for each row execute function public.guard_relationship();
-- reviewers need update permission for relationships status
create policy "reviewers update status" on public.relationships for update to authenticated using (public.ws_has_role(workspace_id, array['reviewer','legal_approver']::public.ws_role[])) with check (public.ws_has_role(workspace_id, array['reviewer','legal_approver']::public.ws_role[]));

-- sources: verification status only by reviewers
create or replace function public.guard_source() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op='INSERT' then new.verification_status := 'unverified'; new.created_by := auth.uid(); return new; end if;
  if new.verification_status is distinct from old.verification_status and current_setting('lexforge.rpc', true) is distinct from 'on' then raise exception 'use the source review action'; end if;
  new.created_by := old.created_by;
  return new;
end $$;
create trigger guard_source before insert or update on public.sources for each row execute function public.guard_source();

create or replace function public.set_source_verification(_source uuid, _status public.verif_status) returns void
language plpgsql security definer set search_path = public as $$
declare s record;
begin
  select * into s from public.sources where id=_source;
  if s is null or not public.ws_has_role(s.workspace_id, array['owner','reviewer','legal_approver']::public.ws_role[]) then raise exception 'only reviewers can set source verification'; end if;
  if not exists(select 1 from public.source_versions where source_id=_source) then raise exception 'upload an original document before verifying'; end if;
  perform set_config('lexforge.rpc','on',true);
  update public.sources set verification_status=_status where id=_source;
end $$;
revoke execute on function public.set_source_verification(uuid, public.verif_status) from public, anon;
grant execute on function public.set_source_verification(uuid, public.verif_status) to authenticated;

-- findings: stage/verification only through transition RPC
create or replace function public.guard_finding() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op='INSERT' then
    new.stage := 'draft'; new.verified_by := null; new.verified_at := null; new.created_by := auth.uid();
    if new.origin = 'ai' then raise exception 'AI findings are created by the server'; end if;
    return new;
  end if;
  if current_setting('lexforge.rpc', true) is distinct from 'on' then
    if new.stage is distinct from old.stage or new.verified_by is distinct from old.verified_by or new.verified_at is distinct from old.verified_at
       or new.created_by is distinct from old.created_by or new.origin is distinct from old.origin or new.code is distinct from old.code then
      raise exception 'stage changes must go through the review workflow';
    end if;
    if old.stage not in ('draft','analyst_review') then raise exception 'finding is locked at this stage'; end if;
  end if;
  return new;
end $$;
create trigger guard_finding before insert or update on public.findings for each row execute function public.guard_finding();

create or replace function public.transition_finding(_finding uuid, _to public.finding_stage, _comment text, _coi boolean default false)
returns void language plpgsql security definer set search_path = public as $$
declare f record; ok boolean := false; last_reviewer uuid;
begin
  select * into f from public.findings where id=_finding for update;
  if f is null or not public.is_ws_member(f.workspace_id) then raise exception 'finding not found'; end if;
  if char_length(coalesce(_comment,'')) > 5000 then raise exception 'comment too long'; end if;

  if f.stage='draft' and _to in ('automated_analysis','analyst_review') then ok := public.ws_has_role(f.workspace_id, array['owner','admin','analyst']::public.ws_role[]);
  elsif f.stage='automated_analysis' and _to in ('analyst_review','rejected') then ok := public.ws_has_role(f.workspace_id, array['owner','admin','analyst']::public.ws_role[]);
  elsif f.stage='analyst_review' and _to in ('independent_review','rejected') then ok := public.ws_has_role(f.workspace_id, array['owner','admin','analyst']::public.ws_role[]);
  elsif f.stage='independent_review' and _to in ('legal_approval','analyst_review','rejected') then
    ok := public.ws_has_role(f.workspace_id, array['owner','reviewer']::public.ws_role[]);
    if ok and f.created_by = auth.uid() then raise exception 'independent reviewer must not be the finding author'; end if;
    if ok and not coalesce(_coi,false) then raise exception 'declare that you have no conflict of interest'; end if;
  elsif f.stage='legal_approval' and _to in ('verified','rejected','independent_review') then
    ok := public.ws_has_role(f.workspace_id, array['owner','legal_approver']::public.ws_role[]);
    if ok and f.created_by = auth.uid() then raise exception 'legal approver must not be the finding author'; end if;
    select actor into last_reviewer from public.review_events where finding_id=f.id and kind='transition' and from_stage='independent_review' order by created_at desc limit 1;
    if ok and _to='verified' and last_reviewer = auth.uid() then raise exception 'legal approver must differ from the independent reviewer'; end if;
    if ok and not coalesce(_coi,false) then raise exception 'declare that you have no conflict of interest'; end if;
  elsif f.stage in ('verified','rejected') and _to='archived' then ok := public.ws_has_role(f.workspace_id, array['owner','admin']::public.ws_role[]);
  elsif f.stage='draft' and _to='archived' then ok := public.ws_has_role(f.workspace_id, array['owner','admin','analyst']::public.ws_role[]);
  end if;
  if not ok then raise exception 'transition % → % not permitted for your role', f.stage, _to; end if;

  perform set_config('lexforge.rpc','on',true);
  update public.findings set stage=_to,
    verified_by = case when _to='verified' then auth.uid() else verified_by end,
    verified_at = case when _to='verified' then now() else verified_at end
  where id=f.id;
  insert into public.review_events(workspace_id, finding_id, actor, kind, from_stage, to_stage, body, coi_declared)
  values (f.workspace_id, f.id, auth.uid(), 'transition', f.stage, _to, nullif(trim(_comment),''), _coi);
end $$;
revoke execute on function public.transition_finding(uuid, public.finding_stage, text, boolean) from public, anon;
grant execute on function public.transition_finding(uuid, public.finding_stage, text, boolean) to authenticated;

-- integrity result recorded by server after re-hashing
create or replace function public.record_integrity(_version uuid, _ok boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v record;
begin
  select * into v from public.source_versions where id=_version;
  if v is null or not public.is_ws_member(v.workspace_id) then raise exception 'not found'; end if;
  update public.source_versions set integrity_checked_at=now(), integrity_ok=_ok where id=_version;
end $$;
revoke execute on function public.record_integrity(uuid, boolean) from public, anon, authenticated;
grant execute on function public.record_integrity(uuid, boolean) to service_role;
