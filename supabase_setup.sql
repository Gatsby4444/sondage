-- ============================================================
-- NeoVibe — The Social Reset : configuration de la base Supabase
-- À exécuter UNE FOIS dans : Dashboard Supabase → SQL Editor → New query
-- ============================================================

-- 1) Table des réponses ---------------------------------------------------
create table if not exists public.responses (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  pseudo          text not null,
  fingerprint     text,
  session_id      text,
  networks        jsonb not null default '[]'::jsonb,
  answers         jsonb not null default '{}'::jsonb,
  general_answers jsonb not null default '[]'::jsonb,
  demographics    jsonb not null default '{}'::jsonb,
  email           text
);

-- Anti-spam : empêche deux soumissions depuis le même navigateur (cookie de session)
create unique index if not exists responses_session_id_key
  on public.responses (session_id)
  where session_id is not null;

-- 2) Row Level Security ---------------------------------------------------
alter table public.responses enable row level security;

-- Le visiteur du sondage peut insérer une réponse.
-- (anon ET authenticated : évite l'échec si un admin connecté ouvre le sondage
--  dans le même navigateur — sa session Supabase est alors active.)
drop policy if exists "anon_insert_responses" on public.responses;
create policy "anon_insert_responses"
  on public.responses for insert to anon, authenticated
  with check (true);

-- L'admin CONNECTÉ (Supabase Auth) peut lire et supprimer.
drop policy if exists "auth_select_responses" on public.responses;
create policy "auth_select_responses"
  on public.responses for select to authenticated
  using (true);

drop policy if exists "auth_delete_responses" on public.responses;
create policy "auth_delete_responses"
  on public.responses for delete to authenticated
  using (true);

-- 3) Droits Data API (au cas où la table n'est pas auto-exposée) ----------
grant insert on public.responses to anon, authenticated;
grant select, delete on public.responses to authenticated;

-- 4) RPC anti-spam : renvoie seulement un booléen (pas d'accès aux lignes) -
create or replace function public.already_participated(fp text, sid text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.responses
    where (sid is not null and session_id = sid)
       or (fp  is not null and fingerprint = fp)
  );
$$;

revoke all on function public.already_participated(text, text) from public;
grant execute on function public.already_participated(text, text) to anon, authenticated;

-- 5) RPC email : remplit l'email uniquement s'il est encore vide ----------
create or replace function public.attach_email(rid uuid, mail text)
returns void
language sql
security definer
set search_path = public
as $$
  update public.responses
     set email = mail
   where id = rid
     and (email is null or email = '');
$$;

revoke all on function public.attach_email(uuid, text) from public;
grant execute on function public.attach_email(uuid, text) to anon, authenticated;

-- ============================================================
-- Terminé. Crée ensuite ton utilisateur admin :
--   Dashboard → Authentication → Users → Add user
--   (email + mot de passe ; "Auto Confirm User" coché)
-- ============================================================
