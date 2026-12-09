# Архитектурный обзор «Хочу попробовать»

**Исторический обзор версии до Supabase (2026-11-18).** Документ описывает приложение с демо-входом и хранением в `localStorage`: часть дефектов с тех пор исправлена. Актуальное состояние — `README.md`, `PRD.md` и код; этот файл не описывает текущую версию.
**Дата:** 2026-11-18
**Что это:** сверка фактического кода с `PRD.md` и заявленным стеком.
**Режим:** только чтение. Код не изменялся, внешние сервисы не подключались.
**Источник правды:** `src/`, `package.json`, конфиги. `PRD.md` использован как эталон требований.
**Ограничение:** автоматические тесты не запускались — в проекте их нет (`PRD.md:314`); выводы сделаны по коду и по локальной сборке `dist/`.

---

## 0. Короткий ответ

1. **Устройство:** одностраничное React-приложение без роутера. Вся логика каталога, ошибок, фокуса и undo собрана в `src/App.tsx`; данные идут через интерфейс `WishRepository`, единственная реализация которого хранит каталог в `localStorage` (`src/data/wishRepository.ts:19-30`, `src/data/catalog.ts:12-28`).
2. **Стек:** базово совпадает с заявленным — React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui на Radix, `lucide-react` (`README.md:11`, `package.json:12-30`). Но внедрение shadcn/ui частичное: фильтры, скелетон и undo-тост сделаны вручную, а форма построена на нативном `<dialog>`, хотя `PRD.md:323` и `PRD.md:342` утверждают, что все эти элементы переведены на shadcn/ui.
3. **С PRD:** основные функции и тексты совпадают. Есть несколько реальных дефектов и одно архитектурное расхождение: экран всё-таки знает о деталях `localStorage` (`PRD.md:145` против `src/App.tsx:10-17`, `444-520`).
4. **На `localStorage` завязаны:** каталог `hochu.wishes.v1`, резервная копия `hochu.wishes.v1.backup`, демо-сессия `hochu.auth.v1`; подсказка гостя живёт в `sessionStorage` под `hochu.hint.v1`. Полный список — в §8.
5. **Переработка:** полная переработка структуры **не нужна**. Нужна точечная подготовка: разделить «порт» и локальную реализацию, убрать локальные понятия из экрана, вынести состояние из `App.tsx`, заменить демо-вход на настоящий и добавить API-адаптер. План — в §10.

---

## 1. Карта проекта

| Файл / папка | Роль | Подтверждение |
| --- | --- | --- |
| `index.html` | Точка входа, `#root`, viewport, favicon | `index.html:1-17` |
| `src/main.tsx` | Монтирование `<App />` в React 19 `StrictMode` | `src/main.tsx:1-10` |
| `src/App.tsx` | Главный экран: загрузка, каталог, фильтр, undo, ошибки, фокус, форма | `src/App.tsx:61-703` |
| `src/types.ts` | Модель `Wish`, категории, фильтр | `src/types.ts:1-31` |
| `src/data/wishRepository.ts` | Интерфейс репозитория, `localStorage`-реализация, ошибки, backup/reset | `src/data/wishRepository.ts:19-377` |
| `src/data/catalog.ts` | Единственная точка создания репозитория | `src/data/catalog.ts:7-29` |
| `src/components/AddWishSheet.tsx` | Форма добавления и редактирования (нативный `<dialog>`) | `src/components/AddWishSheet.tsx:156-309` |
| `src/components/FilterChips.tsx` | Чипы категорий со счётчиками | `src/components/FilterChips.tsx:14-43` |
| `src/components/WishCard.tsx` | Карточка желания | `src/components/WishCard.tsx:14-132` |
| `src/components/StorageErrorScreen.tsx` | Блокирующий экран ошибки чтения и сброса | `src/components/StorageErrorScreen.tsx:21-128` |
| `src/auth/*` | Демо-вход, только dev | `src/auth/flag.ts:7`, `README.md:105-111` |
| `src/components/auth/*` | Интерфейс демо-входа, профиль, тост | `src/components/auth/AuthHeader.tsx:32-184` |
| `src/components/ui/*` | Сгенерированные shadcn/ui компоненты | `components.json:1-21` |
| `src/index.css` | Токены, Tailwind-слой, стили, адаптив | `src/index.css:1-1444` |

Структура в `README.md:98-127` в целом совпадает с фактической. Одно уточнение: `README.md:125-126` честно перечисляет только реально используемые shadcn-компоненты (`button`, `input`, `label`, `badge`, `alert`), а `PRD.md:342` — нет.

---

## 2. Как устроен интерфейс

### 2.1. Один экран

Роутера нет: `src/main.tsx:6-9` сразу рендерит `App`, в `package.json:12-30` нет `react-router` или другого роутера. Это соответствует `PRD.md:38` («Навигация — один экран, роутера нет»).

Схема экрана (`src/App.tsx:560-702`):

```text
App
├─ header: «Хочу попробовать» + счётчик + (в dev) «Войти»/аватар
├─ system-notice: хранилище недоступно / ошибка действия
├─ FilterChips: Все · N, Еда · N, … Другое · N
├─ main.catalog:
│   ├─ skeleton (пока isLoading)
│   ├─ StorageErrorScreen (если readError)
│   ├─ empty-state (каталог пуст)
│   ├─ empty-state--compact (пустой фильтр)
│   └─ ul.wish-list → WishCard[]
├─ aria-live регион
├─ undo-toast (5 секунд)
├─ FAB «+» (только если есть записи)
└─ AddWishSheet (если открыта и нет readError)
```

### 2.2. Внешний вид

