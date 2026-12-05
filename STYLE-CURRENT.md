# Текущий визуальный стиль — «Хочу попробовать»

**Статус:** снимок текущей реализации, сверен с кодом 2026-12-05.
**Источник:** `src/index.css` (1563 строки), `src/App.tsx`, `src/components/*`.
**Отношение к DESIGN.md:** целевая система из `DESIGN.md` в целом реализована. Отдельные расхождения и незакрытые места перечислены в §13 — они описывают то, что в коде сейчас, а не цель.

---

## 1. Общий характер

Плоский утилитарный интерфейс: светло-серый холст, белые карточки без рамок и теней, почти монохромная типографика, один электрически-зелёный акцент (только подсветка новой карточки). Цветовое исключение — четыре палитры категорий; «Другое» использует нейтральную пару. Заголовки — системный гротеск, антиквы нет.

Один экран, одна колонка, mobile-first, единственный breakpoint `640px`. База — 16 px, `line-height: 1.5`, `color-scheme: light`.

---

## 2. Как устроен CSS

- Tailwind CSS v4: `@import "tailwindcss"` и `@import "tw-animate-css"` в начале `index.css`.
- Дальше — палитровые токены в `:root`, маппинг shadcn-токенов и обычные CSS-правила для компонентов.
- Часть компонентов стилизована shadcn-компонентами с Tailwind-утилитами (`Button`, `Badge`, `Input`, `Label`, `Alert`), часть — классами из `index.css`. В нескольких местах утилиты переопределяют CSS-класс (см. §13).
- Иконки — `lucide-react`, размер задаётся утилитами (`h-4 w-4`, `h-[18px] w-[18px]` и т. п.).

---

## 3. Цвета

### 3.1. Палитровые токены

| Токен | HEX | Где используется |
| --- | --- | --- |
| `--canvas` | `#F2F2F2` | Фон `:root`, `body`, shadcn `background` |
| `--surface` | `#FFFFFF` | Карточки, панели, тосты-исключения, shadcn `card`/`popover` |
| `--surface-muted` | `#E2E1E4` | Невыбранные чипы, опции категорий, поля ввода |
| `--surface-hover` | `#ECECEE` | Hover нейтральных кнопок |
| `--surface-tried` | `#F7F7F7` | Фон карточки «Попробовано» |
| `--ink` | `#101010` | Основной текст, primary-кнопки, FAB, тост |
| `--ink-secondary` | `#3D3D42` | Счётчики, ghost-текст, вторичные подписи |
| `--muted` | `#6E6E72` | Метаданные, подсказки, адреса аккаунтов |
| `--line` | `#E3E3E6` | Тонкие разделители |
| `--line-strong` | `#D2D2D7` | Рамки outline-кнопок и полей |
| `--accent` | `#46E959` | Объявлен как зелёный, но фактически перекрыт shadcn-блоком (см. §13) |
| `--accent-hover` | `#2FD644` | Резерв, в правилах не используется |
| `--accent-pressed` | `#24C23A` | Резерв, в правилах не используется |
| `--accent-soft` | `#EAFBEC` | Фон подсветки новой карточки |
| `--on-accent` | `#101010` | Резерв, в правилах не используется |
| `--on-dark` | `#FFFFFF` | Текст на `--ink` |
| `--success` | `#0A5A1C` | Текст и галочка «Попробовано» |
| `--success-soft` | `#D4F5DA` | Резерв для пилюли статуса (в текущей разметке не применяется) |
| `--status-want-bg` | `#E8E8EC` | Фон пилюли «Хочу попробовать» (класс не используется) |
| `--status-want-ink` | `#3D3D42` | Текст той же пилюли |
| `--warning` | `#C05621` | Иконка системного предупреждения |
| `--warning-soft` | `#FFF1E8` | Фон системного предупреждения |
| `--danger` | `#B3361A` | Ошибки, удаление, опасные действия |
| `--danger-soft` | `#FDECEA` | Фон ошибки, hover удаления |
| `--danger-hover` | `#F8DAD4` | Hover danger-кнопки |
| `--placeholder` | `#5F5F63` | Placeholder полей |
| `--skeleton` | `#E6E6E9` | Заглушки загрузки |
| `--backdrop` | `rgba(16, 16, 16, 0.42)` | Затемнение под sheet |

### 3.2. Категории

