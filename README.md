# «Хочу попробовать» — v3 (Supabase)

Личный каталог того, что хочется попробовать: еда, фильмы, книги, места и
другое. Один экран, фильтр по категориям, статус «Хочу попробовать» /
«Попробовано», добавление через bottom sheet, удаление с отменой.

Вход обязателен: без сессии показывается экран входа. Вход — по почте и
паролю; пользователей создаёт владелец проекта в Supabase Dashboard. Желания
хранятся в Supabase и привязаны к аккаунту, поэтому доступны на разных
устройствах. Старые записи из `localStorage` можно перенести в аккаунт.

Стек: React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui (Radix UI),
`@supabase/supabase-js`. Иконки — `lucide-react`, шрифты — системные.

Продуктовая спецификация — в [PRD.md](./PRD.md), устройство данных и
миграции — в [ARCHITECTURE.md](./ARCHITECTURE.md).

## Демо-доступ

Регистрации в приложении нет: пользователей создаёт владелец проекта.
Для проверки используется отдельный демонстрационный аккаунт.

- **Почта и пароль:** выданы в форме сдачи, в комментарии для проверяющего.
  В репозитории они не хранятся.
- В аккаунте уже есть тестовые желания: разные категории и оба статуса.
- Данные вымышленные, личной информации нет.

Как войти:

1. Откройте https://poludush.github.io/hochu/
2. Нажмите «Войти».
3. Введите почту и пароль демо-аккаунта.
4. После входа откроется каталог с желаниями.

Что можно проверить:

- фильтр по категориям;
- добавление желания;
- смену статуса «Хочу попробовать» → «Попробовано»;
- удаление с отменой;
- сохранение после перезагрузки страницы;
- выход через профиль.

## Настройка Supabase

1. Создайте проект в Supabase.
2. Выполните [supabase/schema.sql](./supabase/schema.sql) в SQL Editor.
3. В **Authentication → Sign In / Up** (или **Providers → Email**) оставьте вход по почте и паролю включённым и выключите **Allow new users to sign up**: регистрации из приложения нет.
4. Создайте пользователей в **Authentication → Users → Add user**: почта, пароль и галочка **Auto Confirm User**. Пользователей заводит владелец проекта. Для проверки изоляции создайте двух, а для демонстрации — отдельный аккаунт (см. «Демо-доступ»).
5. В **Authentication → URL Configuration** укажите адрес приложения (для локальной проверки достаточно Site URL `http://localhost:5173`).
6. Убедитесь, что у таблицы `wishes` включён Data API (бейдж не
   «API DISABLED»).

Письма и SMTP для входа больше не нужны: код на почту не отправляется. Шаблон `{{ .Token }}` из прежней версии можно не настраивать.

Подробная проверка RLS — в [supabase/README.md](./supabase/README.md).

## Переменные окружения

Скопируйте `.env.example` в `.env.local`:

```bash
cp .env.example .env.local
```

Заполните значения из **Project Settings → API**:

```dotenv
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable/anon key>
```

`service_role` key в клиент не добавляйте: он обходит RLS.

В `.env.example` также перечислены переменные для smoke-тестов:
`SMOKE_TEST_EMAIL`, `SMOKE_TEST_PASSWORD` и `SMOKE_BASE_URL`. Значения
храните только в `.env.local` или в GitHub Secrets: без префикса `VITE_`
они не попадают в клиентскую сборку.

Если переменные не заданы, приложение показывает экран «Не настроено
подключение к Supabase» и **не** переключается молча в локальный режим.

### «Не удалось выполнить запрос» или «Ключ Supabase не подходит к проекту»

Значит, Supabase отклонил ключ или запрос. Проверьте по порядку:

1. `VITE_SUPABASE_URL` и ключ взяты из **одного** проекта. Ref в URL
   (`https://<ref>.supabase.co`) должен совпадать с ref проекта, где
   созданы тестовые пользователи.
2. Ключ скопирован целиком из **Project Settings → API Keys →
   Publishable key** (в старых проектах — `anon public`).
3. После правки `.env.local` dev-сервер перезапущен: Vite читает
   переменные окружения только при старте.