- Токены, палитра и типографика — в `:root` (`src/index.css:4-77`); контентная колонка 560 px (`src/index.css:75`, `.app__inner` — `src/index.css:170-179`), один breakpoint 640 px (`src/index.css:181`, `945`, `1052`).
- Основная вёрстка — CSS-классы в `index.css` (1444 строки), поверх них Tailwind-утилиты в JSX. Это два источника стилей одновременно; `STYLE-CURRENT.md` §13.3 прямо фиксирует, что CSS выигрывает у утилит.
- shadcn/ui используется частично: `Button`, `Badge`, `Input`, `Label`, `Alert` (`src/components/WishCard.tsx:3-4`, `src/components/AddWishSheet.tsx:10-12`, `src/components/StorageErrorScreen.tsx:2-3`).
- Ручные элементы: чипы фильтра — обычные `<button>` (`src/components/FilterChips.tsx:16-40`), скелетон — `<div className="skeleton-card">` (`src/App.tsx:595-600`), undo-тост — свой `<div role="status">` (`src/App.tsx:661-676`), форма и листы входа — нативный `<dialog>` (`src/components/AddWishSheet.tsx:157-163`, `src/components/auth/AuthSheet.tsx:331-332`, `src/components/auth/ProfileSheet.tsx:59-61`).
- 44 px тап-таргеты: кнопки карточки (`src/components/WishCard.tsx:75`, `86`, `115`), чипы (`src/components/FilterChips.tsx:23`), опции категорий (`src/components/AddWishSheet.tsx:231`), FAB (`src/index.css:729+`).
- `prefers-reduced-motion` учтён: подсветка (`src/index.css:361-367`), скелетон (`src/index.css:721-725`), общий сброс анимаций (`src/index.css:1074-1082`).

### 2.3. Доступность

- Один глобальный регион результатов: `role="status" aria-live="polite"` (`src/App.tsx:653-659`), объявления через `announce()` (`src/App.tsx:237-241`).
- Фокус после добавления — на кнопку действия новой карточки (`src/App.tsx:136-167`); после удаления — на следующую карточку или кнопку пустого состояния (`src/App.tsx:169-186`); после закрытия формы — на FAB/кнопку пустого состояния (`src/App.tsx:203-213`); после сброса — на кнопку пустого состояния (`src/App.tsx:215-227`).
- Статус `want` скрыт визуально, но доступен screen reader (`src/components/WishCard.tsx:66-68`); `tried` — зелёная метка с галочкой (`src/components/WishCard.tsx:57-64`). Это соответствует `PRD.md:208-209`.

---

## 3. Как устроена логика

### 3.1. Поток данных

```text
App.tsx
  ├─ openCatalog() → repository + первый load    (src/App.tsx:97-129)
  ├─ repository.add / update / remove / restore / setStatus
  ├─ сначала await запись, потом setItems         (например, src/App.tsx:279-294)
  └─ производные: counts, visibleWishes, пустые состояния
                                                 (src/App.tsx:522-550)
```

- Репозиторий создаётся один раз в `openCatalog()` (`src/data/catalog.ts:12-28`) и хранится в состоянии `App` (`src/App.tsx:62`).
- Экран не импортирует `localStorage` напрямую, но импортирует локальные классы ошибок и использует локальные методы `getRawData`, `hasBackup`, `resetToEmpty` (`src/App.tsx:10-17`, `444-520`).
- Фильтр, счётчики и пустые состояния вычисляются из `items` (`src/App.tsx:522-550`), а не хранятся отдельно.
- Сортировка `want → tried`, внутри — новые сверху, применяется только при загрузке: `sortWishes()` (`src/App.tsx:36-41`) вызывается в `applyLoad()` (`src/App.tsx:243-258`). При добавлении запись кладётся в начало (`src/App.tsx:290`), при смене статуса порядок не пересчитывается (`src/App.tsx:304-308`). Это соответствует `PRD.md:45`.

### 3.2. Операции

| Операция | Что происходит | Подтверждение |
| --- | --- | --- |
| Загрузка | Скелетон → `ready` или `read-error` | `src/App.tsx:97-129`, `243-258`, `594-650` |
| Добавление | `await repository.add` → запись в начало → фильтр «Все» → подсветка 1,5 с → закрытие формы | `src/App.tsx:274-295`, `src/App.tsx:27` |
| Смена статуса | `await setStatus` → замена статуса в массиве; при ошибке статус не меняется | `src/App.tsx:297-314` |
| Удаление | `await remove` → удаление из массива → сброс фильтра при опустении → undo на 5 с | `src/App.tsx:316-353`, `src/App.tsx:28` |
| Undo | `await restore` → возврат с исходными полями | `src/App.tsx:355-379` |
| Редактирование | `await update` → слияние patch в массив | `src/App.tsx:381-411` |
| Ошибка чтения | Блокирующий экран, повтор, скачивание копии, сброс | `src/App.tsx:419-520`, `src/components/StorageErrorScreen.tsx:21-128` |

Принцип «сначала успешная запись, затем интерфейс» (`PRD.md:141`) в целом соблюдён: все обработчики сначала ждут промис репозитория. Исключение — ошибка сохранения при редактировании, см. §7.2.

### 3.3. Ошибки

- **Чтение:** `parseStored()` различает `corrupt` и `unsupported-version`, сохраняет исходную строку (`src/data/wishRepository.ts:95-117`, `176-190`).
- **Недоступное хранилище:** репозиторий переходит в режим памяти (`src/data/wishRepository.ts:128-167`), `App` показывает постоянное предупреждение (`src/App.tsx:574-581`).
- **Ошибка записи:** `persist()` бросает `StorageWriteError`, UI не обновляется (`src/data/wishRepository.ts:198-221`).
- **Сброс:** сначала backup, потом пустой каталог; при сбое backup сброс не выполняется (`src/data/wishRepository.ts:337-375`).
- **Ошибки действий:** общий баннер `actionError` (`src/App.tsx:583-588`).

---

## 4. Как хранятся данные

### 4.1. Формат

```ts
{ version: 1, items: Wish[] }

type Wish = {
  id: string
  title: string        // trim, 1..120
  category: 'food' | 'movies' | 'books' | 'places' | 'other'
  status: 'want' | 'tried'
  createdAt: string    // ISO
  url?: string
}
```