| Категория | Фон | Текст |
| --- | --- | --- |
| Еда | `#FFEFC2` | `#6B4A00` |
| Фильмы | `#DCE8FF` | `#1D3F8F` |
| Книги | `#E7E1FF` | `#4A3AA8` |
| Места | `#D7F2F0` | `#14544E` |
| Другое | `#E8E8EC` | `#3D3D42` |

Палитра задана токенами `--category-*-bg` / `--category-*-ink`; «Другое» — жёстко в `.category-badge--other`. Точки-маркера у метки категории нет.

### 3.3. shadcn-маппинг

| Токен | Значение |
| --- | --- |
| `--background` | `var(--canvas)` |
| `--foreground` | `var(--ink)` |
| `--card`, `--popover` | `var(--surface)` |
| `--primary` | `var(--ink)` |
| `--primary-foreground` | `var(--on-dark)` |
| `--primary-hover` | `#2B2B2B` |
| `--secondary` | `var(--surface-muted)` |
| `--shadcn-muted` | `var(--surface-muted)` |
| `--muted-foreground` | `var(--muted)` |
| `--accent` | `var(--surface-muted)` — перекрывает зелёный `#46E959` |
| `--destructive` | `var(--danger)` |
| `--border` | `var(--line)` |
| `--input` | `var(--line-strong)` |
| `--ring` | `var(--ink)` |
| `--radius` | `0.75rem` (12 px) |

Важно: shadcn-токен `muted` вынесен в отдельное имя `--shadcn-muted`, чтобы не перекрывать палитровый `--muted` (цвет текста `#6E6E72`). Раньше из-за коллизии подписи становились `#E2E1E4`.

---

## 4. Типографика

### 4.1. Шрифты

| Роль | Стек |
| --- | --- |
| `--font-body` | `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif` |
| `--font-display` | `var(--font-body)` — отдельного заголовочного шрифта нет |

Внешние шрифты не подключены. В `:root` включены `font-synthesis: none`, `text-rendering: optimizeLegibility`, сглаживание шрифтов.

### 4.2. Шкала

| Элемент | Размер | Line-height | Вес | Дополнительно |
| --- | --- | --- | --- | --- |
| `h1` «Хочу попробовать» | 30 px | 1.13 | 700 | `-0.02em`, `text-wrap: balance` |
| Счётчик желаний | 14 px (`0.875rem`) | 1.5 | 400 | `--ink-secondary` |
| Значение счётчика | 14 px | — | 500 | `tabular-nums` |
| Системное уведомление | 13 px (`0.8125rem`) | 1.4 | 600 | `--ink` |
| Чип фильтра | 15 px (`0.9375rem`) | 1.33 | 600 | — |
| Счётчик на чипе | 14 px (`0.875rem`) | — | 400 | `--ink-secondary`, tabular |
| Метка категории | 12 px (`0.75rem`) | — | 600 | Задаётся утилитами Badge |
| Заголовок карточки | 17 px (`1.0625rem`) | 1.35 | 600 | `-0.006em`, `overflow-wrap: anywhere` |
| Статус «Попробовано» | 12 px (`0.75rem`) | — | 600 | `--success`, галочка 12 px |
| Действие статуса | 14 px (`0.875rem`) | 1.43 | 600 | Переносится по словам |
| Ссылка на домен | 12 px (`0.75rem`) | — | 400 | Подчёркивание |
| Кнопки `.button--primary` / `--ghost` / `--outline` | 14 px | 1.43 | 600 | — |
| Кнопки `.button--secondary` / `--danger` | 16 px (`1rem`) | 1.25 | 700 | Классы почти не используются |
| Заголовок пустого состояния | 22 px (`1.375rem`) | 1.18 | 700 | `-0.015em` |
| Текст пустого состояния | 16 px | 1.5 | 500 | `#3D3D42`, `max-width: 280px` |
| Заголовок ошибки хранения | 22 px | 1.25 | 700 | — |
| Текст ошибки хранения | 14 px | 1.5 | 400 | `--ink-secondary` |
| Label формы | 13 px | 1.45 | 600 | Цвет `--ink` |
| Инпут | 16 px | — | 400 | — |
| Подсказка формы | 14 px (`0.875rem`) | 1.5 | 400 | `--muted`, `min-height: 0` |
| Опция категории | 14 px | — | 500 | — |
| Undo-toast | 14 px | 1.5 (наследуется) | 400 | — |
| Заголовок шага входа | 22 px (`1.375rem`) | 1.25 | 700 | `-0.015em` |
| Текст и плашка входа | 13–14 px | 1.45–1.5 | 400–500 | — |

