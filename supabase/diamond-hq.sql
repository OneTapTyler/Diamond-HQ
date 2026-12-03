-- Diamond HQ database setup. Paste all of this into the Supabase SQL Editor and tap Run once.

-- Leagues that sign up for Diamond HQ
create table if not exists leagues (
  id bigint generated always as identity primary key,
  name text not null,
  slug text unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  primary_color text default '#d9622b',
  logo_url text,
  city text not null,
  state text not null,
  zip text not null,
  latitude double precision not null,
  longitude double precision not null,
  game_nights text,
  division text default 'Men''s Slowpitch',
  description text,
  contact_email text,
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz default now()
);

-- Players who join a league
create table if not exists league_members (
  league_id bigint references leagues (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade default auth.uid(),
  role text not null default 'player',
  joined_at timestamptz default now(),
  primary key (league_id, user_id)
);

alter table leagues enable row level security;
alter table league_members enable row level security;

-- Anyone can browse leagues; signed-in users can add one and edit their own
create policy "Leagues are public" on leagues for select to anon, authenticated using (true);
create policy "Signed-in users add leagues" on leagues for insert to authenticated with check (created_by = auth.uid());
create policy "Owners edit their league" on leagues for update to authenticated using (created_by = auth.uid());

-- Member counts are public; players join or leave only as themselves
create policy "Members are public" on league_members for select to anon, authenticated using (true);
create policy "Players join as themselves" on league_members for insert to authenticated with check (user_id = auth.uid());
create policy "Players leave as themselves" on league_members for delete to authenticated using (user_id = auth.uid());

grant select on leagues, league_members to anon, authenticated;
grant insert, update on leagues to authenticated;
grant insert, delete on league_members to authenticated;

-- Closest leagues to a point, in miles
create or replace function nearby_leagues(lat double precision, lng double precision, max_miles double precision default 50)
returns table (
  id bigint, slug text, primary_color text, name text, city text, state text, zip text, game_nights text,
  division text, description text, miles double precision, members bigint
)
language sql stable
as $$
  select * from (
    select l.id, l.slug, l.primary_color, l.name, l.city, l.state, l.zip, l.game_nights, l.division, l.description,
      3958.8 * 2 * asin(sqrt(
        power(sin(radians(l.latitude - lat) / 2), 2) +
        cos(radians(lat)) * cos(radians(l.latitude)) * power(sin(radians(l.longitude - lng) / 2), 2)
      )) as miles,
      (select count(*) from league_members m where m.league_id = l.id) as members
    from leagues l
  ) t
  where t.miles <= max_miles
  order by t.miles
  limit 25;
$$;

grant execute on function nearby_leagues to anon, authenticated;

-- A few sample leagues so the search has something to show (delete later)
insert into leagues (name, slug, primary_color, city, state, zip, latitude, longitude, game_nights, description, created_by) values
  ('215 Softball', '215softball', '#1d4ed8', 'Philadelphia', 'PA', '19148', 39.9213, -75.1610, 'Tue & Thu', 'Philly men''s slowpitch, 12 teams.', null),
  ('Bucks County Men''s Slowpitch', 'buckscounty', '#15803d', 'Bensalem', 'PA', '19020', 40.1109, -74.9378, 'Wednesdays', 'Competitive and rec divisions.', null),
  ('Main Line Sunday League', 'mainline', '#7c3aed', 'King of Prussia', 'PA', '19406', 40.0962, -75.3835, 'Sundays', 'Sunday doubleheaders, all levels.', null),
  ('Jersey Shore Diamond League', 'jerseyshore', '#0891b2', 'Cherry Hill', 'NJ', '08002', 39.9268, -75.0246, 'Mon & Wed', 'South Jersey men''s league.', null);