Модель — `src/types.ts:5-12`; формат и сериализация — `src/data/wishRepository.ts:53-56`, `119-122`. Это совпадает с `PRD.md:114-127`.

### 4.2. Ключи

| Ключ | Хранилище | Где | Что лежит |
| --- | --- | --- | --- |
| `hochu.wishes.v1` | `localStorage` | `src/data/wishRepository.ts:3`, `157`, `216`, `235`, `364` | Каталог `{ version: 1, items }` |
| `hochu.wishes.v1.backup` | `localStorage` | `src/data/wishRepository.ts:4`, `331`, `355` | Исходная строка каталога перед сбросом, одна копия |
| `hochu.auth.v1` | `localStorage` | `src/auth/authStore.ts:9`, `src/auth/mockAuthStore.ts:30`, `45`, `66`, `85` | Демо-сессия `{ version: 1, mock: true, email, name, signedInAt }` (`src/auth/authStore.ts:11-17`) |
| `hochu.hint.v1` | `sessionStorage` | `src/components/auth/AuthHeader.tsx:9`, `14`, `22` | Флаг `'1'`: подсказка гостя скрыта до конца вкладки |

Других браузерных хранилищ нет: grep по `src/` не находит `indexedDB`, `document.cookie`, `serviceWorker` или `BroadcastChannel`. Это согласуется с `PRD.md:239` (несколько вкладок вне версии).

### 4.3. Поведение при загрузке

- Нет ключа → пустой каталог, стартовые записи не создаются (`src/data/wishRepository.ts:169-174`); при загрузке ничего не пишется — соответствует `PRD.md:130-132`.
- Валидные записи читаются как есть (`src/data/wishRepository.ts:192-195`).
- Битые данные → `read-error` с исходной строкой (`src/data/wishRepository.ts:176-190`), запись блокируется (`src/data/wishRepository.ts:198-203`).
- `localStorage` недоступен → каталог в памяти, `storage: 'unavailable'` (`src/data/wishRepository.ts:141-167`).

---

## 5. Демо-вход

- Включается только в dev: `AUTH_ENABLED = import.meta.env.DEV` (`src/auth/flag.ts:7`), в `App` подставляется условно (`src/App.tsx:34`, `570`). В локальной production-сборке строк `hochu.auth.v1`/«Демо-вход» нет (проверено grep по `dist/assets/index-B7xB2YBr.js`).
- Четыре шага и мок-аккаунты — `src/components/auth/AuthSheet.tsx` и `src/auth/mockAccounts.ts:11-16`, `85-155`; всё имитация, сети нет (`src/auth/mockAccounts.ts:1-7`).
- Сессия: `localStorage` (`src/auth/mockAuthStore.ts:16-90`) или память в `?demo=1` (`src/auth/useMockAuth.ts:14-20`, `src/auth/memoryAuthStore.ts:10-25`).
- Вход/выход не читают и не пишут желания: в `Wish` нет `ownerId` (`src/types.ts:5-12`), сессия и каталог используют разные модули. Это соответствует `PRD.md:166`, `177-179`.
- Сессию можно подделать через DevTools — это прямо написано в коде (`src/auth/authStore.ts:1-7`) и в `README.md:50-52`. Для настоящего входа это неприемлемо; см. §9.

---

## 6. Соответствие согласованному стеку

Заявленный стек: `README.md:11` — «React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui (Radix UI)». Дополнительно `PRD.md:323` фиксирует `lucide-react` и системные шрифты.

| Что заявлено | Что в коде | Вывод |
| --- | --- | --- |
| React 19 | `react`/`react-dom` `^19.3.1` (`package.json:17-18`), `createRoot` (`src/main.tsx:6-9`) | Совпадает |
| TypeScript | `typescript ~7.0.2` (`package.json:29`), проектные конфиги (`tsconfig.json`, `tsconfig.app.json`) | Совпадает, но `strict` не включён (`tsconfig.app.json:3-27`) — типы работают слабее, чем могли бы |
| Vite | `vite ^8.3.6`, `@vitejs/plugin-react` (`package.json:21-30`), конфиг с алиасом `@` (`vite.config.ts:5-14`) | Совпадает |
| Tailwind CSS v4 | `@import "tailwindcss"` (`src/index.css:1`), плагин (`vite.config.ts:2`, `7`), `tailwindcss ^4.3.5` (`package.json:27`) | Совпадает |
| shadcn/ui (Radix) | `components.json`; сгенерированные компоненты в `src/components/ui/`; `radix-ui`, `class-variance-authority`, `cn` (`package.json:13-16`) | Стек подключён, но внедрён частично (см. ниже) |
| `lucide-react` | `package.json:15`; иконки в `App`, `WishCard`, `AddWishSheet` | Совпадает |
| Системные шрифты | `--font-body` / `--font-display` (`src/index.css:72-73`) | Совпадает |
| Один экран, без роутера | Нет роутера в зависимостях; `src/main.tsx:6-9` | Совпадает |
| Локальное хранение, без сервера | `src/data/catalog.ts:12-28` создаёт только локальный репозиторий; HTTP-клиентов в `package.json` и `src/` нет | Совпадает с текущей версией (`PRD.md:322`) |
| Проверки | `oxlint` (`.oxlintrc.json`, `package.json:26`), ручные сценарии (`PRD.md:300-314`) | Совпадает; автотестов нет |

### 6.1. Где shadcn/ui внедрён не полностью

`PRD.md:323` и `PRD.md:342` говорят, что «кнопки, поле ввода, метки категорий, фильтры, уведомления и скелетон реализованы через компоненты shadcn/ui». Фактически:

- фильтры — обычные `<button>` (`src/components/FilterChips.tsx:16-40`);
- скелетон — самописные `<div>` (`src/App.tsx:595-600`);
- undo-тост — самописный `<div>` (`src/App.tsx:661-676`);
- форма — нативный `<dialog className="sheet">`, а не `src/components/ui/dialog.tsx` (`src/components/AddWishSheet.tsx:157-163`);
- поле ссылки — сырой `<input>`, а не `Input` (`src/components/AddWishSheet.tsx:252-266`);
- в `src/components/ui/` лежат неиспользуемые `checkbox`, `dialog`, `field`, `separator`, `skeleton`, `toggle`, `toggle-group`; это же зафиксировано в `STYLE-CURRENT.md` §13.5.

Это не нарушение стека — библиотека действительно подключена, — а расхождение документации с кодом. `README.md:125-126` описывает фактическое положение точнее, чем PRD.

### 6.2. Про `cn`

В `src/lib/utils.ts:1` экспортируется `cn` из пакета `cn` (`package.json:14`). Это замена привычной пары `clsx` + `tailwind-merge`; для сгенерированных shadcn-компонентов роль та же. На архитектуру не влияет.

---

## 7. Соответствие PRD

### 7.1. Что совпадает

| Требование PRD | Факт в коде |
| --- | --- |
| Один экран, без роутера (`PRD.md:38`) | `src/main.tsx:6-9`; роутера нет |
| Добавление: название, категория, ссылка (`PRD.md:101`) | `src/components/AddWishSheet.tsx:109-143`, `172-287` |
| Редактирование (`PRD.md:102`) | `src/App.tsx:381-411`, `src/components/AddWishSheet.tsx:169`, `303` |
| Пять категорий, включая «Другое» (`PRD.md:104`, `122`) | `src/types.ts:1`, `21-27`; `src/index.css:405` |
| Фильтр и счётчики (`PRD.md:103`) | `src/App.tsx:522-550`, `src/components/FilterChips.tsx:14-43` |
| Статус `want`/`tried`, приглушение (`PRD.md:50`, `105`) | `src/components/WishCard.tsx:21`, `57-69`; `.wish-card--tried` в `src/index.css` |
| Удаление с undo 5 секунд (`PRD.md:106`) | `src/App.tsx:316-379`, `UNDO_MS = 5000` (`src/App.tsx:28`) |
| Сортировка только при загрузке (`PRD.md:45`, `107`) | `src/App.tsx:36-41`, `243-258` |
| Формат и ключ каталога (`PRD.md:117-129`) | `src/data/wishRepository.ts:3`, `53-56`, `119-122` |
| Backup-ключ и один уровень (`PRD.md:138`) | `src/data/wishRepository.ts:4`, `323-375` |
| Ошибка чтения: блокирующий экран, повтор, скачивание, сброс (`PRD.md:84-97`) | `src/components/StorageErrorScreen.tsx:40-127`, `src/App.tsx:419-520` |
| Недоступное хранилище → память + предупреждение (`PRD.md:139`) | `src/data/wishRepository.ts:141-167`; `src/App.tsx:574-581` |
| Сначала запись, потом UI (`PRD.md:141`) | `src/App.tsx:279-294`, `303-308`, `322-338` |
| 44 px, фокус, `aria-live`, reduced motion (`PRD.md:207-216`) | `src/components/WishCard.tsx:75`, `86`, `115`; `src/App.tsx:136-186`, `653-659`; `src/index.css:361-367` |
| Демо-вход только в dev (`PRD.md:170`) | `src/auth/flag.ts:7`; `src/App.tsx:34`, `570` |
| Демо-каталог удалён (`PRD.md:547`) | `src/data/catalog.ts:12-28` создаёт только локальный каталог; `demoWishRepository` отсутствует |
| `ownerId` в модель не добавлен (`PRD.md:166`) | `src/types.ts:5-12` |

### 7.2. Расхождения и дефекты

#### P1. Ошибка сохранения при редактировании оставляет форму «зависшей» и не показывает ошибку в форме

- `App.handleSave()` ловит ошибку `repository.update`, пишет её в общий `actionError` и **не пробрасывает** дальше (`src/App.tsx:396-410`).
- `AddWishSheet.handleSubmit()` сбрасывает `isSubmitting` и показывает `submitError` только в своём `catch` (`src/components/AddWishSheet.tsx:126-142`). Так как `onEdit` завершился успешно (ошибка проглочена), форма остаётся с `isSubmitting = true`: кнопка «Сохранить» заблокирована, подсказки под полем нет.
- Общий баннер `actionError` рендерится в `App` (`src/App.tsx:583-588`), то есть **под** модальным `<dialog>`; пользователь его не видит.
- Итог: при ошибке записи (например, переполнение квоты) редактирование невозможно завершить или повторить без закрытия формы. Это противоречит `PRD.md:82` и `PRD.md:195`.

#### P1. Очистка ссылки при редактировании не сохраняется

- Форма передаёт пустую ссылку как `undefined`: `url: urlTrimmed || undefined` (`src/components/AddWishSheet.tsx:131`).
- `App.handleSave()` сливает patch в локальную карточку: `{ ...item, ...patch }` (`src/App.tsx:398-401`), поэтому `url` локально исчезает.
- `repository.update()` обновляет `url` только если `patch.url !== undefined` (`src/data/wishRepository.ts:283-288`), поэтому в `localStorage` старая ссылка остаётся.
- После перезагрузки ссылка «возвращается». Это расхождение с `PRD.md:102` и `PRD.md:164` (редактируются название, категория и ссылка).

#### P2. Невалидная ссылка блокирует отправку формы, хотя ссылка необязательна

- Кнопка активна, потому что `canSubmit` не учитывает URL (`src/components/AddWishSheet.tsx:80-85`).
- Но `handleSubmit` при невалидном URL делает `return` до вызова `onAdd`/`onEdit` (`src/components/AddWishSheet.tsx:116-121`).
- `PRD.md:78` говорит: ошибка показывается, но кнопка «Добавить» остаётся активной; `PRD.md:189` — «невалидная ссылка показывает ошибку, но не блокирует форму». Текущее поведение фактически блокирует сохранение, пока пользователь не исправит или не очистит ссылку. Нужно либо разрешить сохранение без ссылки, либо явно согласовать изменение PRD.