4. В консоли браузера (DevTools → Console) видно техническое сообщение
   Supabase — в dev-сборке оно логируется с префиксом `[hochu]`.

Проверить пару URL + ключ без запуска приложения можно так (ключ не
печатается):

```bash
set -a && . ./.env.local && set +a
curl -s -o /dev/null -w '%{http_code}\n' \
  "$VITE_SUPABASE_URL/auth/v1/health" \
  -H "apikey: $VITE_SUPABASE_PUBLISHABLE_KEY"
```

`200` — пара рабочая. `401` — ключ не от этого проекта или отозван.

### «Неверная почта или пароль» или «Почта не подтверждена»

1. Пользователь существует в **Authentication → Users**, у него задан пароль и стоит подтверждение почты. Если нет — создайте заново или задайте пароль через меню пользователя.
2. Пароль — не короче 6 символов; при создании в Dashboard проверьте раскладку и отсутствие пробелов.
3. Для входа не нужны письма и SMTP: код на почту не отправляется. Ограничения встроенного почтового сервиса на вход не влияют.
4. Неверная пара и неизвестная почта дают одинаковый текст — так Supabase не раскрывает, существует ли аккаунт.

## Локальный запуск

В системе нет Node.js в `PATH`, поэтому в `.tools/node` лежит отдельная копия
Node.js v24.22.2 (официальная сборка с nodejs.org, вместе с npm).

```bash
./dev.sh            # dev-сервер на http://localhost:5173
./build.sh          # production-сборка в dist/
```

Скрипты сами подставляют `.tools/node/bin` в `PATH` — менять `~/.zshrc` не нужно.

Если папки `.tools/` нет (например, в копии проекта), установите Node.js 24,
выполните `npm install`, затем `npm run dev` или `npm run build`.

- Приложение: http://127.0.0.1:5173/
- Первый запуск: экран входа. После входа — пустой каталог.
- Вход: почта и пароль. Пользователи создаются в Supabase Dashboard (Authentication → Users) с галочкой Auto Confirm User.
- Выход — в профиле, в шапке. Желания остаются в аккаунте.
- Google-вход пока не реализован.

Переустановка зависимостей (после правки `package.json`):

```bash
export PATH="$PWD/.tools/node/bin:$PATH"
npx pnpm install    # или: npm install
```

Папка `.tools/` добавлена в `.gitignore` и не попадает в репозиторий.

### Если Node.js появится в системе

Удалите `.tools/` и запускайте напрямую `npm run dev` / `npm run build`.
Важно: Node.js, встроенный в DeepSeek Harness, для этого проекта **не подходит** —
он подписан с hardened runtime без `disable-library-validation` и не может
загружать нативные модули вроде `@rolldown/binding-darwin-arm64`, из-за чего
`vite build` падает с `Cannot find module '@rolldown/binding-darwin-universal'`.

## Тесты

Юнит-тесты (Vitest, без браузера):

```bash
export PATH="$PWD/.tools/node/bin:$PATH"
npm test            # один прогон, 23 файла / 129 тестов
npm run test:watch  # режим разработки
```

Smoke-тесты (Playwright, настоящий Chromium по опубликованному адресу):

```bash
# один раз: установить браузер
npx playwright install chromium

npm run test:smoke         # без окна браузера
npm run test:smoke:headed  # с видимым браузером
```

Для входа smoke использует отдельный тестовый аккаунт. Данные берутся из
`.env.local`:

```dotenv
SMOKE_TEST_EMAIL=...
SMOKE_TEST_PASSWORD=...
```

`SMOKE_BASE_URL` необязателен: по умолчанию проверяется
`https://poludush.github.io/hochu/`. Для локальной сборки:
`http://localhost:4173/hochu/`. Значения не печатаются в журнал.

Где смотреть, на каком шаге остановился тест:

- в терминале — файл и строка упавшего шага;
- `npx playwright show-report` — HTML-отчёт со скриншотами;
- `test-results/.../trace.zip` — покадровый trace:
  `npx playwright show-trace test-results/.../trace.zip`.

В CI smoke запускается после деплоя, trace отключён (в нём были бы видны
введённые значения), отчёт лежит в артефакте `playwright-report`.

## Линт и сборка