---

## 5. Сетка и размеры

| Параметр | Значение |
| --- | --- |
| `body` | `min-width: 320px`, `min-height: 100%`, `margin: 0` |
| `#root` | `min-height: 100svh` |
| Ширина контента | `--content-width: 560px` |
| Боковые отступы | `--content-pad: 16px` |
| Нижний отступ приложения | `calc(104px + env(safe-area-inset-bottom))` |
| Шапка | padding `40px 0 16px`; от 640 px — `48px 0 16px` |
| Каталог | padding-top `4px` |
| Список карточек | flex-колонка, gap `12px` |
| Breakpoint | один: `min-width: 640px` |
| FAB | 56 × 56 px, fixed, right `max(20px, calc(50vw + 16px - 280px))`, bottom `calc(20px + safe-area)` |
| Toast | ширина `calc(100% - 32px)`, максимум 508 px, bottom `calc(20px + safe-area)`; над FAB — `calc(92px + safe-area)` |
| Sheet: mobile | ширина 100 %, max-width 520 px, max-height 92svh, выравнивание по низу |
| Sheet: desktop | max-width 480 px, padding 24 px, центрирование |
| Колонка входа | mobile — ширина контента; от 640 px — `max-width: calc(480px + var(--content-pad) * 2)` |
| Карточка входа | ширина 100 %, padding 24 px; от 640 px — max-width 480 px |

Проверка на 320 px: горизонтального переполнения нет; действие статуса может занимать отдельную строку, текст переносится.

---

## 6. Радиусы

| Радиус | Где используется |
| --- | --- |
| `999px` | Чипы, метки категорий, опции категорий, primary/ghost/outline-кнопки, ссылки входа |
| `50%` | FAB, аватар |
| `24px 24px 0 0` | Мобильная панель sheet |
| `24px` | Панель sheet на десктопе, карточка входа |
| `16px` | Карточка, скелетон, системное уведомление, undo-toast, плашка входа, блок ошибки хранения |
| `12px` | Поля ввода, действие статуса, иконочные кнопки, опции аккаунтов, recovery-ошибка, `.button` по умолчанию |

---

## 7. Тени

| Тень | Значение | Где |
| --- | --- | --- |
| Карточка | нет (`box-shadow: none`) | `.wish-card` |
| FAB | `0 6px 20px -8px rgba(16, 16, 16, 0.4)` | `--shadow-fab` |
| Sheet | `0 -12px 40px -16px rgba(16, 16, 16, 0.35)` | `--shadow-sheet` |
| Toast | `0 12px 32px -16px rgba(16, 16, 16, 0.4)` | `--shadow-toast` |
| Primary-кнопка в пустом состоянии | `0 6px 20px -8px rgba(16, 16, 16, 0.4)` | `.empty-state .button` |
| Focus поля | `0 0 0 2px var(--ink)` | `.form-input:focus` |
| Ошибка поля | `0 0 0 2px var(--danger)` | `.form-input[aria-invalid="true"]` |

Интерфейс плоский: тени есть только у FAB, sheet, toast и кнопки пустого состояния.

---

## 8. Движение

| Анимация | Длительность / easing |
| --- | --- |
| Цвета, фон, рамки | `0.16s ease` |
| Transform у чипов | `0.12s ease` |
| Карточка (фон, тень) | `0.2s ease` |
| Sheet: подъём снизу | `0.24s cubic-bezier(0.22, 0.75, 0.2, 1)` |
| Sheet: появление на десктопе | `0.2s ease-out` |
| Подсветка новой карточки | `1.5s ease-out` |
| Пульсация скелетона | `1.4s ease-in-out infinite` (opacity 1 → 0.5) |

Микроэффекты:

- чип и кнопки при нажатии смещаются на `translateY(1px)`;
- FAB при hover поднимается на `translateY(-1px)`, при нажатии — `scale(0.96)`;
- новая карточка вспыхивает фоном `--accent-soft` и кольцом `0 0 0 2px var(--success)`.

