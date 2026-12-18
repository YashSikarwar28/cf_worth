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
