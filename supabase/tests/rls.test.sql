-- Row level security and client privileges, every table in `public`.
-- Run: `npx supabase test db` (local database), and in CI.
--
-- Two users (A, B) and one guest are created inside the transaction and
-- rolled back at the end. Queries run as the roles PostgREST uses:
-- `anon`, and `authenticated` with A's JWT claims.

begin;
select plan(83);

-- ---------------------------------------------------------------- setup
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'a@rls.test'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'b@rls.test');

insert into public.company_profiles (id, user_id, name) values
  ('aaaaaaaa-0000-4000-8000-0000000000c1', 'aaaaaaaa-0000-4000-8000-000000000001', 'A Co'),
  ('bbbbbbbb-0000-4000-8000-0000000000c2', 'bbbbbbbb-0000-4000-8000-000000000002', 'B Co');

insert into public.campaigns (id, user_id, company_profile_id, title, goal, days_count) values
  ('aaaaaaaa-0000-4000-8000-0000000000d1', 'aaaaaaaa-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-0000000000c1', 'A Campaign', 'Launch autumn menu', 5),
  ('bbbbbbbb-0000-4000-8000-0000000000d2', 'bbbbbbbb-0000-4000-8000-000000000002', 'bbbbbbbb-0000-4000-8000-0000000000c2', 'B Campaign', 'Launch winter sale', 7);

insert into public.campaign_items (id, campaign_id, user_id, day_number, channel, format, title, body) values
  ('aaaaaaaa-0000-4000-8000-0000000000d3', 'aaaaaaaa-0000-4000-8000-0000000000d1', 'aaaaaaaa-0000-4000-8000-000000000001', 1, 'instagram', 'Post', 'Day 1 A', 'Body A'),
  ('bbbbbbbb-0000-4000-8000-0000000000d4', 'bbbbbbbb-0000-4000-8000-0000000000d2', 'bbbbbbbb-0000-4000-8000-000000000002', 1, 'telegram', 'Post', 'Day 1 B', 'Body B');

insert into public.guest_sessions (id, session_token, expires_at) values
  ('eeeeeeee-0000-4000-8000-0000000000e1', 'rls-test-guest-token', now() + interval '1 day');

insert into public.generations (id, user_id, guest_session_id, tool_id, ai_provider, ai_model)
select g.id, g.user_id, g.guest_session_id, t.id, 'claude', 'test'
from (values
  ('aaaaaaaa-0000-4000-8000-0000000000a1'::uuid, 'aaaaaaaa-0000-4000-8000-000000000001'::uuid, null::uuid),
  ('bbbbbbbb-0000-4000-8000-0000000000b1', 'bbbbbbbb-0000-4000-8000-000000000002', null),
  ('eeeeeeee-0000-4000-8000-0000000000f1', null, 'eeeeeeee-0000-4000-8000-0000000000e1')
) as g(id, user_id, guest_session_id)
cross join (select id from public.tools order by slug limit 1) t;

insert into public.usage_counters (user_id, period_start, period_end, generations_count) values
  ('aaaaaaaa-0000-4000-8000-000000000001', '2026-01-01', '2026-02-01', 1),
  ('bbbbbbbb-0000-4000-8000-000000000002', '2026-01-01', '2026-02-01', 1);

-- ------------------------------------------------------------ structure
select is(
  array(
    select c.relname::text from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
  ),
  '{}'::text[],
  'every table in public has row level security enabled'
);

-- Exactly the privileges the app's user-session queries need (migrations
-- 0019, 0026, 0030). A new table fails this until its client grants are decided.
select is(
  array(
    select format('%s %s %s', grantee, table_name, privilege_type)
    from information_schema.role_table_grants
    where table_schema = 'public' and grantee in ('anon', 'authenticated')
    order by 1
  ),
  array[
    'anon plan_limits SELECT',
    'anon plans SELECT',
    'anon templates SELECT',
    'anon tools SELECT',
    'authenticated campaign_items DELETE',
    'authenticated campaign_items SELECT',
    'authenticated campaigns DELETE',
    'authenticated campaigns SELECT',
    'authenticated company_profiles DELETE',
    'authenticated company_profiles INSERT',
    'authenticated company_profiles SELECT',
    'authenticated company_profiles UPDATE',
    'authenticated generations SELECT',
    'authenticated plan_limits SELECT',
    'authenticated plans SELECT',
    'authenticated subscriptions SELECT',
    'authenticated templates SELECT',
    'authenticated tools SELECT',
    'authenticated usage_counters SELECT',
    'authenticated users SELECT'
  ],
  'client roles hold only the table privileges the app uses'
);

