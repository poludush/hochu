# Supabase: схема и проверка доступа

## Применение схемы

1. Откройте **SQL Editor → New query**.
2. Вставьте весь [schema.sql](./schema.sql).
3. Нажмите **Run**.
4. Ожидается `Success. No rows returned`.

Скрипт идемпотентен: повторный запуск не падает на существующих политиках,
триггере и индексе. Но структуру уже существующей таблицы
`create table if not exists` не меняет.

## Что создаётся

- таблица `public.wishes`;
- индекс `wishes_owner_created_idx` по `(user_id, created_at desc)`;
- функция `public.set_wishes_updated_at()` и триггер `wishes_set_updated_at`;
- RLS на таблице;
- `revoke all` для `anon` и `public`;
- `grant select, insert, update, delete` для `authenticated`;
- четыре политики: `wishes_select_own`, `wishes_insert_own`,
  `wishes_update_own`, `wishes_delete_own`.

## Проверка после применения

### Одна сводка

```sql
select
  (select count(*)
     from information_schema.columns
    where table_schema = 'public'
      and table_name = 'wishes') as columns,
  (select relrowsecurity
     from pg_class
    where oid = to_regclass('public.wishes')) as rls_enabled,
  (select count(*)
     from pg_policies
    where schemaname = 'public'
      and tablename = 'wishes') as policies,
  (select count(*)
     from pg_trigger
    where tgrelid = to_regclass('public.wishes')
      and not tgisinternal) as triggers,
  (select count(*)
     from pg_indexes
    where schemaname = 'public'
      and tablename = 'wishes') as indexes,
  (select count(*)
     from pg_constraint
    where conrelid = to_regclass('public.wishes')) as constraints;
```

Ожидается:

| columns | rls_enabled | policies | triggers | indexes | constraints |
|---|---|---|---|---|---|
| 8 | true | 4 | 1 | 2 | 7 |

### Политики

```sql
select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename = 'wishes'
order by policyname;
```

У всех четырёх политик роль должна быть `{authenticated}`, а в `qual` и
`with_check` — условие с `auth.uid()` и `user_id`.

### Права ролей

```sql
select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'wishes'
order by grantee, privilege_type;
```

Ожидается `authenticated` с `SELECT`, `INSERT`, `UPDATE`, `DELETE`.
Роли `anon` в списке быть не должно.

### Data API

В **Table Editor → wishes** не должно быть бейджа **API DISABLED**.
Если он есть, включите Data API для таблицы или проверьте
**Project Settings → Data API → Exposed schemas**: `public` должен быть
в списке.

## Проверка изоляции двумя аккаунтами

1. Войдите аккаунтом A, добавьте 2–3 желания.
2. Выйдите.
3. Войдите аккаунтом B.
4. **Ожидается:** пустой каталог, записи A не видны.
5. Добавьте желание под B.
6. Вернитесь в A — запись B не должна появиться.

Table Editor и SQL Editor работают от административной роли и обходят RLS:
видеть все строки там — нормально. Настоящая проверка — вход через приложение
с publishable key.

## Красные флаги

- RLS `Disabled`;
- политика с ролью `anon` или `public`;
- политика с условием `true`;
- `anon` в списке прав таблицы;
- бейдж `API DISABLED` у `wishes`.
