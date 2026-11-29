create type public.app_role as enum ('host');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can read own roles" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.host_emails (
  email text primary key,
  created_at timestamptz not null default now()
);
grant select, insert, delete on public.host_emails to authenticated;
grant all on public.host_emails to service_role;
alter table public.host_emails enable row level security;
create policy "Hosts manage host emails" on public.host_emails for all to authenticated
  using ((select public.has_role((select auth.uid()), 'host')))
  with check ((select public.has_role((select auth.uid()), 'host')));

create or replace function public.assign_host_role_on_signup()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    if exists (select 1 from public.host_emails where lower(email) = lower(new.email)) then
      insert into public.user_roles (user_id, role) values (new.id, 'host') on conflict do nothing;
    end if;
  exception when others then
    null;
  end;
  return new;
end $$;
revoke execute on function public.assign_host_role_on_signup() from public, anon, authenticated;
create trigger on_auth_user_created_assign_host
  after insert on auth.users
  for each row execute function public.assign_host_role_on_signup();

create or replace function public.sync_host_email()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.user_roles (user_id, role)
      select u.id, 'host' from auth.users u where lower(u.email) = lower(new.email)
      on conflict do nothing;
    return new;
  else
    delete from public.user_roles r using auth.users u
      where r.user_id = u.id and r.role = 'host' and lower(u.email) = lower(old.email);
    return old;
  end if;
end $$;
revoke execute on function public.sync_host_email() from public, anon, authenticated;
create trigger host_emails_sync after insert or delete on public.host_emails
  for each row execute function public.sync_host_email();

