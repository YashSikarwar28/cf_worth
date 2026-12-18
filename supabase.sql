-- Run once in the Supabase SQL editor for the dedicated CFWorth project.
begin;
create table if not exists public.cf_profiles (
 handle text primary key, worth integer not null, data jsonb not null
);
create index if not exists cf_rank on public.cf_profiles(worth desc,handle);
create table if not exists public.cf_queue(
 id integer primary key check(id=1), available timestamptz not null
);
insert into public.cf_queue values(1,now()) on conflict do nothing;
alter table public.cf_profiles enable row level security;
alter table public.cf_queue enable row level security;
revoke all on public.cf_profiles, public.cf_queue from anon, authenticated, public;
grant select,insert,update on public.cf_profiles,public.cf_queue to service_role;
create or replace function public.cf_slot() returns integer language plpgsql
security invoker set search_path = '' as $$
declare t timestamptz;
begin
 select available into strict t from public.cf_queue where id=1 for update;
 if t>clock_timestamp() then
 return greatest(1,ceil(extract(epoch from t-clock_timestamp())*1000)::integer);
 end if;
 update public.cf_queue set available=clock_timestamp()+interval '2200 milliseconds' where id=1;
 return 0;
end;
$$;
revoke all on function public.cf_slot() from public,anon,authenticated;
grant execute on function public.cf_slot() to service_role;
commit;

-- Replace the placeholder below with the SHA-256 digest of a random
-- 32-byte server token before provisioning. Never commit the token.
begin;
create schema if not exists cf_private;
revoke all on schema cf_private from public, anon, authenticated;
create table if not exists cf_private.auth (id boolean primary key check(id), digest text not null);
revoke all on cf_private.auth from public, anon, authenticated;
insert into cf_private.auth values(true,'TOKEN_SHA256') on conflict(id) do update set digest=excluded.digest;
create or replace function public.cf_access(op text, k text default null, payload jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 token text := current_setting('request.headers',true)::jsonb->>'x-cf-token';
 result jsonb;
begin
 if token is null or not exists(select 1 from cf_private.auth where digest=encode(sha256(convert_to(token,'UTF8')),'hex')) then
  raise insufficient_privilege using message='Access denied';
 end if;
 case op
 when 'get' then select data into result from public.cf_profiles where handle=k;
 when 'put' then
 insert into public.cf_profiles(handle,worth,data) values(lower(payload->>'handle'),(payload->>'worth')::integer,payload)
 on conflict(handle) do update set worth=excluded.worth,data=excluded.data
 where (cf_profiles.data->>'updated')::bigint <= (excluded.data->>'updated')::bigint;
 result:='true';
 when 'top' then
 select coalesce(jsonb_agg(jsonb_build_object('handle',data->>'handle','avatar',data->>'avatar','worth',worth) order by worth desc,handle),'[]'::jsonb) into result
 from (select * from public.cf_profiles order by worth desc,handle limit 50) t;
 when 'positions' then
 select jsonb_build_object(
   'total', (select count(*) from public.cf_profiles),
   'ranks', coalesce(jsonb_object_agg(handle, position), '{}'::jsonb)
 ) into result
 from (
   select handle, row_number() over (order by worth desc, handle) as position
   from public.cf_profiles
 ) ranked
 where handle = 'tourist' or handle = any(string_to_array(k, ','));
 when 'slot' then result:=to_jsonb(public.cf_slot());
 else raise exception 'Unknown operation';
 end case;
 return result;
end;
$$;
revoke all on function public.cf_access(text,text,jsonb) from public,authenticated;
grant execute on function public.cf_access(text,text,jsonb) to anon;
commit;
