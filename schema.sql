-- Supabase Database Schema for PRESENOTULENSI
-- All tables use 'not_' prefix
-- Using custom auth (not_users table) instead of Supabase Auth

-- Users table (for custom user management)
create table not_users (
  id uuid default gen_random_uuid() primary key,
  email text unique not null,
  password text not null,
  name text not null,
  role text default 'USER',
  created_at timestamptz default now()
);

-- Meetings/Notulen table
-- Note: created_by references not_users instead of auth.users
create table not_meetings (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text,
  date timestamptz not null,
  location text,
  agenda text,
  notes text,
  created_by uuid references not_users(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Attendances/Presensi table
create table not_attendances (
  id uuid default gen_random_uuid() primary key,
  meeting_id uuid references not_meetings(id) on delete cascade,
  name text not null,
  nip text,
  position text,
  unit text,
  signature text,
  created_at timestamptz default now()
);

-- Share links table
create table not_share_links (
  id uuid default gen_random_uuid() primary key,
  meeting_id uuid references not_meetings(id) on delete cascade,
  token text unique not null,
  expires_at timestamptz not null,
  is_active boolean default true,
  created_at timestamptz default now()
);

-- Enable Row Level Security
alter table not_users enable row level security;
alter table not_meetings enable row level security;
alter table not_attendances enable row level security;
alter table not_share_links enable row level security;

-- RLS Policies for not_users
-- Allow anyone to query for login (email + password check)
create policy "Allow login query"
  on not_users for select
  to anon, authenticated
  using (true);

-- Allow registration (insert)
create policy "Allow registration"
  on not_users for insert
  to anon, authenticated
  with check (true);

-- RLS Policies for not_meetings
-- For custom auth, we allow all operations but filter in app layer
-- Or use created_by for ownership
create policy "Anyone can view meetings"
  on not_meetings for select
  to anon, authenticated
  using (true);

create policy "Authenticated can create meetings"
  on not_meetings for insert
  to anon, authenticated
  with check (true);

create policy "Anyone can update meetings"
  on not_meetings for update
  to anon, authenticated
  using (true);

create policy "Anyone can delete meetings"
  on not_meetings for delete
  to anon, authenticated
  using (true);

-- RLS Policies for not_attendances
create policy "Anyone can view attendances"
  on not_attendances for select
  to anon, authenticated
  using (true);

create policy "Anyone can insert attendances"
  on not_attendances for insert
  to anon, authenticated
  with check (true);

create policy "Anyone can delete attendances"
  on not_attendances for delete
  to anon, authenticated
  using (true);

-- RLS Policies for not_share_links
create policy "Anyone can view share links"
  on not_share_links for select
  to anon, authenticated
  using (true);

create policy "Anyone can create share links"
  on not_share_links for insert
  to anon, authenticated
  with check (true);

create policy "Anyone can delete share links"
  on not_share_links for delete
  to anon, authenticated
  using (true);

-- Indexes for better performance
create index idx_not_users_email on not_users(email);
create index idx_not_users_email_password on not_users(email, password);
create index idx_not_meetings_created_by on not_meetings(created_by);
create index idx_not_meetings_date on not_meetings(date);
create index idx_not_attendances_meeting_id on not_attendances(meeting_id);
create index idx_not_share_links_token on not_share_links(token);
create index idx_not_share_links_meeting_id on not_share_links(meeting_id);

-- Insert default admin user (password: admin123)
-- Note: In production, use proper password hashing on backend
insert into not_users (email, password, name, role)
values ('admin@example.com', 'YWRtaW4xMjM=', 'Administrator', 'ADMIN')
on conflict (email) do nothing;

-- Insert sample user (password: user123)
insert into not_users (email, password, name, role)
values ('user@example.com', 'dXNlcjEyMw==', 'User', 'USER')
on conflict (email) do nothing;
