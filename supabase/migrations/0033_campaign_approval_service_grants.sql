-- Public approval links use the server client to write these fields after
-- checking the token and campaign scope. Keep this path working when public
-- tables do not inherit grants for service_role.
grant update (status, share_token, share_enabled, share_expires_at)
  on public.campaigns to service_role;
grant update (client_comment) on public.campaign_items to service_role;
