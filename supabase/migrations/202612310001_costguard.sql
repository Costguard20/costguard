-- CostGuard D1 alpha. Apply to a fresh Supabase project as its owner.
begin;
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 70),
  owner_id uuid not null references auth.users(id) on delete restrict unique,
  created_at timestamptz not null default now()
);
create table public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete restrict,
  role text not null check (role in ('owner','editor','viewer')),
  primary key (workspace_id,user_id)
);
create index workspace_members_user_idx on public.workspace_members(user_id,workspace_id);
create table public.workspace_state (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  revision bigint not null default 0 check (revision between 0 and 9007199254740991),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid not null references auth.users(id) on delete restrict
);
create table public.workspace_events (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  revision bigint not null,
  happened_at timestamptz not null default now(),
  actor_id uuid not null references auth.users(id) on delete restrict,
  action text not null check (char_length(action)<=120),
  entity text not null check (char_length(entity)<=200),
  primary key(workspace_id,revision)
);
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_state enable row level security;
alter table public.workspace_events enable row level security;
revoke all on public.workspaces,public.workspace_members,public.workspace_state,public.workspace_events from anon,authenticated,public;
grant select on public.workspaces,public.workspace_members,public.workspace_state,public.workspace_events to authenticated;
create policy members_self on public.workspace_members for select to authenticated using (user_id=(select auth.uid()));
create policy workspace_read on public.workspaces for select to authenticated using (
 exists(select 1 from public.workspace_members m where m.workspace_id=id and m.user_id=(select auth.uid()))
);
create policy state_read on public.workspace_state for select to authenticated using (
 exists(select 1 from public.workspace_members m where m.workspace_id=workspace_state.workspace_id and m.user_id=(select auth.uid()))
);
create policy events_read on public.workspace_events for select to authenticated using (
 exists(select 1 from public.workspace_members m where m.workspace_id=workspace_events.workspace_id and m.user_id=(select auth.uid()))
);
-- D1 storage is a bounded JSON snapshot, not the final normalized accounting model.
-- Validate top-level shape and size; deeper accounting semantics are currently client-side.
create function public.valid_costguard_state(s jsonb) returns boolean
language sql immutable set search_path='' as $$
 select coalesce(jsonb_typeof(s)='object'
 and octet_length(s::text)<=5000000 and s->>'version'='2'
 and char_length(btrim(s->>'org')) between 1 and 70
 and (s->>'asOf') ~ '^\d{4}-\d{2}-\d{2}$'
 and jsonb_typeof(s->'suppliers')='array'
 and jsonb_typeof(s->'contracts')='array'
 and jsonb_typeof(s->'invoices')='array'
 and jsonb_typeof(s->'docs')='array'
 and jsonb_typeof(s->'reviews')='array'
 and jsonb_typeof(s->'audit')='array'
 and jsonb_typeof(s->'rules')='array'
 and jsonb_typeof(s->'issues')='object',false);
$$;
revoke all on function public.valid_costguard_state(jsonb) from public,anon,authenticated;
alter table public.workspace_state add constraint state_shape check(public.valid_costguard_state(data));
-- SECURITY DEFINER APIs: membership/identity are derived server-side, never trusted from payload.
create function public.create_workspace(p_name text,p_state jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); wid uuid;
begin
 if uid is null then raise insufficient_privilege using message='Authentication required'; end if;
 if not public.valid_costguard_state(p_state) or btrim(p_name) is distinct from p_state->>'org' then
   raise exception 'Invalid workspace';
 end if;
 insert into public.workspaces(name,owner_id) values(btrim(p_name),uid) returning id into wid;
 insert into public.workspace_members(workspace_id,user_id,role) values(wid,uid,'owner');
 insert into public.workspace_state(workspace_id,data,updated_by) values(wid,p_state,uid);
 insert into public.workspace_events(workspace_id,revision,actor_id,action,entity) values(wid,0,uid,'Workspace creato','Workspace');
 return wid;
end; $$;
create function public.save_workspace(p_workspace uuid,p_expected bigint,p_state jsonb,p_action text,p_entity text) returns bigint
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); nextrev bigint;
begin
 if uid is null or not exists(select 1 from public.workspace_members m where m.workspace_id=p_workspace and m.user_id=uid and m.role in ('owner','editor')) then
   raise insufficient_privilege using message='Workspace write forbidden';
 end if;
 if p_expected is null or p_expected<0 or not public.valid_costguard_state(p_state) then raise exception 'Invalid snapshot'; end if;
 update public.workspace_state set revision=revision+1,data=p_state,updated_at=now(),updated_by=uid
 where workspace_id=p_workspace and revision=p_expected returning revision into nextrev;
 if nextrev is null then raise exception 'Revision conflict' using errcode='40001'; end if;
 update public.workspaces set name=btrim(p_state->>'org') where id=p_workspace;
 insert into public.workspace_events(workspace_id,revision,actor_id,action,entity)
 values(p_workspace,nextrev,uid,left(coalesce(p_action,'Aggiornamento'),120),left(coalesce(p_entity,''),200));
 return nextrev;
end; $$;
revoke all on function public.create_workspace(text,jsonb),public.save_workspace(uuid,bigint,jsonb,text,text) from public,anon,authenticated;
grant execute on function public.create_workspace(text,jsonb),public.save_workspace(uuid,bigint,jsonb,text,text) to authenticated;
-- Bucket private; no public links, no update/overwrite/delete via client.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('costguard-documents','costguard-documents',false,10485760,array['application/pdf','application/xml','text/xml','text/csv','image/jpeg','image/png']);
create policy costguard_document_read on storage.objects for select to authenticated using (
 bucket_id='costguard-documents' and exists(
 select 1 from public.workspace_members m
 where m.workspace_id::text=(storage.foldername(name))[1] and m.user_id=(select auth.uid()))
);
create policy costguard_document_insert on storage.objects for insert to authenticated with check (
 bucket_id='costguard-documents' and cardinality(storage.foldername(name))=1
 and exists(select 1 from public.workspace_members m
 where m.workspace_id::text=(storage.foldername(name))[1] and m.user_id=(select auth.uid()) and m.role in ('owner','editor'))
);
commit;