При `prefers-reduced-motion: reduce` все анимации и переходы сокращаются до `0.01ms`, `scroll-behavior: auto`; подсветка карточки становится статичной (фон + кольцо без анимации), пульсация скелетона отключается.

---

## 9. Компоненты

### 9.1. Шапка

- `.app-header` — padding `40px 0 16px`; от 640 px — `48px 0 16px`.
- Заголовок — 30 px / 700, line-height 1.13, `-0.02em`, `text-wrap: balance`.
- `.app-header__meta` — flex, wrap, space-between, gap `8px 12px`, margin-top 4 px.
- Счётчик — 14 px `--ink-secondary`; значение 500, tabular-nums. Пока каталог загружается, вместо счётчика — `.app-header__count-skeleton`: inline-block, 72 × 14 px, radius 999 px, фон `--skeleton`, пульсация как у карточек. При ошибке чтения — «—» и `.sr-only`-текст «Количество желаний неизвестно».
- `.app-header__auth` — кнопка профиля в шапке каталога: круг 44 × 44 px без рамки и фона, `margin-right: -4px` (аватар 36 px внутри кнопки), правый край совпадает с краем контента, фокус-кольцо 2 px `--ink-secondary` по аватару, внешнее кольцо кнопки скрыто. Варианта с текстом «Войти» в шапке больше нет: на экране без сессии шапка содержит только заголовок.

### 9.2. Системные уведомления

- Flex, gap 10 px, padding 16 px, radius 16 px, margin-bottom 16 px.
- Фон `--warning-soft`, текст `--ink`, 13 px / 1.4, вес 600.
- Иконка 20 × 20 px, `margin-top: 1px`, цвет `--warning`.
- Error-вариант: фон `--danger-soft`, иконка `--danger`.
- Роль: `status` для предупреждения, `alert` для ошибки.

### 9.3. Чипы фильтра

- `.chips` — горизонтальный скролл, `margin: 0 -16px`, padding `4px 16px 16px`, gap 8 px, scrollbar скрыт, `scroll-snap-type: x proximity`.
- `.chip` — min-height 44 px, padding `0 16px`, gap 3 px, radius 999 px, фон `--surface-muted`, текст `--ink`, 15 px / 600, nowrap.
- Hover — `--surface-hover`.
- Выбран (`aria-pressed="true"` или `.chip--pressed`) — фон `--ink`, текст `--on-dark`.
- Разделитель `·` — `opacity: 0.45`; счётчик — 14 px `--ink-secondary`, tabular; у выбранного наследует цвет и `opacity: 0.8`.

### 9.4. Карточка желания

- `.wish-card` — padding 16 px, radius 16 px, фон `--surface`, без рамки и тени; transition фона и тени 0.2 s.
- «Попробовано» — фон `--surface-tried`, заголовок `--ink-secondary`, метка категории `opacity: 0.85`.
- Верхняя строка — flex, `space-between`, gap 8 px, min-height 44 px; блок действий — flex, gap 2 px.
- Заголовок — 17 px / 600 / 1.35, `-0.006em`, `overflow-wrap: anywhere`, margin-top 8 px.
- Футер — flex, `align-items: center`, margin-top 12 px.
- Подсветка после добавления — 1.5 s, от `--accent-soft` и кольца `--success` к обычному фону.

### 9.5. Метка категории

- shadcn `Badge variant="ghost"` + утилиты: `h-6`, radius 999 px, `px-[9px]`, `py-0`, 12 px / 600, прозрачный фон, hover без изменений.
- Цветовая пара задаётся классом `.category-badge--*` (см. §3.2).
- Точки-маркера нет.

### 9.6. Статус и действие

- Для `want` статус визуально не показывается — только `.sr-only`-текст «Хочу попробовать».
- Для `tried` — inline-flex, gap 4 px, 12 px / 600, `--success`, иконка `Check` 12 px (`h-3 w-3`). Фона и рамки нет.
- `.status-label--want` и `.status-label--tried` в CSS есть, но в разметке не используются.
- Действие — `Button variant="outline"` + `.status-action`: min-height 44 px, ширина по содержимому, padding `0 14px`, gap 5 px, рамка 1 px `--line-strong`, radius 12 px, фон `--surface`, 14 px / 600, текст по левому краю, переносится.
- В разметке также стоят утилиты `px-3 py-2 bg-transparent`, но они уступают CSS-классу (см. §13, п. 3).
- Hover — `--surface-hover`; active — `translateY(1px)`.

