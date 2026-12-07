alter table leads add column if not exists source text default 'unknown';
alter table leads add column if not exists website_status text default 'unknown';
alter table leads add column if not exists last_checked timestamptz;