select is(
  array(
    select column_name::text from information_schema.column_privileges
    where table_schema = 'public' and table_name = 'generations'
      and grantee = 'authenticated' and privilege_type = 'UPDATE'
  ),
  array['is_favorite'],
  'the only generations column a user may update is is_favorite'
);

select is(
  array(
    select column_name::text from information_schema.column_privileges
    where table_schema = 'public' and table_name = 'campaigns'
      and grantee = 'authenticated' and privilege_type = 'UPDATE'
    order by 1
  ),
  array['goal', 'status', 'title'],
  'authenticated may update only mutable campaign fields'
);

select is(
  array(
    select column_name::text from information_schema.column_privileges
    where table_schema = 'public' and table_name = 'campaign_items'
      and grantee = 'authenticated' and privilege_type = 'UPDATE'
    order by 1
  ),
  array['body', 'channel', 'cta', 'format', 'sort_order', 'status', 'title', 'visual_idea'],
  'authenticated may update only mutable campaign_items fields'
);

select ok(
  not has_function_privilege('anon', 'public.increment_usage_counter(uuid, date, date)', 'execute')
  and not has_function_privilege('authenticated', 'public.increment_usage_counter(uuid, date, date)', 'execute')
  and not has_function_privilege('anon', 'public.claim_generation_slot(uuid, date, date, integer)', 'execute')
  and not has_function_privilege('authenticated', 'public.claim_generation_slot(uuid, date, date, integer)', 'execute')
  and not has_function_privilege('anon', 'public.release_generation_slot(uuid, date)', 'execute')
  and not has_function_privilege('authenticated', 'public.release_generation_slot(uuid, date)', 'execute')
  and not has_function_privilege('anon', 'public.increment_usage_counter_by(uuid, date, date, integer)', 'execute')
  and not has_function_privilege('authenticated', 'public.increment_usage_counter_by(uuid, date, date, integer)', 'execute')
  and not has_function_privilege('anon', 'public.take_rate_limit(text, integer, integer)', 'execute')
  and not has_function_privilege('authenticated', 'public.take_rate_limit(text, integer, integer)', 'execute')
  and not has_function_privilege('anon', 'public.handle_new_user()', 'execute')
  and not has_function_privilege('authenticated', 'public.handle_new_user()', 'execute')
  and not has_function_privilege('anon', 'public.limit_company_profiles_per_user()', 'execute')
  and not has_function_privilege('authenticated', 'public.limit_company_profiles_per_user()', 'execute'),
  'clients cannot execute the usage counter, quota claim/release, the rate limit or the trigger functions'
);

-- ----------------------------------------------------------------- anon
set local role anon;

select isnt_empty('select 1 from public.tools', 'anon reads the tools gallery');
select isnt_empty('select 1 from public.templates', 'anon reads the templates library');
select isnt_empty('select 1 from public.plans join public.plan_limits on plan_limits.plan_id = plans.id',
  'anon reads plans and their limits');

select throws_ok('select 1 from public.users', '42501', null, 'anon cannot read users');
select throws_ok('select 1 from public.company_profiles', '42501', null, 'anon cannot read company_profiles');
select throws_ok('select 1 from public.generations', '42501', null, 'anon cannot read generations');
select throws_ok('select 1 from public.guest_sessions', '42501', null, 'anon cannot read guest_sessions');
select throws_ok('select 1 from public.usage_counters', '42501', null, 'anon cannot read usage_counters');
select throws_ok('select 1 from public.subscriptions', '42501', null, 'anon cannot read subscriptions');
select throws_ok('select 1 from public.feedback', '42501', null, 'anon cannot read feedback');
select throws_ok('select 1 from public.billing_customers', '42501', null, 'anon cannot read billing customers');
select throws_ok('select 1 from public.rate_limit_events', '42501', null, 'anon cannot read rate_limit_events');
select throws_ok('select 1 from public.campaigns', '42501', null, 'anon cannot read campaigns');
select throws_ok('select 1 from public.campaign_items', '42501', null, 'anon cannot read campaign_items');
select throws_ok('update public.plans set name = name', '42501', null, 'anon cannot change plans');

reset role;

