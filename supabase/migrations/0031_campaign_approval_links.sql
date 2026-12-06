-- Sprint 6: Public Client Approval Links on `public.campaigns`.
--
-- Additive, secure-by-default sharing columns:
--   - `share_token`: 48-char cryptographic hex token (bounded 32..128 chars when present, unique).
--   - `share_enabled`: explicit on/off switch (defaults to false).
--   - `share_expires_at`: expiration timestamp checked server-side on every public read/review.
--
-- Security posture:
--   - `anon` receives ZERO privileges on `campaigns` or `campaign_items`; every
--     `/approve/[token]` read and review runs strictly on the server via
--     `service_role` after verifying `share_token`, `share_enabled = true`, and
--     `share_expires_at > now()`.
--   - `authenticated` keeps the exact column-scoped `UPDATE (title, goal, status)`
--     grant from migration 0030 — client sessions cannot forge or overwrite
--     `share_token`, `share_enabled`, or `share_expires_at` through PostgREST.

alter table public.campaigns
  add column share_token text unique
    constraint campaigns_share_token_length check (length(share_token) between 32 and 128),
  add column share_enabled boolean not null default false,
  add column share_expires_at timestamptz;