```bash
export PATH="$PWD/.tools/node/bin:$PATH"
npm run lint        # oxlint
./build.sh          # tsc -b && vite build
```

Сейчас линтер даёт одно известное предупреждение в `AddWishSheet.tsx`
(`react(set-state-in-effect)`); ошибок нет. В production-сборке нет
демо-кода и текстов демо-входа.

## Данные и ошибки

- Основное хранилище: Supabase, таблица `public.wishes`.
- Доступ: RLS `auth.uid() = user_id`; `anon` не имеет прав на таблицу.
- Сессия: `supabase-js` хранит её в `localStorage` под ключом
  `sb-<ref>-auth-token`.
- Старый каталог `hochu.wishes.v1` после входа можно перенести в аккаунт.
  После переноса ключ **не удаляется** и не изменяется — остаётся аварийной
  копией. Повторный перенос не создаёт дублей.
- Флаг `local_migrated` хранится в `user_metadata`, новых ключей
  `localStorage` нет.
- Ошибка сети/сессии: экран «Не удалось загрузить желания» с «Повторить» и
  «Войти заново».
- Ошибка записи: операция не применяется визуально; форма добавления остаётся
  открытой с введёнными значениями, статус не меняется, удалённая карточка
  остаётся.
- Удаление сохраняется сразу, undo доступен 5 секунд.
- Два устройства: last-write-wins, без realtime.

## Проверка перед публикацией

В репозитории и истории коммитов не должно быть ключей, паролей и личных
данных. Быстрая проверка:

```bash
git ls-files | grep -E '(^|/)\.env'   # ожидается только .env.example
gitleaks detect --source . --log-opts="--all" --redact
```

`gitleaks` ставится через `brew install gitleaks` или берётся готовым
бинарником из GitHub Releases.

Ожидается: в git только `.env.example`, gitleaks не находит утечек.
`.env.local` игнорируется через `.gitignore` и в историю не попадает.

Проверить, какие адреса авторов видны в публичной истории:

```bash
git log --all --format='%an <%ae>' | sort -u
```

Если не хотите публиковать личный адрес, для будущих коммитов используйте
GitHub noreply (`ID+ник@users.noreply.github.com`).

В публичную сборку попадают только `VITE_SUPABASE_URL` и
`VITE_SUPABASE_PUBLISHABLE_KEY`. `service_role`, пароль базы, SMTP и
`SMOKE_TEST_*` в клиент не добавляются.

Тестовые данные вымышленные: не добавляйте в демонстрационный аккаунт
реальные почты, адреса и телефоны.

## Структура

```text
src/
  App.tsx                         сессия, экран входа, каталог, undo, ошибки
  types.ts                        Wish, CategoryId, Status, категории
  index.css                       токены, Tailwind-слой, стили и адаптив
  lib/
    supabase.ts                   createClient, проверка env
  auth/
    useAuth.ts                    сессия, вход по паролю, выход
    identity.ts                   почта, имя, инициал
    messages.ts                   русские тексты ошибок Supabase
    mock*.ts, flag.ts             старые демо-модули, не импортируются
  data/
    catalog.ts                    открытие облачного каталога
    wishRepository.ts             интерфейс, локальный репозиторий, чтение для миграции
    supabaseWishRepository.ts     публикация желаний в public.wishes
    localMigration.ts             bulk-upsert и local_migrated
  components/
    AuthGate.tsx                  блокирующий экран входа
    MigrationSheet.tsx            перенос локальных желаний
    CloudErrorScreen.tsx          сеть/сессия
    ConfigErrorScreen.tsx         отсутствует env
    AddWishSheet.tsx              форма добавления (bottom sheet)
    FilterChips.tsx               чипы категорий со счётчиками
    WishCard.tsx                  карточка желания
    auth/
      AuthHeader.tsx              кнопка профиля
      AuthSheet.tsx               форма входа: почта и пароль
      ProfileSheet.tsx            профиль и подтверждение выхода
      Toast.tsx                   короткое уведомление
    ui/                           shadcn/ui; в интерфейсе используются
                                  button, input, label, badge, alert
supabase/
  schema.sql                      таблица, RLS, политики, триггер
  README.md                       проверка схемы и RLS
```
