-- Admin dashboard for the board (/admin/): access list, work list and visitor statistics.
-- Applied to the project «Sivle-laget.web». This file holds structure only: no keys, names or list content.
--
-- Access rule: signing in is not enough. A person sees data only with a row in admin_tilgang, and the
-- database checks that on every read and write (row level security), whatever the web page does.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- ---------- Who has access ----------
-- Roles are rows, so a new role needs no code change. niva decides what the role may do:
-- les = read, bidra = also take a task, change its status and comment, rediger = also add, edit and delete tasks,
-- admin = also manage access. verna = the role cannot be taken from anyone on the page, only in the SQL editor:
-- admin and styreleiar cannot remove the access of themselves or each other.
create table public.admin_roller (
  id text primary key check (id ~ '^[a-z-]{2,30}$'),
  namn text not null,
  niva text not null check (niva in ('les', 'bidra', 'rediger', 'admin')),
  verna boolean not null default false,
  sortering integer not null default 100
);
insert into public.admin_roller (id, namn, niva, verna, sortering) values
  ('admin', 'Administrator', 'admin', true, 10),
  ('styreleiar', 'Styreleiar', 'admin', true, 20),
  ('redaktor', 'Redaktør for medlemsbladet', 'rediger', false, 30),
  ('styremedlem', 'Styremedlem', 'bidra', false, 40),
  ('vara', 'Vara', 'bidra', false, 50),
  ('kasserar', 'Kasserar', 'les', false, 60),
  ('revisor', 'Revisor', 'les', false, 70);

create table public.admin_personar (
  user_id uuid primary key references auth.users (id) on delete cascade,
  epost text not null,
  namn text not null default ''
);
-- One row per person and role: a person can hold several, and one can pass to somebody else alone.
create table public.admin_tilgang (
  user_id uuid not null references public.admin_personar (user_id) on delete cascade,
  rolle text not null references public.admin_roller (id),
  oppretta timestamptz not null default now(),
  primary key (user_id, rolle)
);
create index admin_tilgang_rolle on public.admin_tilgang (rolle);
comment on table public.admin_tilgang is 'Who has access to /admin/, and in which roles. An account without a row here sees nothing.';

-- The highest level among the signed-in person's roles, or null. Security definer, so policies avoid recursion.
create function private.niva() returns text
language sql stable security definer set search_path = ''
as $$
  select r.niva from public.admin_tilgang t join public.admin_roller r on r.id = t.rolle
  where t.user_id = (select auth.uid())
  order by array_position(array['admin', 'rediger', 'bidra', 'les'], r.niva) limit 1
$$;
revoke all on function private.niva() from public, anon;
grant execute on function private.niva() to authenticated;

alter table public.admin_roller enable row level security;
alter table public.admin_personar enable row level security;
alter table public.admin_tilgang enable row level security;
revoke all on public.admin_roller, public.admin_personar, public.admin_tilgang from anon, authenticated;
grant select on public.admin_roller, public.admin_personar, public.admin_tilgang to authenticated;
create policy "read with access" on public.admin_roller for select to authenticated using ((select private.niva()) is not null);
create policy "own row, or all for admin" on public.admin_personar for select to authenticated
  using (user_id = (select auth.uid()) or (select private.niva()) = 'admin');
create policy "own rows, or all for admin" on public.admin_tilgang for select to authenticated
  using (user_id = (select auth.uid()) or (select private.niva()) = 'admin');

-- ---------- Work list ----------
create table public.arbeidsliste (
  id bigint generated always as identity primary key,
  tittel text not null check (length(btrim(tittel)) between 1 and 200),
  detalj text not null default '' check (length(detalj) <= 4000),
  kategori text not null default 'anna' check (kategori in ('korrektur', 'innhald', 'rettar', 'bilete', 'teknisk', 'anna')),
  fase text not null default 'for' check (fase in ('for', 'etter')),
  status text not null default 'open' check (status in ('open', 'arbeid', 'ventar', 'ferdig')),
  ansvar text not null default '' check (length(ansvar) <= 100),
  lenkje text not null default '' check (lenkje = '' or lenkje ~ '^(/|https://)'),
  sortering integer not null default 100,
  oppdatert timestamptz not null default now(),
  oppdatert_av uuid references auth.users (id) on delete set null default auth.uid()
);
create index arbeidsliste_oppdatert_av on public.arbeidsliste (oppdatert_av);
comment on table public.arbeidsliste is 'What must be checked, proofread or decided. Shown in /admin/. fase: before or after launch.';

create function private.merk_oppdatert() returns trigger
language plpgsql set search_path = ''
as $$
begin
  -- Board members on the level «bidra» may only change who does the task and its status.
  if tg_op = 'UPDATE' and private.niva() = 'bidra' and
     (new.tittel, new.detalj, new.kategori, new.fase, new.lenkje, new.sortering)
       is distinct from (old.tittel, old.detalj, old.kategori, old.fase, old.lenkje, old.sortering) then
    raise exception 'Du kan berre endre status og ansvarleg.' using errcode = '42501';
  end if;
  new.oppdatert := now();
  new.oppdatert_av := auth.uid();
  return new;
