-- Sprint 4: Multi-client SMM Brand Brain fields on company_profiles.
--
-- Additive, backward-compatible extension of `public.company_profiles` for SMM
-- specialists managing multiple client businesses (and solo business owners on
-- Free). Matches the bounded-writes discipline from migration 0026 so client
-- sessions calling PostgREST directly are subject to the exact same limits as
-- the application's Server Actions:
--   - `forbidden_words`: clichés or words never to use for this client (<= 1000 chars)
--   - `example_posts`: 2–3 style reference posts showing real voice/rhythm (<= 3000 chars)
--   - `primary_channels`: up to 10 known channel slugs (defaults to empty array)

alter table public.company_profiles
  add column forbidden_words text,
  add column example_posts text,
  add column primary_channels text[] not null default '{}';

alter table public.company_profiles
  add constraint company_profiles_forbidden_words_length
    check (char_length(forbidden_words) <= 1000) not valid,
  add constraint company_profiles_example_posts_length
    check (char_length(example_posts) <= 3000) not valid,
  add constraint company_profiles_primary_channels_bounds
    check (
      cardinality(primary_channels) <= 10
      and primary_channels <@ array[
        'instagram',
        'reels_tiktok',
        'tiktok',
        'telegram',
        'whatsapp',
        'facebook',
        'linkedin',
        'youtube',
        'x',
        'vk',
        'email'
      ]::text[]
    ) not valid;
