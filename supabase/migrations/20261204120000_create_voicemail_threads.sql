create table if not exists public.voicemail_threads (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('order', 'inquiry')),
  reference text not null,
  owner_id integer not null,
  participant_email text not null,
  access_token text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (kind, reference)
);

create table if not exists public.voicemail_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.voicemail_threads(id) on delete cascade,
  sender_role text not null check (sender_role in ('owner', 'customer')),
  audio_path text not null,
  mime_type text not null,
  byte_size integer not null check (byte_size between 1 and 5242880),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  heard_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists voicemail_messages_thread_created_idx
  on public.voicemail_messages (thread_id, created_at);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'voicemail',
  'voicemail',
  false,
  5242880,
  array['audio/webm', 'audio/mp4', 'audio/ogg', 'audio/mpeg']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['audio/webm', 'audio/mp4', 'audio/ogg', 'audio/mpeg'];

alter table public.voicemail_threads enable row level security;
alter table public.voicemail_messages enable row level security;