create table public.events (
  id uuid primary key default gen_random_uuid(),
  year integer not null unique,
  event_date date not null,
  timezone text not null default 'America/New_York',
  arrival_time time,
  end_time time,
  address text,
  parking_notes text,
  welcome_message text,
  thank_you_message text,
  rsvp_deadline date,
  playlist_url text,
  show_trivia boolean not null default true,
  show_playlist boolean not null default true,
  show_countdown boolean not null default true,
  trivia_time text,
  trivia_format text,
  trivia_categories text,
  trivia_rules text,
  invite_code_hash text,
  logo_path text,
  trophy_path text,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index events_one_active_idx on public.events (is_active) where is_active;
grant select, insert, update, delete on public.events to authenticated;
grant all on public.events to service_role;
alter table public.events enable row level security;
create policy "Hosts manage events" on public.events for all to authenticated
  using ((select public.has_role((select auth.uid()), 'host')))
  with check ((select public.has_role((select auth.uid()), 'host')));

create table public.households (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  household_name text not null,
  contact_name text not null,
  status text not null check (status in ('attending', 'tentative', 'declined')),
  adults integer not null default 0 check (adults >= 0 and adults <= 50),
  children integer not null default 0 check (children >= 0 and children <= 50),
  email text,
  private_note text,
  edit_token_hash text,
  token_revoked boolean not null default false,
  submission_key uuid unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index households_event_id_idx on public.households (event_id, created_at);
create index households_edit_token_hash_idx on public.households (edit_token_hash);
grant select, insert, update, delete on public.households to authenticated;
grant all on public.households to service_role;
alter table public.households enable row level security;
create policy "Hosts manage households" on public.households for all to authenticated
  using ((select public.has_role((select auth.uid()), 'host')))
  with check ((select public.has_role((select auth.uid()), 'host')));

create table public.dishes (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  household_id uuid not null references public.households(id) on delete cascade,
  category text not null check (category in ('appetizer', 'dessert')),
  name text not null,
  normalized_name text not null,
  quantity text,
  tags text[] not null default '{}',
  note text,
  duplicate_confirmed boolean not null default false,
  submission_key uuid unique,
  created_at timestamptz not null default now()
);
create index dishes_event_id_idx on public.dishes (event_id, category, normalized_name);
create index dishes_household_id_idx on public.dishes (household_id);
grant select, insert, update, delete on public.dishes to authenticated;
grant all on public.dishes to service_role;
alter table public.dishes enable row level security;
create policy "Hosts manage dishes" on public.dishes for all to authenticated
  using ((select public.has_role((select auth.uid()), 'host')))
  with check ((select public.has_role((select auth.uid()), 'host')));

create table public.song_requests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  household_id uuid not null references public.households(id) on delete cascade,
  song text not null,
  artist text,
  normalized_key text not null,
  created_at timestamptz not null default now(),
  unique (event_id, normalized_key)
);
create index song_requests_household_id_idx on public.song_requests (household_id);
grant select, insert, update, delete on public.song_requests to authenticated;
grant all on public.song_requests to service_role;
alter table public.song_requests enable row level security;
create policy "Hosts manage song requests" on public.song_requests for all to authenticated
  using ((select public.has_role((select auth.uid()), 'host')))
  with check ((select public.has_role((select auth.uid()), 'host')));

create table public.trivia_winners (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null unique references public.events(id) on delete cascade,
  winner_name text not null,
  photo_path text,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.trivia_winners to authenticated;
grant all on public.trivia_winners to service_role;
alter table public.trivia_winners enable row level security;
create policy "Hosts manage trivia winners" on public.trivia_winners for all to authenticated
  using ((select public.has_role((select auth.uid()), 'host')))
  with check ((select public.has_role((select auth.uid()), 'host')));

create or replace function public.save_dish(
  p_event_id uuid,
  p_household_id uuid,
  p_dish_id uuid,
  p_category text,
  p_name text,
  p_normalized_name text,
  p_quantity text,
  p_tags text[],
  p_note text,
  p_confirm_duplicate boolean,
  p_similar_confirmed boolean,
  p_submission_key uuid
) returns jsonb language plpgsql set search_path = public as $$
declare
  v_existing record;
  v_id uuid;
  v_dup boolean := false;
begin
  if p_dish_id is null and p_submission_key is not null then
    select id into v_id from public.dishes where submission_key = p_submission_key;
    if found then
      return jsonb_build_object('status', 'saved', 'id', v_id);
    end if;
  end if;

  if p_category = 'dessert' then
    perform pg_advisory_xact_lock(hashtextextended(p_event_id::text || ':' || p_normalized_name, 0));
    select d.id, d.name, h.household_name into v_existing
      from public.dishes d join public.households h on h.id = d.household_id
      where d.event_id = p_event_id and d.category = 'dessert'
        and d.normalized_name = p_normalized_name
        and (p_dish_id is null or d.id <> p_dish_id)
      order by d.created_at limit 1;
    if found then
      if not coalesce(p_confirm_duplicate, false) then
        return jsonb_build_object('status', 'duplicate', 'household', v_existing.household_name, 'dish', v_existing.name);
      end if;
      v_dup := true;
    end if;
  end if;

  v_dup := v_dup or (coalesce(p_confirm_duplicate, false) and coalesce(p_similar_confirmed, false));

  if p_dish_id is null then
    begin
      insert into public.dishes (event_id, household_id, category, name, normalized_name, quantity, tags, note, duplicate_confirmed, submission_key)
        values (p_event_id, p_household_id, p_category, p_name, p_normalized_name, p_quantity, coalesce(p_tags, '{}'), p_note, v_dup, p_submission_key)
        returning id into v_id;
    exception when unique_violation then
      select id into v_id from public.dishes where submission_key = p_submission_key;
    end;
  else
    update public.dishes set category = p_category, name = p_name, normalized_name = p_normalized_name,
        quantity = p_quantity, tags = coalesce(p_tags, '{}'), note = p_note, duplicate_confirmed = v_dup
      where id = p_dish_id and household_id = p_household_id and event_id = p_event_id
      returning id into v_id;
    if not found then
      return jsonb_build_object('status', 'not_found');
    end if;
  end if;
  return jsonb_build_object('status', 'saved', 'id', v_id);
end $$;
revoke execute on function public.save_dish(uuid, uuid, uuid, text, text, text, text, text[], text, boolean, boolean, uuid) from public, anon, authenticated;
grant execute on function public.save_dish(uuid, uuid, uuid, text, text, text, text, text[], text, boolean, boolean, uuid) to service_role;

insert into public.events (year, event_date, timezone, is_active, invite_code_hash)
values (2026, '2026-12-25', 'America/New_York', true,
  encode(sha256(convert_to('krauss-invite:' || 'mistletoe-1225', 'UTF8')), 'hex'));