end $$;
revoke all on function private.merk_oppdatert() from public, anon;
create trigger merk_oppdatert before insert or update on public.arbeidsliste
  for each row execute function private.merk_oppdatert();

alter table public.arbeidsliste enable row level security;
revoke all on public.arbeidsliste from anon, authenticated;
grant select, insert, update, delete on public.arbeidsliste to authenticated;
create policy "read with access" on public.arbeidsliste for select to authenticated
  using ((select private.niva()) is not null);
create policy "insert for editors" on public.arbeidsliste for insert to authenticated
  with check ((select private.niva()) in ('rediger', 'admin'));
-- The trigger above limits what «bidra» may change.
create policy "update for contributors" on public.arbeidsliste for update to authenticated
  using ((select private.niva()) in ('bidra', 'rediger', 'admin')) with check ((select private.niva()) in ('bidra', 'rediger', 'admin'));
create policy "delete for editors" on public.arbeidsliste for delete to authenticated
  using ((select private.niva()) in ('rediger', 'admin'));

-- Comments on a task. The name and time are set by the database, so nobody can write in another person's name.
create table public.arbeidsliste_merknader (
  id bigint generated always as identity primary key,
  punkt_id bigint not null references public.arbeidsliste (id) on delete cascade,
  tekst text not null check (length(btrim(tekst)) between 1 and 2000),
  namn text not null default '',
  user_id uuid references auth.users (id) on delete set null,
  oppretta timestamptz not null default now()
);
create index arbeidsliste_merknader_punkt on public.arbeidsliste_merknader (punkt_id);
create index arbeidsliste_merknader_user on public.arbeidsliste_merknader (user_id);
create function private.merk_avsendar() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.user_id := auth.uid();
  new.oppretta := now();
  new.namn := coalesce((select coalesce(nullif(p.namn, ''), p.epost) from public.admin_personar p where p.user_id = auth.uid()), '');
  return new;
end $$;
revoke all on function private.merk_avsendar() from public, anon;
create trigger merk_avsendar before insert on public.arbeidsliste_merknader
  for each row execute function private.merk_avsendar();
alter table public.arbeidsliste_merknader enable row level security;
revoke all on public.arbeidsliste_merknader from anon, authenticated;
grant select, insert, delete on public.arbeidsliste_merknader to authenticated;
create policy "read with access" on public.arbeidsliste_merknader for select to authenticated using ((select private.niva()) is not null);
create policy "insert for contributors" on public.arbeidsliste_merknader for insert to authenticated
  with check ((select private.niva()) in ('bidra', 'rediger', 'admin'));
create policy "delete for editors" on public.arbeidsliste_merknader for delete to authenticated
  using ((select private.niva()) in ('rediger', 'admin'));

-- ---------- Visitor statistics: sums only ----------
-- One row per day, page, channel and source host. Never an IP address, browser, time of day or identifier,
-- so a row cannot be traced to a person and two views cannot be linked to each other.
create table public.besok_dag (
  dag date not null,
  sti text not null,
  kanal text not null,
  kjelde text not null default '',
  tal integer not null default 0,
  primary key (dag, sti, kanal, kjelde)
);
create table public.manglande_sider (
  sti text primary key,
  tal integer not null default 0,
  fyrst date not null,
  sist date not null
);
alter table public.besok_dag enable row level security;
alter table public.manglande_sider enable row level security;
revoke all on public.besok_dag, public.manglande_sider from anon, authenticated;
grant select on public.besok_dag, public.manglande_sider to authenticated;
create policy "read with access" on public.besok_dag for select to authenticated using ((select private.niva()) is not null);
create policy "read with access" on public.manglande_sider for select to authenticated using ((select private.niva()) is not null);

-- The counting key: only its hash is stored. Without the key nobody outside can add false numbers.
create table private.teljenokkel (
  ein boolean primary key default true check (ein),
  hash bytea not null,
  laga timestamptz not null default now()
);
alter table private.teljenokkel enable row level security;

-- Run in the SQL editor: select private.ny_teljenokkel();  Shows the key once. Replaces the old one.
create function private.ny_teljenokkel() returns text
language plpgsql security definer set search_path = ''
as $$
declare n text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  insert into private.teljenokkel (hash) values (sha256(convert_to(n, 'UTF8')))
  on conflict (ein) do update set hash = excluded.hash, laga = now();
  return n;
end $$;
revoke all on function private.ny_teljenokkel() from public, anon, authenticated;

