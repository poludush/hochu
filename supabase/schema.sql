-- Схема «Хочу попробовать» для Supabase (PostgreSQL).
--
-- Применение:
--   Supabase Dashboard → SQL Editor → New query → вставить целиком → Run.
--   Скрипт идемпотентен: повторный запуск не падает на существующих объектах.
--
-- Важно:
--   create table if not exists не меняет структуру уже существующей таблицы.
--   Если таблица создана другой версией схемы, её нужно пересоздать вручную.
--
-- Доступ:
--   RLS включён. Политики разрешают select/insert/update/delete только
--   владельцу строки: auth.uid() = user_id. Роль anon доступа не имеет.
--
-- Секреты здесь не хранятся. service_role и пароль БД в клиент не попадают.

begin;

-- 1. Желания
create table if not exists public.wishes (
  id          text primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  title       text not null,
  category    text not null,
  status      text not null default 'want',
  url         text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint wishes_id_len
    check (char_length(id) between 1 and 100),

  constraint wishes_title_len
    check (char_length(btrim(title)) between 1 and 120),

  constraint wishes_category
    check (category in ('food', 'movies', 'books', 'places', 'other')),

  constraint wishes_status
    check (status in ('want', 'tried')),

  constraint wishes_url
    check (
      url is null
      or (url ~* '^https?://' and char_length(url) <= 2048)
    )
);

-- 2. Индекс под выборку «мои желания, новые сверху»
create index if not exists wishes_owner_created_idx
  on public.wishes (user_id, created_at desc);

-- 3. Автоматическое обновление updated_at
create or replace function public.set_wishes_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists wishes_set_updated_at on public.wishes;

create trigger wishes_set_updated_at
before update on public.wishes
for each row
execute function public.set_wishes_updated_at();

-- 4. RLS: доступ только к своим строкам
alter table public.wishes enable row level security;

revoke all on table public.wishes from anon;
revoke all on table public.wishes from public;

grant select, insert, update, delete
  on table public.wishes
  to authenticated;

drop policy if exists wishes_select_own on public.wishes;
create policy wishes_select_own
  on public.wishes
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists wishes_insert_own on public.wishes;
create policy wishes_insert_own
  on public.wishes
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists wishes_update_own on public.wishes;
create policy wishes_update_own
  on public.wishes
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists wishes_delete_own on public.wishes;
create policy wishes_delete_own
  on public.wishes
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 5. Комментарии для Dashboard
comment on table public.wishes is
  'Желания пользователей. Доступ только владельцу через RLS.';

comment on column public.wishes.user_id is
  'Владелец записи, auth.users.id.';

commit;
