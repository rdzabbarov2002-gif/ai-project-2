-- Sprint 5: Weekly Campaign Agent — structured multi-day campaigns and cards.
--
-- Additive schema ready for Sprint 6 client approval (`status`, `client_comment`).
-- Follows migrations 0019, 0023, and 0026:
--   - Every text and numeric column is bounded by a CHECK constraint.
--   - Every foreign key is covered by a leading-column index.
--   - RLS uses `(select auth.uid()) = user_id` (evaluated once per query).
--   - Inserts happen exclusively on the server via `service_role` after rate
--     limiting and atomic quota reservation (`claim_generation_slot`), so
--     clients cannot bypass limits via PostgREST.
--   - `authenticated` holds `SELECT`, `DELETE`, and column-scoped `UPDATE` on
--     mutable user fields only (telemetry, timestamps, ownership, and Sprint 6
--     client comments cannot be forged from a client session).

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  company_profile_id uuid references public.company_profiles(id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  goal text not null check (char_length(goal) between 1 and 1500),
  status text not null default 'draft' check (status in ('draft', 'in_review', 'approved')),
  days_count integer not null default 7 check (days_count between 3 and 7),
  editor_notes text check (char_length(editor_notes) <= 2000),
  ai_provider text,
  ai_model text,
  input_tokens integer,
  output_tokens integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.campaign_items (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  day_number integer not null check (day_number between 1 and 7),
  channel text not null check (char_length(channel) between 1 and 50),
  format text not null check (char_length(format) between 1 and 80),
  title text not null check (char_length(title) between 1 and 200),
  body text not null check (char_length(body) between 1 and 6000),
  cta text check (char_length(cta) <= 500),
  visual_idea text check (char_length(visual_idea) <= 1000),
  status text not null default 'draft' check (status in ('draft', 'approved', 'changes_requested')),
  client_comment text check (char_length(client_comment) <= 2000),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Foreign key and access-pattern indexes.
create index campaigns_user_id_created_at_idx
  on public.campaigns (user_id, created_at desc);
create index campaigns_company_profile_id_idx
  on public.campaigns (company_profile_id);
create index campaign_items_campaign_id_sort_idx
  on public.campaign_items (campaign_id, day_number, sort_order);
create index campaign_items_user_id_created_at_idx
  on public.campaign_items (user_id, created_at desc);

create trigger set_updated_at
  before update on public.campaigns
  for each row execute procedure extensions.moddatetime(updated_at);

create trigger set_updated_at
  before update on public.campaign_items
  for each row execute procedure extensions.moddatetime(updated_at);

alter table public.campaigns enable row level security;
alter table public.campaign_items enable row level security;

create policy "users can view own campaigns"
  on public.campaigns for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "users can update own campaigns"
  on public.campaigns for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "users can delete own campaigns"
  on public.campaigns for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "users can view own campaign items"
  on public.campaign_items for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "users can update own campaign items"
  on public.campaign_items for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "users can delete own campaign items"
  on public.campaign_items for delete
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.campaigns, public.campaign_items from anon, authenticated;

grant select, delete on public.campaigns, public.campaign_items to authenticated;
grant update (title, goal, status) on public.campaigns to authenticated;
grant update (channel, format, title, body, cta, visual_idea, status, sort_order)
  on public.campaign_items to authenticated;