### 9.7. Иконочные кнопки

- 44 × 44 px, radius 12 px, без рамки и фона, цвет `#6B6358` (жёстко, не токен).
- Иконка 18 × 18 px.
- Удаление: hover — фон `--danger-soft`, цвет `--danger`.
- Редактирование: hover — фон `--surface-hover`, цвет `--ink`.
- В карточке обе кнопки стоят вплотную, gap 2 px.

### 9.8. Кнопки

Базовый `.button` — inline-flex, по центру, gap 8 px, border 0, radius 12 px, active `translateY(1px)`, disabled `cursor: not-allowed`.

| Класс / вариант | Фон | Текст | Рамка | Высота | Радиус | Где |
| --- | --- | --- | --- | --- | --- | --- |
| `.button--primary` | `--ink` | `--on-dark` | — | 44 px | 999 px | «Добавить», «Добавить желание», «Создать копию» |
| `.button--primary:hover` | `#2B2B2B` | `--on-dark` | — | — | — | — |
| `.button--primary:disabled` | `--surface-muted` | `--ink-secondary` | — | 44 px | 999 px | Неактивная форма |
| `.button--ghost` | прозрачный | `--ink-secondary` | — | min 44 px | 999 px | «Отмена», «Назад» |
| `.button--outline` | `--surface` | `--ink` | 1 px `--line-strong` | 44 px | 12 px | «Выйти», действия ошибки хранения; в блоке входа переопределён на 999 px |
| `.button--secondary` | `--surface-muted` | `--ink` | — | 48 px | 12 px | В разметке не используется |
| `.button--danger` | `--danger-soft` | `--danger` | — | 48 px | 12 px | «Начать новый каталог» (вместе с outline-вариантом shadcn) |

В `StorageErrorScreen` shadcn-`Button variant="outline"` комбинируется с классами `button--ghost` / `button--danger` и `h-12`; фактический вид определяется комбинацией, а не одним классом.

### 9.9. Пустые состояния

- Flex-колонка по центру, gap 12 px, padding `48px 16px 0`, без фона и рамки.
- Заголовок — 22 px / 700 / 1.18 / `-0.015em`, «Пока пусто».
- Текст — 16 px / 500 / 1.5, `#3D3D42`, `max-width: 280px`.
- Кнопка — height 56 px (не 44), padding `0 28px`, radius 999 px, 15 px / 700, фон `--ink`, текст `--on-dark`, тень `0 6px 20px -8px rgba(16, 16, 16, 0.4)`, ширина по содержимому.
- Компактный вариант (пустая категория) — padding 24 px, без кнопки.

### 9.10. Скелетон загрузки

- Список — flex-колонка, gap 12 px.
- Карточка — высота 132 px, radius 16 px, фон `--skeleton`, пульсация opacity 1 → 0.5 (1.4 s, бесконечно).
- При `prefers-reduced-motion` анимация отключается.

### 9.11. FAB

- Fixed, 56 × 56 px, круглый, фон `--ink`, иконка 24 × 24 px, `--on-dark`.
- Позиция: right `max(20px, calc(50vw + 16px - 280px))`, bottom `calc(20px + safe-area)`, z-index 20.
- Тень `--shadow-fab`; hover — `#2B2B2B` и подъём на 1 px; active — `scale(0.96)`.
- Focus-visible — outline `--ink`, offset 3 px.
- Показывается только при наличии записей.

### 9.12. Undo-toast

- Fixed, bottom `calc(20px + safe-area)`, по центру, z-index 40.
- Ширина `calc(100% - 32px)`, максимум 508 px; padding `10px 10px 10px 16px`; gap 12 px.
- Фон `--ink`, текст `--on-dark`, 14 px, radius 16 px, тень `--shadow-toast`.
- Над FAB — bottom `calc(92px + safe-area)`.
- Высота 64 px: кнопка 44 px + padding 10 px сверху и снизу.
- Если одновременно виден `.app-toast`, он встаёт над undo-тостом с зазором 8 px (см. §9.15).
- Кнопка «Отменить» — min-height 44 px, padding `0 12px`, рамка 1 px `rgba(255, 255, 255, 0.42)`, radius 999 px, 14 px / 600; hover — `rgba(255, 255, 255, 0.12)`.
- Текст — «Удалено».