#### P2. Экран всё-таки знает о деталях `localStorage`

- `PRD.md:145` утверждает: «экран не знает о деталях `localStorage`».
- Фактически `App` импортирует `StorageBackupError` и `StorageResetError` и ветвится по ним (`src/App.tsx:10-17`, `504-516`), вызывает `getRawData()` (`src/App.tsx:445`), `hasBackup()` (`src/App.tsx:475`), `resetToEmpty()` (`src/App.tsx:493`), знает про `storageKind === 'unavailable'` (`src/App.tsx:574-581`) и скачивает «сырую» строку (`src/App.tsx:444-467`).
- Сам интерфейс `WishRepository` содержит локальные понятия: `getRawData(): string | null`, `hasBackup(): boolean`, `resetToEmpty()` (`src/data/wishRepository.ts:27-29`), а `CatalogLoad` — `storage: 'local' | 'unavailable'` (`src/data/wishRepository.ts:6`, `15-17`).
- Для замены на API это главное препятствие: сервер не отдаёт «сырую строку» и не имеет клиентского backup-ключа.

#### P2. Валидация URL на границе данных неполная

- `isWish()` не проверяет `url` вообще (`src/data/wishRepository.ts:78-93`), поэтому в каталог могут попасть записи с `url` любого типа/схемы (из старых данных или после ручной правки `localStorage`).
- `add()` принимает `url` без проверки схемы (`src/data/wishRepository.ts:250-271`); `update()` проверяет только `http(s)://`, но не длину 200 (`src/data/wishRepository.ts:283-288`).
- UI проверяет `http/https` (`src/components/AddWishSheet.tsx:87-93`) и ограничивает ввод 200 символами (`:261`), но это только UI.
- На клиенте `WishCard` страхуется через `new URL()` (`src/components/WishCard.tsx:24-32`), однако для сервера нужна строгая валидация на входе: иначе в данных могут оказаться `javascript:`/`data:`-ссылки и другие нежелательные схемы — это риск при рендере, экспорте и будущих интеграциях.

#### P3. Фокус после редактирования возвращается на FAB, а не на карандаш

- `handleEdit()` ставит `sheetTrigger('fab')` (`src/App.tsx:381-386`), `handleClose()` включает возврат фокуса (`src/App.tsx:413-417`), эффект фокусирует FAB (`src/App.tsx:203-213`).
- Фактический триггер редактирования — кнопка-карандаш (`src/components/WishCard.tsx:72-81`), но фокус возвращается на FAB. `PRD.md:212` перечисляет только FAB и кнопку пустого состояния; для режима редактирования формулировку стоит уточнить в PRD, а поведение — привести к фактическому триггеру.

#### P3. Фокус после удаления при активном фильтре может уходить на FAB

- `handleDelete()` вычисляет соседнюю карточку по индексу в полном `items`, а не в `visibleWishes` (`src/App.tsx:329-345`); затем `deleteFocusRef` ищет карточку по `data-wish-id` (`src/App.tsx:169-186`).
- Если сосед относится к другой категории, он не отрендерен, и фокус падает на `fabRef` (`src/App.tsx:180-182`), хотя `PRD.md:213` требует переводить фокус на следующую карточку.
- Касается клавиатуры и screen reader; визуально удаление работает корректно.

#### P3. Документация расходится с кодом

- `PRD.md:323`, `PRD.md:334`, `PRD.md:342` — «все компоненты переведены на shadcn/ui»; фактически часть интерфейса ручная (см. §6.1).
- `STYLE-CURRENT.md` в шапке говорит о 1415 строках `index.css`, фактически 1444 (документ — снимок от 2026-11-16, код новее).
- `PRD.md:82` и `PRD.md:195` про ошибку редактирования не выполняются из-за P1.
- `PRD.md:189` про невалидную ссылку не выполняется из-за P2.

#### P3. TypeScript без `strict`

- В `tsconfig.app.json:3-27` нет `"strict": true`; при этом включены только `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`. Для проекта с моделями и `null`-состояниями это снижает пользу типов. На стек это не влияет, но перед серверной интеграцией стоит включить.

---

## 8. Всё, что завязано на `localStorage`

### 8.1. Прямые обращения

| Место | Что делает | Строки |
| --- | --- | --- |
| `src/data/wishRepository.ts` | Получает `window.localStorage`; читает/пишет каталог; читает/пишет backup; блокирует запись после ошибки чтения | `:3-4`, `:128-134`, `:141-239`, `:250-375` |
| `src/auth/authStore.ts` | Открывает `window.localStorage` для сессии | `:9`, `:99-105` |
| `src/auth/mockAuthStore.ts` | Читает, сохраняет и удаляет `hochu.auth.v1`; при недоступности хранит сессию в памяти | `:16-90` |
| `src/components/auth/AuthHeader.tsx` | Читает/пишет `hochu.hint.v1` в `sessionStorage` | `:9`, `:12-26` |

### 8.2. Косвенные зависимости