-- ------------------------------------------------- authenticated as A
set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-4000-8000-000000000001", "role": "authenticated"}';

-- users
select results_eq('select id from public.users',
  $$ values ('aaaaaaaa-0000-4000-8000-000000000001'::uuid) $$, 'A sees only their own users row');
select throws_ok('update public.users set email = ''x@rls.test''', '42501', null,
  'A cannot change their users row');

-- company_profiles
select results_eq('select name from public.company_profiles', $$ values ('A Co') $$,
  'A sees only their own company profile');
-- Checked after `reset role`, below: A's edit lands, B's row is untouched.
update public.company_profiles set name = 'A Co 2' where id = 'aaaaaaaa-0000-4000-8000-0000000000c1';
update public.company_profiles set name = 'taken' where id = 'bbbbbbbb-0000-4000-8000-0000000000c2';
delete from public.company_profiles where id = 'bbbbbbbb-0000-4000-8000-0000000000c2';
select throws_ok(
  $$ insert into public.company_profiles (user_id, name)
     values ('bbbbbbbb-0000-4000-8000-000000000002', 'fake') $$,
  '42501', null, 'A cannot create a company profile for B');
-- The form's limits hold for writes through the API too (migration 0026).
select throws_ok(
  $$ insert into public.company_profiles (user_id, name)
     values ('aaaaaaaa-0000-4000-8000-000000000001', '') $$,
  '23514', null, 'A cannot save a company profile without a name');
select throws_ok(
  $$ insert into public.company_profiles (user_id, name, usp)
     values ('aaaaaaaa-0000-4000-8000-000000000001', 'Long Co', repeat('x', 501)) $$,
  '23514', null, 'A cannot save a field longer than the form allows');
select lives_ok(
  $$ update public.company_profiles
     set forbidden_words = 'synergy, game-changer',
         example_posts = 'Fresh sourdough out of the oven at 8am.',
         primary_channels = array['instagram', 'telegram']
     where id = 'aaaaaaaa-0000-4000-8000-0000000000c1' $$,
  'A can save Brand Brain fields on own company profile');
select throws_ok(
  $$ insert into public.company_profiles (user_id, name, forbidden_words)
     values ('aaaaaaaa-0000-4000-8000-000000000001', 'Bad Forbidden', repeat('x', 1001)) $$,
  '23514', null, 'A cannot exceed 1000 chars in forbidden_words');
select throws_ok(
  $$ insert into public.company_profiles (user_id, name, example_posts)
     values ('aaaaaaaa-0000-4000-8000-000000000001', 'Bad Posts', repeat('x', 3001)) $$,
  '23514', null, 'A cannot exceed 3000 chars in example_posts');
select throws_ok(
  $$ insert into public.company_profiles (user_id, name, primary_channels)
     values ('aaaaaaaa-0000-4000-8000-000000000001', 'Bad Channels', array_fill('instagram'::text, array[11])) $$,
  '23514', null, 'A cannot save more than 10 primary_channels');
select lives_ok(
  $$ insert into public.company_profiles (user_id, name)
     select 'aaaaaaaa-0000-4000-8000-000000000001', 'A Co ' || n from generate_series(2, 20) n $$,
  'A can hold 20 company profiles');
select throws_ok(
  $$ insert into public.company_profiles (user_id, name)
     values ('aaaaaaaa-0000-4000-8000-000000000001', 'A Co 21') $$,
  '23514', 'A user can have at most 20 company profiles.', 'A cannot create a 21st company profile');

-- campaigns and campaign_items (migration 0030)
select results_eq('select title from public.campaigns', $$ values ('A Campaign') $$,
  'A sees only their own campaigns');
select results_eq('select title from public.campaign_items', $$ values ('Day 1 A') $$,
  'A sees only their own campaign_items');
select throws_ok(
  $$ insert into public.campaigns (user_id, title, goal, days_count)
     values ('aaaaaaaa-0000-4000-8000-000000000001', 'Direct', 'Skip quota', 5) $$,
  '42501', null, 'A cannot insert campaigns directly (server-only after quota claim)');
select throws_ok(
  $$ insert into public.campaign_items (campaign_id, user_id, day_number, channel, format, title, body)
     values ('aaaaaaaa-0000-4000-8000-0000000000d1', 'aaaaaaaa-0000-4000-8000-000000000001', 2, 'instagram', 'Post', 'Direct', 'Body') $$,
  '42501', null, 'A cannot insert campaign_items directly');