### 9.13. Форма добавления (bottom sheet)

- Нативный `<dialog class="sheet">`, fixed inset 0, прозрачный; `[open]` — flex, выравнивание по низу, по центру.
- Backdrop — `--backdrop` + `backdrop-filter: blur(2px)`.
- Панель — flex-колонка, gap 20 px, ширина 100 %, max-width 520 px, max-height 92svh, padding 20 px, overflow-y auto, radius `24px 24px 0 0`, фон `--surface`, тень `--shadow-sheet`, анимация подъёма 0.24 s.
- От 640 px — панель по центру, max-width 480 px, padding 24 px, radius 24 px, анимация появления 0.2 s.
- Заголовок — 22 px / 700 (утилиты `text-[1.375rem] font-bold`).
- `.form-field` — flex-колонка, gap 8 px.
- `.form-label` — 13 px / 600, цвет `--ink`.
- Поле — 52 px, padding `0 16px`, без рамки, radius 12 px, фон `--surface-muted`, 16 px; placeholder `--placeholder`.
- Focus — без outline, кольцо `0 0 0 2px var(--ink)`; `aria-invalid="true"` — кольцо `0 0 0 2px var(--danger)`.
- Подсказка — 14 px / 1.5, `--muted`; при ошибке — `--danger`.
- Поле «Ссылка» — тот же инпут с иконкой слева и кнопкой очистки справа; ошибка появляется при blur или отправке, при невалидной ссылке сохранение блокируется, фокус возвращается в поле.
- Категории — fieldset без рамки; контейнер flex-wrap, gap 8 px, padding-top 8 px; опция — min-height 44 px, padding `0 16px`, radius 999 px, фон `--surface-muted`, 14 px / 500; hover — `--surface-hover`; выбрана — фон `--ink`, текст `--on-dark`.
- Подсказка категории — в общем слоте `#add-wish-hint` под полем названия: `form-hint`, 14 px / 1.5. После ухода из заполненного названия — `--muted`, по Enter — `--danger`. Поле названия краснеет только при пустом названии; ошибка категории в его `aria-invalid` и кольцо не попадает.
- Действия — flex, gap 10 px, margin-top 2 px; primary растягивается (`flex: 1 1 0`), ghost — `flex: 1 1 0` из своего класса.
- Отдельной кнопки закрытия нет: «Отмена», `Escape`, клик по оверлею.

### 9.14. Экран ошибки хранения

- Блок — margin-top 4 px, padding 20 px, radius 16 px, фон `--surface` (без рамки).
- Голова — flex, gap 10 px; иконка 22 × 22 px, `--danger`, margin-top 2 px.
- Заголовок — 22 px / 700 / 1.25.
- Текст — 14 px / 1.5, `--ink-secondary`, margin-top 8 px.
- Действия — flex-wrap, gap 8 px, margin-top 16 px.
- Confirm-блок — margin-top 18 px, padding-top 16 px, border-top 1 px `--line`.
- Предупреждение — 13 px / 600 / 1.45, `--danger`, margin-bottom 8 px.
- Recovery-ошибка — margin-top 14 px, padding `12px 14px`, radius 12 px, фон `--danger-soft`, текст `--danger`, 13 px / 1.45.

### 9.15. Вход, регистрация и восстановление