- **Синхронные методы.** `getRawData()` и `hasBackup()` возвращают значение сразу (`src/data/wishRepository.ts:27-28`, `319-335`). Для API они станут асинхронными или исчезнут.
- **«Сырая строка».** `ReadError.raw` и `getRawData()` предполагают, что данные — строка в браузере (`src/data/wishRepository.ts:9-13`, `181-185`; `src/App.tsx:445`). Сервер отдаёт JSON-объекты, а не строку для скачивания.
- **Backup-ключ.** `hasBackup()` и `resetToEmpty()` завязаны на `hochu.wishes.v1.backup` (`src/data/wishRepository.ts:323-375`). В серверной версии backup — задача БД, а не клиента.
- **Режим «память».** `storageKind === 'unavailable'` (`src/data/wishRepository.ts:141-167`; `src/App.tsx:574-581`) — локальная стратегия. Для сервера нужно отдельно решить, что делать при офлайне: блокировать, показывать кэш или разрешать чтение.
- **Демо-сессия.** `hochu.auth.v1` — обычная запись, не защищённая от подделки (`src/auth/authStore.ts:1-17`; `README.md:50-52`). Настоящий вход не должен доверять такому хранилищу.
- **Нет привязки к пользователю.** Каталог не содержит `ownerId` и не зависит от сессии (`src/types.ts:5-12`; `PRD.md:166`, `177-179`). Если добавить сервер, но оставить локальный кэш общим, пользователь A увидит желания пользователя B на том же устройстве. Нужны либо серверная выборка по токену, либо ключи кэша вида `hochu.wishes.v1.<userId>` и очистка при смене аккаунта.
- **Нет синхронизации вкладок.** Нет обработчика `storage` (grep по `src/`); это соответствует `PRD.md:239`, но при сервере и нескольких вкладках понадобится refetch или подписка.
- **Нет cookies, IndexedDB, Service Worker** (grep по `src/`). Только `localStorage` и `sessionStorage`.

### 8.3. Что важно сохранить при переезде

- Ключ `hochu.wishes.v1`, формат `{ version: 1, items }`, backup-ключ — в локальном режиме (`PRD.md:348`; `PRD.md:550`).
- Исходные `id` и `createdAt` при переносе данных в аккаунт, иначе сломается undo и порядок.
- Поведение «сначала запись, потом UI» и отсутствие ложного успеха (`PRD.md:141`).

---

## 9. Что менять, чтобы подключить сервер, БД и настоящий вход

Сначала важная оговорка: `PRD.md:235-248` прямо относит регистрацию, авторизацию и серверное хранение **вне версии**. Их подключение — изменение границ продукта, а не только рефакторинг. Перед реализацией нужно обновить PRD (§5, §8, §10, §11) и согласовать новые тексты ошибок. Иначе мы нарушим правило «тексты из PRD — дословно».

### 9.1. Целевая схема

```text
main.tsx
  └─ AuthProvider (сессия, 401, выход)
       └─ App
            ├─ useCatalog()      — загрузка, ошибки, pending
            ├─ useWishActions()  — add/update/status/delete/undo
            └─ repository: WishRepository
                 ├─ LocalWishRepository  (офлайн/dev, localStorage)
                 └─ ApiWishRepository    (fetch → сервер → БД)
```

Ключевая идея: `App` и компоненты не должны знать, откуда пришли данные. Сейчас это почти так, но локальные методы и типы ошибок протекают в экран (§7.2, P2).

### 9.2. Файлы и конкретные изменения

| Файл | Что именно сделать | Зачем |
| --- | --- | --- |
| `src/data/wishRepository.ts` | Оставить доменные типы, `WishRepository`, ошибки; вынести локальную реализацию в отдельный файл; убрать `getRawData`/`hasBackup`/`resetToEmpty` из базового порта (или сделать отдельной capability `LocalRecovery`); добавить `signal?: AbortSignal`; расширить ошибки (`network`, `unauthorized`, `conflict`, `server`) | Отделить домен от `localStorage`; экран перестанет зависеть от локальных понятий |
| `src/data/localWishRepository.ts` (новый) | Перенести текущую реализацию `createLocalWishRepository` без изменения поведения и ключей | Сохранить локальный режим и данные |
| `src/data/apiWishRepository.ts` (новый) | Реализовать те же методы через HTTP: `load`, `add`, `update`, `setStatus`, `remove`, `restore`; валидировать ответ; не принимать `id`/`createdAt` от клиента | Подключить сервер без правок экранов |
| `src/data/httpClient.ts` (новый) | `fetch`-обёртка: базовый URL из env, `credentials`, JSON, таймауты/abort, нормализация ошибок, повтор для идемпотентных GET | Одно место для сети и ошибок |
| `src/data/catalog.ts` | Заменить `openCatalog()` на фабрику `openCatalog({ mode, auth })`; возвращать `{ repository, load, capabilities }`; по умолчанию — local | Единственная точка выбора адаптера |
| `src/App.tsx` | Принимать сессию; не рендерить каталог без входа (если так решено); маппить новые ошибки на экраны; убрать прямые `getRawData`/`hasBackup`/`resetToEmpty` или скрыть их за capability; добавить pending-состояния; при 401 — на вход; при конфликте — refetch | Убрать локальные детали и добавить сетевые состояния |
| `src/components/StorageErrorScreen.tsx` | Разделить локальное восстановление (скачать копию, backup, сброс) и серверную ошибку (повторить, войти заново); новые тексты — только после согласования PRD | Сейчас экран предлагает действия, которых у сервера нет |
| `src/components/AddWishSheet.tsx` | Пробрасывать ошибку сохранения в форму (см. P1); исправить очистку URL (P1); решить судьбу необязательной ссылки (P2); добавить серверные ошибки валидации; сохранить 44 px и тексты | Форма должна показывать ошибку и не зависать |
| `src/components/WishCard.tsx` | Добавить `pending`/`disabled` для асинхронных статуса и удаления; визуал не менять | Не допускать двойных запросов и ложного успеха |
| `src/auth/authStore.ts` | Заменить `MockSession` на реальную сессию (`id`, `email`, `name`, `expiresAt`); убрать `mock: true`; решить, где хранить токен (лучше httpOnly cookie, а не `localStorage`) | Настоящий вход и безопасность |
| `src/auth/mockAuthStore.ts` | Оставить только для dev или удалить из production-графа | Сейчас это единственный источник `hochu.auth.v1` |
| `src/auth/memoryAuthStore.ts` | Оставить для `?demo=1` или удалить вместе с демо-режимом | Не путать демо и настоящую сессию |
| `src/auth/mockAccounts.ts` | Убрать из production; имитации кода/Google оставить только как dev-fixture | Сейчас это имитация, а не вход (`:1-7`) |
| `src/auth/useMockAuth.ts` | Переименовать в `useAuth`; добавить `loading`, `refresh`, обработку 401; убрать `?demo=1` из боевого пути | Сессия должна быть асинхронной и проверяемой сервером |
| `src/auth/flag.ts` | Убрать `AUTH_ENABLED = DEV` (вход должен быть всегда) или заменить на `VITE_AUTH_MODE` | Сейчас в production входа нет вообще |
| `src/components/auth/AuthHeader.tsx` | Показывать реального пользователя; сохранить подсказку гостя и `hochu.hint.v1`; заменить текст «Желания остались на устройстве» на согласованный | Тексты и поведение входа меняются |
| `src/components/auth/AuthSheet.tsx` | Заменить `simulateSendCode`/`simulateVerifyCode`/`simulateGoogleConnect` на API-вызовы; сохранить четыре шага и тексты; ошибки — по кодам сервера | Настоящий вход |
| `src/components/auth/ProfileSheet.tsx` | Показывать реальные имя/почту; выход — через API; подтверждение сохранить | Настоящий профиль |
| `src/main.tsx` | Обернуть `App` в `AuthProvider` (если он появится) | Единая сессия для шапки и каталога |
| `src/types.ts` | Не добавлять `ownerId` в клиентскую модель без явного решения; при необходимости добавить `updatedAt`/`deletedAt`/`version` для конфликтов | `PRD.md:166` защищает модель; сервер может хранить `user_id` у себя |
| `vite.config.ts` | Добавить proxy `/api` для dev или `VITE_API_URL`; при необходимости — `envPrefix` | Локальная разработка с сервером |
| `src/vite-env.d.ts` (новый) | Типы для `VITE_*` | Сейчас файла нет; `import.meta.env` типизируется только через `vite/client` |
| `package.json` | Добавить только необходимое (например, тестовый раннер); state-библиотека не нужна | Не усложнять стек |
| `src/data/importLocalWishes.ts` (новый) | Одноразовый импорт: прочитать `hochu.wishes.v1`, проверить, отправить на сервер идемпотентно, сохранить backup, показать отчёт | Не потерять данные при первом входе |
| `PRD.md`, `README.md`, `DESIGN.md`, `STYLE-CURRENT.md` | Обновить §5/§8/§10/§11, структуру и утверждения о shadcn | Документация должна соответствовать коду |

