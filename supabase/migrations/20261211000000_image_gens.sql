-- Every AI image made on the house OpenAI key, so each user gets a capped allowance.
create table public.image_gens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ad_id uuid references public.ads(id) on delete set null,
  kind text not null check (kind in ('sheet', 'screen')),
  created_at timestamptz not null default now()
);
create index image_gens_user_idx on public.image_gens (user_id);
alter table public.image_gens enable row level security;
revoke all on public.image_gens from anon, authenticated;

-- my_keys also reports how many AI images the user has left.
create or replace function public.my_keys()
returns jsonb language sql security definer set search_path = '' stable as $$
  select jsonb_build_object(
    'kling_last4', (select last4 from public.kling_keys where user_id = auth.uid()),
    'elevenlabs_last4', (select last4 from public.elevenlabs_keys where user_id = auth.uid()),
    'free_video_available', not exists (select 1 from public.free_videos where user_id = auth.uid()),
    'images_used', (select count(*) from public.image_gens where user_id = auth.uid())
  )
$$;