- `.app__inner--auth` — от 640 px ширина колонки `calc(480px + var(--content-pad) * 2)`: заголовок страницы и карточка стоят по одной левой линии.
- `.auth-gate` — padding-top 8 px.
- `.auth-gate__card` — flex-колонка, gap 16 px, padding 24 px, radius 24 px, фон `--surface`; от 640 px — `width: 100%`, `max-width: 480px`, `margin: 0 auto`.
- `.auth-gate__title` — 22 px / 700 / 1.25 / `-0.015em`; фокус-кольцо скрыто (`outline: none`), потому что заголовок получает программный фокус.
- `.auth-gate__text` — 14 px / 1.5, `--ink-secondary`.
- `.auth-gate__notice` — плашка `--canvas`, radius 16 px, padding `12px 14px`, 13 px / 1.45, `--ink-secondary`.
- `.auth-form` — колонка, gap 16 px: поля, ошибка и кнопка.
- `.auth-actions` — колонка, gap 8 px, margin-top 8 px.
- `.auth-action` — ширина 100 %, height 44 px, padding `0 20px`, radius 999 px, 14 px / 600.
- `.auth-switch-row` — flex, wrap, по центру, gap 4 px, margin `-4px 0 0`, 14 px / 1.43, `--ink-secondary`.
- `.auth-switch` — inline-flex, min-height 44 px, без фона и рамки, `--ink`, 14 px / 600, подчёркивание 1 px с offset 3 px; hover — 2 px; disabled — `--muted`. Используется для «Забыли пароль?», «Зарегистрироваться», «Войти», «Вспомнили пароль?».
- `.auth-links` — flex, wrap, по центру; `.auth-link` — min-height 44 px, padding `0 8px`, тёмный текст с подчёркиванием 1 px; `.auth-links__dot` — `--muted`. Используется на экране «Проверьте почту» для «Изменить почту · Войти».
- `.auth-input` — 52 px, radius 12 px, `--surface-muted`, 16 px. Поля имени, почты, пароля и повтора.
- `.auth-subtitle` — 14 px / 1.5, `--ink-secondary`, `overflow-wrap: anywhere`; текст «Проверьте почту» с адресом.
- `.auth-notice` — плашка `--canvas`, radius 16 px, padding `12px 14px`, 13 px / 1.45, `--ink-secondary`; напоминание про «Спам» и пояснение в профиле.
- `.auth-panel` — gap 16 px; используется в листах профиля и миграции.
- `.auth-title` — 22 px / 700 / 1.25 / `-0.015em`; заголовки «Профиль» и «Перенести желания?».
- `.auth-question` — 16 px / 700 / 1.35; вопрос «Выйти из аккаунта?».
- `.auth-profile` — flex, gap 12 px; имя 16 px / 600, почта 14 px `--muted` с переносом.
- `.auth-avatar` — круг 36 × 36 px, `--ink` / `--on-dark`, 14 px / 600; в шапке и профиле.
- `.sheet--auth .auth-panel` — от 640 px max-width 420 px; относится к листам профиля и миграции, не к экрану входа.
- `.app-toast` — fixed, bottom `calc(20px + safe-area)`, max-width 508 px, padding `14px 16px`, radius 16 px, `--ink` / `--on-dark`, 14 px / 1.4, тень `--shadow-toast`; над FAB — `calc(92px + safe-area)`. Если на экране одновременно есть `.undo-toast`, тост входа/выхода встаёт над ним с зазором 8 px: `calc(92px + safe-area)` без FAB и `calc(164px + safe-area)` над FAB (через `body:has(...)`).

### 9.16. Служебное

- `:focus-visible` — outline 2 px `--ink`, offset 2 px.
- На тёмных поверхностях (выбранный чип, выбранная опция категории, кнопка в toast) цвет outline переопределён на `--accent`; фактически это `#E2E1E4` из-за перекрытия токена (см. §13).
- `.sr-only` — стандартное визуальное скрытие для live-региона и статуса `want`.
- Сброс: `box-sizing: border-box` для всех; `h1/h2/p` без margin; `ul` без margin/padding и маркеров; `button/input` наследуют шрифт и цвет; `svg` — block.

---

## 10. Адаптивность

Один breakpoint — `640px`.

| До 640 px | От 640 px |
| --- | --- |
| Шапка: padding-top 40 px | 48 px |
| Sheet снизу, max-width 520 px, radius сверху 24 px, padding 20 px | По центру, внешний padding 24 px, max-width 480 px, padding 24 px, radius 24 px |
| Панель входа: ширина контента, карточка без отдельного центрирования | Колонка `calc(480px + 2 × pad)`, карточка max-width 480 px |
| FAB справа снизу | Та же формула, привязанная к правому краю контента |
| Чипы — горизонтальный скролл | Тот же скролл; на широком экране все чипы видны |

Отдельного мобильного padding у карточки нет: 16 px на всех ширинах.

---

## 11. Доступность в визуальном слое

- Минимальная область нажатия — 44 × 44 px у чипов, действий статуса, иконочных кнопок, опций категорий, ссылок входа; кнопка пустого состояния — 56 px.
- Глобальный focus-ring — 2 px `--ink` с offset 2 px; FAB — offset 3 px; на тёмных поверхностях цвет меняется на `--accent`.
- Статус — пассивный текст, не фокусируется; действие — отдельная кнопка с рамкой.
- Ошибки формы показываются текстом под полем, без `alert`; `aria-invalid` меняет кольцо.
- `prefers-reduced-motion` отключает анимации, оставляя статичную подсветку.
- Контраст палитры проверен: `--ink` 19:1 на белом, `--muted` 5.08:1 на белом и 4.54:1 на холсте, `--danger` 6.07:1, `--success` 8.4:1.