### 9.3. Контракт API (эскиз)

| Метод `WishRepository` | HTTP | Примечание |
| --- | --- | --- |
| `load()` | `GET /api/wishes` | Возвращает массив; сервер фильтрует по пользователю из токена |
| `add()` | `POST /api/wishes` | `id`, `createdAt` присваивает сервер; `ownerId` из тела не принимается |
| `update()` | `PATCH /api/wishes/:id` | Частичное обновление; сервер валидирует title/category/url |
| `setStatus()` | `PATCH /api/wishes/:id` | `{ status }` |
| `remove()` | `DELETE /api/wishes/:id` | Мягкое удаление (`deleted_at`) — чтобы работал undo |
| `restore()` | `POST /api/wishes/:id/restore` | Идемпотентно; 404/409 — понятные ошибки |
| `getRawData()` | `GET /api/wishes/export` (опционально) | Не «сырая строка localStorage», а согласованный экспорт |
| `hasBackup()` / `resetToEmpty()` | — | В серверном режиме не нужны; backup — задача БД/админа |

Ошибки: `401` → экран входа; `403` → «нет доступа»; `404` → запись уже удалена; `409` → конфликт версий, refetch; `5xx`/таймаут → «не удалось сохранить», UI не меняется.

### 9.4. Схема БД (эскиз)

```sql
users (
  id uuid primary key,
  email text unique not null,
  name text not null,
  created_at timestamptz not null
)

wishes (
  id uuid primary key,
  user_id uuid not null references users(id),
  title text not null check (char_length(title) between 1 and 120),
  category text not null check (category in ('food','movies','books','places','other')),
  status text not null check (status in ('want','tried')),
  url text,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz
)

create index wishes_user_list_idx
  on wishes (user_id, deleted_at, status, created_at desc);
```

- `deleted_at` нужен для 5-секундного undo; физическое удаление — отдельной задачей.
- `url` проверять на `http/https` и длину 200 на сервере, а не только в форме.
- `ownerId` не приходит с клиента: пользователь определяется сессией.
- Для входа: `login_codes` (хэш кода, TTL, попытки) и `sessions` (хэш токена, TTL) — по аналогии с текущими константами `src/auth/mockAccounts.ts:11-16`, но на сервере.

### 9.5. Что будет с локальными данными

1. Пользователь открывает новую версию с существующим `hochu.wishes.v1`.
2. Приложение показывает явный выбор: «Перенести желания в аккаунт» / «Оставить только на устройстве».
3. Импорт читает ключ, проверяет той же `isWish`-схемой, отправляет записи с исходными `id`/`createdAt` (идемпотентно), сохраняет `hochu.wishes.v1.backup` и не удаляет локальные данные до успешного ответа.
4. При ошибке импорта локальные данные и backup остаются; повтор возможен.
5. После успеха — серверный режим; локальный ключ можно оставить как офлайн-кэш, но с ключом по пользователю.

Это новая функция (сейчас `PRD.md:245` исключает экспорт/импорт), поэтому её нужно согласовать отдельно.

---

## 10. Нужна ли переработка структуры

**Полная переработка не нужна.** Текущая структура рабочая и уже имеет правильный шов: `WishRepository` (`src/data/wishRepository.ts:19-30`) и единственная точка создания (`src/data/catalog.ts:12-28`). Это позволяет заменить локальную реализацию на API без переписывания карточек и стилей.

**Нужна точечная переработка** по трём причинам:

1. Порт содержит локальные методы и типы (`getRawData`, `hasBackup`, `resetToEmpty`, `storage: 'unavailable'`), из-за чего экран знает о `localStorage` (`src/App.tsx:10-17`, `444-520`).
2. Почти вся логика собрана в `App.tsx` (705 строк): загрузка, мутации, undo, фокус, ошибки, разметка. С сетью и авторизацией это станет трудно сопровождать.
3. Демо-вход — отдельная dev-ветка (`src/auth/flag.ts:7`, `src/App.tsx:34`), а не полноценная сессия; каталог от неё не зависит (`src/types.ts:5-12`).