update public.campaigns set status = 'approved'
  where id in ('aaaaaaaa-0000-4000-8000-0000000000d1', 'bbbbbbbb-0000-4000-8000-0000000000d2');
update public.campaign_items set body = 'Edited A', status = 'approved'
  where id in ('aaaaaaaa-0000-4000-8000-0000000000d3', 'bbbbbbbb-0000-4000-8000-0000000000d4');
delete from public.campaigns where id = 'bbbbbbbb-0000-4000-8000-0000000000d2';
delete from public.campaign_items where id = 'bbbbbbbb-0000-4000-8000-0000000000d4';
select throws_ok('update public.campaigns set input_tokens = 0', '42501', null,
  'A cannot tamper with campaign token counters');
select throws_ok('update public.campaigns set share_token = repeat(''a'', 48)', '42501', null,
  'A cannot forge or overwrite campaign share_token directly');
select throws_ok('update public.campaigns set share_enabled = true', '42501', null,
  'A cannot toggle campaign share_enabled directly');
select throws_ok('update public.campaign_items set client_comment = ''forged''', '42501', null,
  'A cannot tamper with campaign_items client_comment');
select throws_ok(
  $$ update public.campaign_items set status = 'invalid_status'
     where id = 'aaaaaaaa-0000-4000-8000-0000000000d3' $$,
  '23514', null, 'A cannot set an invalid status on campaign_items');

-- generations
select results_eq('select id from public.generations',
  $$ values ('aaaaaaaa-0000-4000-8000-0000000000a1'::uuid) $$,
  'A sees only their own generations (not B''s, not the guest''s)');
-- Only the server saves generations, after the limits (migration 0026).
select throws_ok(
  $$ insert into public.generations (user_id, tool_id, ai_provider, ai_model)
     select 'aaaaaaaa-0000-4000-8000-000000000001', id, 'claude', 'test'
     from public.tools order by slug limit 1 $$,
  '42501', null, 'A cannot save a generation directly, not even their own');
-- Checked after `reset role`: only A's own row changes.
update public.generations set is_favorite = true
where id in ('aaaaaaaa-0000-4000-8000-0000000000a1', 'bbbbbbbb-0000-4000-8000-0000000000b1');
select throws_ok('update public.generations set output = ''x''', '42501', null,
  'A cannot rewrite a generation''s output');
select throws_ok('update public.generations set created_at = now() - interval ''1 day''', '42501', null,
  'A cannot backdate a generation');
select throws_ok('delete from public.generations', '42501', null, 'A cannot delete generations');

-- usage_counters
select is((select count(*)::int from public.usage_counters), 1, 'A sees only their own usage counter');
select throws_ok('update public.usage_counters set generations_count = 0', '42501', null,
  'A cannot reset their usage counter');
select throws_ok(
  $$ select public.increment_usage_counter('aaaaaaaa-0000-4000-8000-000000000001', '2026-01-01', '2026-02-01') $$,
  '42501', null, 'A cannot call the usage counter RPC');
select throws_ok(
  $$ select public.claim_generation_slot('aaaaaaaa-0000-4000-8000-000000000001', '2026-01-01', '2026-02-01', 20) $$,
  '42501', null, 'A cannot call claim_generation_slot');
select throws_ok(
  $$ select public.release_generation_slot('aaaaaaaa-0000-4000-8000-000000000001', '2026-01-01') $$,
  '42501', null, 'A cannot call release_generation_slot');

-- subscriptions
select results_eq('select user_id from public.subscriptions',
  $$ values ('aaaaaaaa-0000-4000-8000-000000000001'::uuid) $$, 'A sees only their own subscription');
select throws_ok('update public.subscriptions set status = ''active''', '42501', null,
  'A cannot change their subscription');
-- The plan comes from these rows (migration 0024): a client can't make one.
select throws_ok('update public.subscriptions set plan_id = (select id from public.plans where slug = ''enterprise'')',
  '42501', null, 'A cannot switch their subscription to another plan');
select throws_ok(
  $$ insert into public.subscriptions (user_id, plan_id, status)
     select 'aaaaaaaa-0000-4000-8000-000000000001', id, 'active' from public.plans where slug = 'enterprise' $$,
  '42501', null, 'A cannot give themselves a subscription');