---

## 12. Чего в стиле нет

- Тёмной темы и `prefers-color-scheme`.
- Внешних шрифтов: только системный стек.
- Изображений, иллюстраций и фоновых градиентов (свечение на фоне убрано).
- Стеклянных эффектов, неона, тяжёлых теней.
- Анимаций появления карточек, кроме подсветки новой записи.
- Второго breakpoint и многоколоночной сетки.
- Отдельного serif-шрифта для заголовка.

---

## 13. Особенности текущей реализации

Это не цель, а фактическое состояние кода:

1. **`--accent` перекрыт.** В начале `:root` объявлен зелёный `#46E959`, но в shadcn-блоке ниже `--accent: var(--surface-muted)`. Итоговое значение — `#E2E1E4`. Поэтому focus-ring на тёмных поверхностях светло-серый, а не зелёный; зелёный акцент остался только в `--accent-soft` (подсветка карточки).
2. **Неиспользуемые классы.** `.status-label--want`, `.status-label--tried`, `.button--secondary`, `--accent-hover`, `--accent-pressed`, `--on-accent`, `.auth-lead`, `.auth-top`, `.auth-back`, `.auth-heading`, `.auth-badge`, `.auth-otp`, `.auth-accounts`, `.auth-account` объявлены, но в разметке не применяются: шаг с кодом и демо-вход удалены. Классы `.auth-gate*`, `.auth-switch*`, `.auth-links*` добавлены для регистрации и восстановления.
3. **Два источника стилей, CSS побеждает.** Пользовательские правила в `index.css` не обёрнуты в `@layer`, поэтому имеют приоритет над Tailwind-утилитами. Примеры: у действия статуса фактический padding `0 14px`, хотя в разметке стоят `px-3 py-2`; фон белый `--surface`, хотя стоит `bg-transparent`; кнопка «Отмена» в форме растягивается наравне с «Добавить» (`flex: 1 1 0` из `.button--ghost`), хотя в разметке есть `flex-0`.
4. **Дублирование медиазапроса.** Блок `@media (min-width: 640px)` для шапки и sheet повторён дважды; внутри второго есть пустое правило `.wish-card`.
5. **Мёртвые файлы.** `src/components/ui/` содержит `checkbox`, `dialog`, `field`, `separator`, `skeleton`, `toggle`, `toggle-group`; в интерфейсе используются только `alert`, `badge`, `button`, `input`, `label`.
6. **shadcn/ui подключён частично.** Через shadcn-компоненты сделаны кнопки, поля, метки, бейджи и уведомления; фильтры, скелетон, undo-тост и форма на нативном `<dialog>` остаются собственными и стилизуются классами `index.css`.

---

## 14. Быстрая сводка

| Категория | Ключевые значения |
| --- | --- |
| Фон | `#F2F2F2`, без свечения |
| Поверхности | `#FFFFFF`, приглушённая `#E2E1E4`, hover `#ECECEE` |
| Текст | `#101010`, вторичный `#3D3D42`, muted `#6E6E72` |
| Акцент | объявлен `#46E959`, фактически `#E2E1E4` (см. §13) |
| Рамки | `#E3E3E6`, сильная `#D2D2D7` |
| Успех | `#0A5A1C`, фон `#D4F5DA` (резерв) |
| Ошибка | `#B3361A`, фон `#FDECEA` |
| Шрифт | системный sans-serif, без serif |
| База | 16 px, line-height 1.5 |
| Контент | 560 px, боковые 16 px |
| Карточка | radius 16 px, padding 16 px, gap списка 12 px |
| Кнопки | 44 px, primary/ghost radius 999 px, 14 px / 600 |
| Чип | 44 px, radius 999 px, 15 px / 600 |
| Инпут | 52 px, radius 12 px, 16 px |
| FAB | 56 × 56 px, круглый |
| Sheet | снизу на mobile, по центру на desktop, radius 24/24 px |
| Тень карточки | нет |
| Breakpoint | 640 px |