### План (с сохранением функций, оформления и данных)

#### Этап 0. Зафиксировать текущее поведение и исправить дефекты

- Исправить дефекты P1–P2 из §7.2: `src/App.tsx`, `src/components/AddWishSheet.tsx`, `src/data/wishRepository.ts`.
- Добавить минимальные тесты на чистые функции: `sortWishes`, `desiresWord`, `parseStored`, `isWish`, `validateUrl` (сейчас тестов нет — `PRD.md:314`).
- Привести `PRD.md:323/342` и `STYLE-CURRENT.md` в соответствие с кодом (или, наоборот, доделать shadcn-компоненты).
- **Данные и вид не меняются.** Ключи, формат, тексты, CSS — без изменений.

#### Этап 1. Разделить порт и локальную реализацию

- `src/data/wishRepository.ts`: доменные типы + ошибки + базовый порт.
- `src/data/localWishRepository.ts`: текущая реализация.
- `src/data/localRecovery.ts`: `getRawData`, `hasBackup`, `resetToEmpty`.
- `src/data/catalog.ts`: фабрика с `mode: 'local' | 'api'`.
- `src/App.tsx`: использует capability, а не конкретные методы.
- **Приёмка:** все четыре сценария `PRD.md:254-294` проходят, ключи и формат не изменились.

#### Этап 2. Вынести состояние из `App.tsx`

- `src/catalog/useCatalog.ts`: `idle/loading/ready/read-error/network/unauthorized`, `items`, `filter`, `counts`.
- `src/catalog/useWishActions.ts`: add/update/status/delete/undo, pending, ошибки.
- `src/catalog/useFocusReturn.ts` (или оставить в `App`): фокус после добавления/удаления/закрытия.
- `App.tsx` становится композицией и разметкой; классы и порядок блоков сохраняются.
- **Приёмка:** визуальный diff отсутствует; `PRD.md:207-216` и `PRD.md:300-314` проходят.

#### Этап 3. Настоящий вход

- `src/auth/authClient.ts` + `useAuth.ts`; `AuthProvider` в `main.tsx`.
- Заменить `simulate*` на API; сохранить четыре шага и тексты `AuthSheet`.
- `AuthHeader` показывает реального пользователя; `hochu.hint.v1` можно сохранить.
- `App` получает сессию; 401 → вход; каталог не показывается без сессии (если так решено).
- **Приёмка:** вход/выход/перезагрузка; каталог не теряется при выходе; чужие данные недоступны; сессию нельзя подделать из `localStorage`.

#### Этап 4. API и БД

- `src/data/apiWishRepository.ts`, `src/data/httpClient.ts`, `vite.config.ts` (proxy/env), `src/vite-env.d.ts`.
- Серверная схема из §9.4; миграции — в серверном репозитории.
- **Приёмка:** все сценарии PRD по сети; ошибки 401/409/5xx не дают ложного успеха; undo 5 секунд работает через soft delete.

#### Этап 5. Перенос локальных данных и уборка

- `src/data/importLocalWishes.ts`; явный сценарий импорта.
- Удалить/переместить mock-модули из production-графа.
- Удалить неиспользуемые `src/components/ui/*` или начать их реально использовать (это отдельное решение по PRD §12).
- Обновить PRD/README/DESIGN/STYLE-CURRENT.

### Что сохраняется на всех этапах

- Тексты PRD — дословно (`AGENTS.md`).
- `src/types.ts` — без `ownerId` и без изменения полей без явного запроса (`PRD.md:166`).
- Ключи `hochu.wishes.v1`, `hochu.wishes.v1.backup`, `hochu.auth.v1`, `hochu.hint.v1` — в локальном режиме.
- Сортировка `want → tried` и «новые сверху» только при загрузке (`src/App.tsx:36-41`, `243-258`).
- Сброс фильтра после добавления/опустения (`src/App.tsx:291`, `341-343`).
- Тайминги 1500/5000 мс (`src/App.tsx:27-28`).
- 44 px, фокус, `aria-live`, reduced motion (`src/components/WishCard.tsx:75`, `115`; `src/App.tsx:653-659`; `src/index.css:361-367`).
- Токены и классы `src/index.css`; один экран и 560 px.

---

## 11. Итоговый вердикт

- **Интерфейс:** один экран, mobile-first, CSS-токены + Tailwind, частично shadcn/ui; логика отображения состояний ясная (`src/App.tsx:594-650`).
- **Логика:** репозиторий + локальное состояние в `App`; операции идут «сначала запись, потом UI»; сортировка и фильтры соответствуют PRD.
- **Хранение:** один каталог в `localStorage`, одна backup-копия, демо-сессия и подсказка; других хранилищ нет.
- **Стек:** соответствует заявленному; главное расхождение — неполное внедрение shadcn/ui и отсутствие `strict` в TypeScript.
- **PRD:** в основном соблюдён; есть два функциональных дефекта (ошибка редактирования, очистка URL), спорное поведение необязательной ссылки и «протекание» `localStorage` в экран.
- **Переработка:** полная не нужна; нужна поэтапная подготовка из §10. Если сервер появится не скоро, достаточно Этапа 0 — текущая версия сохраняет свои функции и данные.

---

## 12. Ограничения обзора

- Код не изменялся; записан только этот файл.
- Автотесты не запускались: в проекте их нет (`PRD.md:314`), а ручные сценарии требуют браузера.
- Номера строк — по состоянию на 2026-11-18; после правок они могут сдвинуться.
- Проверка production-бандла ограничена локальным `dist/`: в `dist/assets/index-B7xB2YBr.js` нет строк `hochu.auth.v1` и «Демо-вход», что подтверждает выпадение демо-входа из production-сборки.