select throws_ok('delete from public.subscriptions', '42501', null, 'A cannot delete their subscription');
select throws_ok('select 1 from public.billing_customers', '42501', null, 'A cannot read billing customers');
select throws_ok('select 1 from public.stripe_events', '42501', null, 'A cannot read Stripe events');

-- guest_sessions
select throws_ok('select 1 from public.guest_sessions', '42501', null, 'A cannot read guest_sessions');

-- rate limits: server only (migration 0027)
select throws_ok('select 1 from public.rate_limit_events', '42501', null, 'A cannot read rate_limit_events');
select throws_ok($$ select public.take_rate_limit('generate:user:x', 1000, 60) $$, '42501', null,
  'A cannot call the rate limit RPC');

-- feedback: server only (migration 0022) — not even one's own
select throws_ok('select 1 from public.feedback', '42501', null, 'A cannot read feedback');
select throws_ok(
  $$ insert into public.feedback (user_id, message)
     values ('aaaaaaaa-0000-4000-8000-000000000001', 'hi') $$,
  '42501', null, 'A cannot write feedback directly');

-- reference data: read-only
select isnt_empty('select 1 from public.tools', 'A reads the tools gallery');
select throws_ok('update public.plans set price_month = 0', '42501', null, 'A cannot change plans');
select throws_ok('update public.plan_limits set max_generations_per_month = null', '42501', null,
  'A cannot change plan limits');
select throws_ok('update public.tools set is_active = true', '42501', null, 'A cannot change tools');
select throws_ok('update public.templates set is_premium = false', '42501', null,
  'A cannot change templates');

reset role;

-- --------------------------------------- effects of A's writes, as admin
select is(
  (select name from public.company_profiles where id = 'aaaaaaaa-0000-4000-8000-0000000000c1'),
  'A Co 2', 'A can edit their own company profile');
select is(
  (select name from public.company_profiles where id = 'bbbbbbbb-0000-4000-8000-0000000000c2'),
  'B Co', 'A can neither edit nor delete B''s company profile');
select is(
  (select status from public.campaigns where id = 'aaaaaaaa-0000-4000-8000-0000000000d1'),
  'approved', 'A can update status on own campaign');
select is(
  (select status from public.campaigns where id = 'bbbbbbbb-0000-4000-8000-0000000000d2'),
  'draft', 'A can neither update nor delete B''s campaign');
select is(
  (select body || ':' || status from public.campaign_items where id = 'aaaaaaaa-0000-4000-8000-0000000000d3'),
  'Edited A:approved', 'A can edit and approve own campaign item');
select is(
  (select body || ':' || status from public.campaign_items where id = 'bbbbbbbb-0000-4000-8000-0000000000d4'),
  'Body B:draft', 'A can neither edit nor delete B''s campaign item');
select throws_ok(
  $$ update public.campaigns set share_token = 'short-token'
     where id = 'aaaaaaaa-0000-4000-8000-0000000000d1' $$,
  '23514', null, 'share_token shorter than 32 chars is rejected');
select lives_ok(
  $$ update public.campaigns
     set share_token = repeat('f', 48),
         share_enabled = true,
         share_expires_at = now() + interval '30 days'
     where id = 'aaaaaaaa-0000-4000-8000-0000000000d1' $$,
  'service role can set a valid 48-char share_token');
select is(
  (select is_favorite from public.generations where id = 'aaaaaaaa-0000-4000-8000-0000000000a1'),
  true, 'A can favorite their own generation');
select is(
  (select is_favorite from public.generations where id = 'bbbbbbbb-0000-4000-8000-0000000000b1'),
  false, 'A cannot favorite B''s generation');
select is(
  public.claim_generation_slot('aaaaaaaa-0000-4000-8000-000000000001', '2026-01-01', '2026-02-01', 2),
  2, 'claim_generation_slot increments below limit');
select is(
  public.claim_generation_slot('aaaaaaaa-0000-4000-8000-000000000001', '2026-01-01', '2026-02-01', 2),
  null, 'claim_generation_slot returns null at limit');
select is(
  public.release_generation_slot('aaaaaaaa-0000-4000-8000-000000000001', '2026-01-01'),
  1, 'release_generation_slot returns reserved slot');
select is(
  (select generations_count from public.increment_usage_counter_by('aaaaaaaa-0000-4000-8000-000000000001', '2026-01-01', '2026-02-01', 3)),
  4, 'increment_usage_counter_by adds merged count');

select * from finish();
rollback;
