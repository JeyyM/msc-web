create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  email text not null,
  subject text not null default 'General Inquiry'
    check (subject in ('General Inquiry', 'Membership', 'Partnership', 'Event Registration')),
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.contact_messages enable row level security;

-- Anonymous visitors (and logged-in users) can submit messages
create policy "Anyone can submit a contact message"
on public.contact_messages
for insert
to anon, authenticated
with check (true);

-- Only logged-in users (future admins) can read messages
create policy "Authenticated users can view contact messages"
on public.contact_messages
for select
to authenticated
using (true);

-- Only logged-in users can mark messages as read
create policy "Authenticated users can update contact messages"
on public.contact_messages
for update
to authenticated
using (true);