create function public.tel_vising(p_nokkel text, p_sti text, p_kanal text, p_kjelde text, p_finst boolean) returns void
language plpgsql security definer set search_path = ''
as $$
declare i_dag date := (now() at time zone 'Europe/Oslo')::date;
begin
  if not exists (select 1 from private.teljenokkel where hash = sha256(convert_to(coalesce(p_nokkel, ''), 'UTF8'))) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_sti is null or p_sti !~ '^/' or length(p_sti) > 200 or p_sti ~ '[?#]' then return; end if;
  if not coalesce(p_finst, false) then
    insert into public.manglande_sider as m (sti, tal, fyrst, sist) values (p_sti, 1, i_dag, i_dag)
    on conflict (sti) do update set tal = m.tal + 1, sist = i_dag;
    return;
  end if;
  insert into public.besok_dag as b (dag, sti, kanal, kjelde, tal)
  values (
    i_dag, p_sti,
    case when p_kanal in ('facebook', 'epost', 'instagram', 'kopi', 'delemeny', 'sok', 'direkte', 'intern') then p_kanal else 'andre' end,
    case when p_kjelde ~ '^[a-z0-9.-]{1,100}$' then p_kjelde else '' end,
    1)
  on conflict (dag, sti, kanal, kjelde) do update set tal = b.tal + 1;
end $$;
revoke all on function public.tel_vising(text, text, text, text, boolean) from public, authenticated;
grant execute on function public.tel_vising(text, text, text, text, boolean) to anon;

-- Sums for the dashboard. Security invoker: the policies above decide what the caller sees.
create function public.statistikk(p_fra date, p_til date, p_sti text default null) returns jsonb
language sql stable set search_path = ''
as $$
  with b as (
    select * from public.besok_dag where dag between p_fra and p_til and (p_sti is null or sti = p_sti)
  )
  select jsonb_build_object(
    'start', (select min(dag) from public.besok_dag),
    'visingar', (select coalesce(sum(tal), 0) from b),
    'inngangar', (select coalesce(sum(tal), 0) from b where kanal <> 'intern'),
    'dagar', (select coalesce(jsonb_agg(d order by d.dag), '[]') from (
      select dag, sum(tal) as visingar, coalesce(sum(tal) filter (where kanal <> 'intern'), 0) as inngangar,
             coalesce(sum(tal) filter (where kanal = 'facebook'), 0) as facebook
      from b group by dag) d),
    'kanalar', (select coalesce(jsonb_agg(k order by k.tal desc), '[]') from (
      select kanal, sum(tal) as tal from b where kanal <> 'intern' group by kanal) k),
    'kjelder', (select coalesce(jsonb_agg(k order by k.tal desc), '[]') from (
      select kjelde, sum(tal) as tal from b where kjelde <> '' group by kjelde order by 2 desc limit 15) k),
    'sider', (select coalesce(jsonb_agg(s order by s.visingar desc, s.sti), '[]') from (
      select sti, sum(tal) as visingar, coalesce(sum(tal) filter (where kanal <> 'intern'), 0) as inngangar,
             coalesce(sum(tal) filter (where kanal = 'facebook'), 0) as facebook
      from b group by sti order by 2 desc, 1 limit 50) s)
  )
$$;
revoke all on function public.statistikk(date, date, text) from public, anon;
grant execute on function public.statistikk(date, date, text) to authenticated;

-- ---------- Managing access ----------
-- The person must already have an account (Authentication → Users → Add user). Called by an admin in /admin/, or
-- from the SQL editor for the first admin: select public.gi_tilgang('<e-post>', 'admin', '<namn>');
create function public.gi_tilgang(p_epost text, p_rolle text, p_namn text default '') returns void
language plpgsql security definer set search_path = ''
as $$
declare u record;
begin
  if coalesce(private.niva(), '') <> 'admin' and not (session_user = 'postgres' and auth.uid() is null) then
    raise exception 'Berre administratorar kan gje tilgang.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.admin_roller where id = p_rolle) then raise exception 'Rolla finst ikkje.'; end if;
  select id, email into u from auth.users where lower(email) = lower(btrim(p_epost));
  if u.id is null then raise exception 'Fann ingen konto med denne e-postadressa.'; end if;
  insert into public.admin_personar as p (user_id, epost, namn) values (u.id, u.email, btrim(coalesce(p_namn, '')))
  on conflict (user_id) do update set epost = excluded.epost, namn = coalesce(nullif(excluded.namn, ''), p.namn);
  insert into public.admin_tilgang (user_id, rolle) values (u.id, p_rolle) on conflict do nothing;
end $$;

-- Takes away one role. Protected roles (verna) only from the SQL editor, by the owner of the Supabase project.
create function public.fjern_tilgang(p_user_id uuid, p_rolle text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if coalesce(private.niva(), '') <> 'admin' and not (session_user = 'postgres' and auth.uid() is null) then
    raise exception 'Berre administratorar kan ta bort tilgang.' using errcode = '42501';
  end if;
  if auth.uid() is not null and exists (select 1 from public.admin_roller where id = p_rolle and verna) then
    raise exception 'Denne rolla kan ikkje takast bort her. Sjå DEPLOY.md, punkt 8.' using errcode = '42501';
  end if;
  delete from public.admin_tilgang where user_id = p_user_id and rolle = p_rolle;
  delete from public.admin_personar p where p.user_id = p_user_id
    and not exists (select 1 from public.admin_tilgang t where t.user_id = p.user_id);
end $$;
revoke all on function public.gi_tilgang(text, text, text), public.fjern_tilgang(uuid, text) from public, anon;
grant execute on function public.gi_tilgang(text, text, text), public.fjern_tilgang(uuid, text) to authenticated;
