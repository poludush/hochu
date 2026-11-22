---
version: alpha
name: Хочу — Flat Utility
description: "Плоская утилитарная система для личного каталога желаний — серый холст, белые карточки без теней, жирный гротеск и точечный зелёный только в подсветке и статусе «Попробовано»."
---

# «Хочу попробовать» — целевая дизайн-система

## Overview

«Хочу» — личный карманный каталог впечатлений. Интерфейс должен ощущаться как быстрый служебный экран, а не как развлекательное приложение: спокойный, уверенный, почти монохромный, с одним ярким акцентом. Пользователь заходит на пару секунд — добавить желание, — и возвращается позже, чтобы отфильтровать список и отметить попробованное. Поэтому визуальная иерархия строится на контрасте текста и поверхностей, а не на декоре.

Характер: **утилитарная ясность, плотная типографика, воздух вокруг, ноль украшений.** Это не «уютный блокнот» и не игривый lifestyle-продукт. Крупные пустые области — намеренная часть композиции: экран не должен выглядеть заполненным ради заполнения.

Стиль наследует язык мобильных трекинговых приложений: светло-серый холст, белые плоские карточки, чёрные полностью скруглённые пилюли выбора и действий, оранжевый — только для предупреждения. Заголовки и данные набраны жирным гротеском с плотным трекингом; антиква, рукописность и декоративные шрифты исключены.

Плотность — **comfortable**: базовая сетка 4 px, основные интервалы 8/12/16/24, карточка дышит (16 px внутреннего поля), но не растягивается. Один экран, одна колонка, mobile-first, единственный breakpoint 640 px.

### Что переносим из образца

- Нейтральный серый холст и белые поверхности без рамок и теней.
- Чёрный текст высокой контрастности, серый — только для метаданных.
- Полностью скруглённые пилюли; выбранная пилюля — чёрная с белым текстом.
- Зелёный — точечный: `accent-soft` подсвечивает новую карточку 1.5 s, `success` окрашивает текст и галочку «Попробовано». Постоянных зелёных заливок нет: главное действие и FAB — чёрные.
- AlertTriangle (треугольник) цвета `warning` для предупреждений.
- Жирный гротеск, плотный трекинг, табличные цифры в счётчиках.
- Крупные радиусы, аккуратные внутренние отступы, минимум линий.

### Что не переносим

Образец — экран доставки, а не наш продукт. В «Хочу» **не появляются**: кнопка «назад», поиск, вкладки «Активные / Завершённые», фильтр по статусу, сегмент «Посылки / Шопиг», номера заказов, адреса, даты получения, бейдж перевозчика, купонный баннер, перфорация, кнопка «Получить», нижняя навигация, статус-бар и рамка устройства.

Не переносятся и визуальные приёмы, привязанные к этим функциям: перфорированные разделители, промо-карточки, второй акцент, градиенты и стеклянные эффекты. Цветовое кодирование категорий **не переносится из образца** (там его нет), но в «Хочу» сохраняются **пять собственных палитр** категорий как единственное цветовое исключение.

## Colors

Палитра монохромная, с одним акцентом. Значения сняты с образца и проверены на WCAG AA; там, где образец не проходил порог, цвет сознательно затемнён (это указано отдельно).

- **Canvas (#F2F2F2), токен `canvas`** — холодный светло-серый холст всего экрана. Не белый и не тёплый: он отделяет белые карточки без рамок и теней. На две единицы светлее снятого с образца #F0F0F0, чтобы `muted` проходил AA на холсте (4.54:1).
- **Surface (#FFFFFF), `surface`** — карточки, панель формы, пустое состояние, экран ошибки. Чистый белый.
- **Surface muted (#E2E1E4), `surface-muted`** — фон невыбранных пилюль, нейтральных меток категорий и заполненного поля ввода. Холодный светло-серый с едва заметным прохладным сдвигом; достаточно нейтральный, чтобы не спорить с зелёным.
- **Surface hover (#ECECEE), `surface-hover`** — hover-фон нейтральных кнопок и outline-действий.
- **Surface tried (#F7F7F7), `surface-tried`** — приглушённый фон карточки «Попробовано». Отличие от белого намеренно тихое.
- **Ink (#101010), `ink`** — основной текст, выбранные пилюли, тост. Контраст 19:1 на белом и 17:1 на холсте.
- **Ink secondary (#3D3D42), `ink-secondary`** — счётчики внутри пилюль, подписи, которым нужен больший контраст, чем у `muted`.
- **Muted (#6E6E72), `muted`** — метаданные, подсказки, подписи статуса «Хочу». Контраст 5.08:1 на белом и 4.54:1 на холсте. В образце серый был светлее (#828284, 3.84:1) — для мелкого текста это fail, поэтому тон затемнён.
- **Line (#E3E3E6), `line`** — тонкие разделители и границы там, где они действительно нужны.
- **Line strong (#D2D2D7), `line-strong`** — видимая рамка outline-кнопки действия.
- **Accent (#46E959), `accent`** — электрический зелёный. Только подсветка новой карточки (`accent-soft` + кольцо `success`). **Никогда** не заливка кнопок, не текст и не иконка на светлом фоне.
- **Accent hover (#2FD644), `accent-hover`** и **accent pressed (#24C23A), `accent-pressed`** — зарезервированы для совместимости, в актуальном интерфейсе не используются.
- **On accent (#101010), `on-accent`** — зарезервирован для совместимости, в актуальном интерфейсе не используется.
- **Accent soft (#EAFBEC), `accent-soft`** — кратковременная подсветка новой карточки.
- **Success (#0A5A1C), `success`** — текст и галочка «Попробовано». Контраст 8.4:1 на белом.
- **Success soft (#D4F5DA), `success-soft`** — резерв: в актуальном интерфейсе не используется.
- **Warning (#C05621), `warning`** — AlertTriangle треугольник предупреждения.
- **Warning soft (#FFF1E8), `warning-soft`** — фон системного предупреждения.
- **Danger (#B3361A), `danger`** — удаление, ошибки, опасные действия; 6.07:1 на белом.
- **Danger soft (#FDECEA), `danger-soft`** — фон ошибки и опасной кнопки.
- **Skeleton (#E6E6E9), `skeleton`** — заглушки загрузки.
- **On dark (#FFFFFF), `on-dark`** — текст на чёрных пилюлях и тосте.
- **Backdrop (rgba(16, 16, 16, 0.42)), `backdrop`** — затемнение под формой.

Зелёный `accent` и зелёный `success` — разные роли, но один визуальный род. Запрещено использовать `accent` как цвет текста, иконки или большой площади. Оранжевый и красный не соседствуют в одном блоке. Градиенты в заливках отсутствуют; фон страницы — плоский `canvas`, без свечения.

Палитра расширена пятью категорийными парами (единственное цветовое исключение из монохромной базы):

- **Еда**: фон `#FFEFC2`, текст `#6B4A00` (контраст 7.06:1)
- **Фильмы**: фон `#DCE8FF`, текст `#1D3F8F` (7.88:1)
- **Книги**: фон `#E7E1FF`, текст `#4A3AA8` (6.75:1)
- **Места**: фон `#D7F2F0`, текст `#14544E` (7.41:1)
- **Другое**: фон `#E8E8EC`, текст `#3D3D42` (4.54:1)

Красный и оранжевый в категорийных парах не используются: эти зоны закреплены за `danger` и `warning`, иначе постоянная метка читается как ошибка или предупреждение. Бирюза «Мест» держит дистанцию и от зелёного `accent` (49° по кругу), и от синего «Фильмов» (43°).

Точки-маркеры у меток категорий **нет** — маркер остаётся только у статуса.

```yaml
colors:
  canvas: "#F2F2F2"
  surface: "#FFFFFF"
  surface-muted: "#E2E1E4"
  surface-hover: "#ECECEE"
  surface-tried: "#F7F7F7"
  ink: "#101010"
  ink-secondary: "#3D3D42"
  muted: "#6E6E72"
  line: "#E3E3E6"
  line-strong: "#D2D2D7"
  accent: "#46E959"
  accent-hover: "#2FD644"
  accent-pressed: "#24C23A"
  accent-soft: "#EAFBEC"
  on-accent: "#101010"
  on-dark: "#FFFFFF"
  success: "#0A5A1C"
  success-soft: "#D4F5DA"
  warning: "#C05621"
  warning-soft: "#FFF1E8"
  danger: "#B3361A"
  danger-soft: "#FDECEA"
  danger-hover: "#F8DAD4"
  placeholder: "#5F5F63"
  skeleton: "#E6E6E9"
  backdrop: "rgba(16, 16, 16, 0.42)"
  # Категории (исключение из монохромной палитры)
  category-food-bg: "#FFEFC2"
  category-food-ink: "#6B4A00"
  category-movies-bg: "#DCE8FF"
  category-movies-ink: "#1D3F8F"
  category-books-bg: "#E7E1FF"
  category-books-ink: "#4A3AA8"
  category-places-bg: "#D7F2F0"
  category-places-ink: "#14544E"
  category-other-bg: "#E8E8EC"
  category-other-ink: "#3D3D42"
  # Статусы (резерв: пилюли в разметке не используются)
  status-want-bg: "#E8E8EC"
  status-want-ink: "#3D3D42"
```

## Typography

Один шрифт — системный гротеск. В образце используется фирменный плотный гротеск; мы его не поставляем и не подключаем внешние шрифты, поэтому берём системный стек, который даёт тот же характер: высокая x-height, плотные жирные начертания, нейтральные формы.

- **Стек:** `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.
- **Веса:** 400 (текст), 600 (заголовки карточек, метки, кнопки-действия), 700 (крупные заголовки, главные кнопки). На одном экране — не больше трёх весов, предпочтительно два: 400 + 700.
- **Трекинг:** крупный заголовок −0.02em, заголовок второго уровня −0.015em, заголовок карточки −0.006em, остальное 0. Для кириллицы нельзя добавлять положительный трекинг и переводить метки в верхний регистр.
- **Цифры:** счётчики и номера — табличные (`tnum`), чтобы значения не «прыгали».
- **Антиква, рукописные, узкие и декоративные шрифты запрещены.** Заголовок больше не serif: это сознательный разрыв с текущей версией.

Иерархия строится размером и весом, а не цветом. Заголовок карточки — единственный текст 17 px с весом 600; название всегда переносится, `overflow-wrap: anywhere`. Метаданные — 13–14 px и `muted`.

```yaml
typography:
  display:
    fontFamily: system-ui
    fontSize: 30px
    fontWeight: 700
    lineHeight: 1.13
    letterSpacing: -0.02em
  title-lg:
    fontFamily: system-ui
    fontSize: 22px
    fontWeight: 700
    lineHeight: 1.18
    letterSpacing: -0.015em
  title:
    fontFamily: system-ui
    fontSize: 17px
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: -0.006em
  body:
    fontFamily: system-ui
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: system-ui
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: system-ui
    fontSize: 13px
    fontWeight: 600
    lineHeight: 1.38
  badge:
    fontFamily: system-ui
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.33
  button:
    fontFamily: system-ui
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: -0.01em
  chip:
    fontFamily: system-ui
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.33
  action:
    fontFamily: system-ui
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.43
  count:
    fontFamily: system-ui
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.29
    fontFeature: '"tnum"'
```

## Layout

Одна колонка, mobile-first. Контент центрируется и ограничен 560 px; боковые отступы 16 px на телефоне и 24 px на широком экране. Экран занимает минимум `100svh`, нижний отступ приложения — 104 px, чтобы FAB и тост не перекрывали последнюю карточку; учитывается `env(safe-area-inset-bottom)`.

Базовый ритм — 4 px. Практические шаги: 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 56. Карточки в списке разделены 12 px, внутреннее поле карточки — 16 px. Блоки (шапка, чипы, список, уведомление) разделены 16–24 px; лишние линии между блоками не добавляются.

Шапка: верхний отступ 40 px (48 px на ≥640), заголовок `display`, счётчик под ним с отступом 4 px, нижний отступ 16 px. Это не навигационная строка: кнопок «назад», поиска и вкладок нет.

Чипы фильтра — горизонтальная прокрутка без переноса: контейнер выходит за поля на −16 px и возвращает внутренний отступ 16 px, gap 8 px, высота 44 px, скрытый скроллбар, `scroll-snap-type: x proximity`. Sticky-фильтры запрещены.

Форма: нижний лист на телефоне (max-width 520 px, радиус сверху 24 px, `max-height: 92svh`), центрированная панель на ≥640 px (max-width 480 px, внешний отступ 24 px, радиус 24 px). Поле ввода — 52 px, кнопки — 44 px.

FAB: 56 × 56 px, fixed, правый нижний угол, привязан к правому краю контента, bottom 20 px + safe-area. Виден только при наличии записей.

Все интерактивные области — не меньше 44 × 44 px. На 320 px нет горизонтального переполнения; подпись действия может переноситься на две строки, высота кнопки при этом растёт.

Единственный breakpoint — 640 px. Десктопной многоколоночной сетки нет.

```yaml
spacing:
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 20px
  xl: 24px
  2xl: 32px
  3xl: 40px
  4xl: 56px
  page-gutter: 16px
  card-gap: 12px
  card-padding: 16px
  tap-min: 44px
  content-max: 560px
```

## Elevation & Depth

Глубина — **только за счёт цвета поверхностей**. Белая карточка на сером холсте уже отделена; тень, рамка или градиент ей не нужны. Это главное отличие от текущей версии, где карточки имеют мягкую тень и рамку.

Правила:

- Карточки, чипы, кнопки, поля и пустые состояния — плоские: `box-shadow: none`, без рамки (исключение — outline-кнопка действия).
- Тень разрешена только плавающим слоям: FAB, нижний лист, тост. Тени короткие, тёмные и с большим отрицательным spread, без «свечения».
  - FAB: `0 6px 20px -8px rgba(16, 16, 16, 0.4)`.
  - Sheet: `0 -12px 40px -16px rgba(16, 16, 16, 0.35)`.
  - Toast: `0 12px 32px -16px rgba(16, 16, 16, 0.4)`.
- Затемнение под формой: `backdrop` + `backdrop-filter: blur(2px)` — единственный blur в системе.
- Иерархия внутри карточки — цветом и весом: `ink` → `ink-secondary` → `muted`; приглушение «Попробовано» — фоном `surface-tried` и цветом заголовка `ink-secondary`.
- Выбранное состояние — инверсия: чёрная заливка `ink`, белый текст `on-dark`. Не тень и не увеличение.
- Подсветка новой карточки: фон `accent-soft` + кольцо `0 0 0 2px success` на 1.5 s. Кольцо статичное при `prefers-reduced-motion`.
- Focus-ring: 2 px `ink` с offset 2 px. На чёрных поверхностях (выбранный чип, тост) — 2 px `accent` с offset 2 px. На подсветке `accent-soft` — 2 px `ink`.
- Запрещены: несколько теней на одном элементе, цветные тени, glassmorphism, неоновые свечения, градиентные заливки карточек и фона.

## Shapes

Две формы, и только они: **полная пилюля** и **мягкий прямоугольник**. Пилюля — для выбора (чипы, метки, бейджи), прямоугольник — для контейнеров и действий.

- Карточка, уведомление, пустое состояние, скелетон — 16 px.
- Кнопки, поле ввода, outline-действие — 12 px.
- Нижний лист — 24 px (сверху на телефоне, со всех сторон на десктопе).
- Тост — 16 px; кнопка внутри тоста — 8 px.
- Чипы, метки категорий, FAB — `full`.
- Прямые углы (0), «таблетки» меньше `full` и радиусы больше 24 px (кроме круга) запрещены.
- Пунктирные и перфорированные границы запрещены: это язык купона, а не нашего продукта.
- В одном экране — не больше трёх уровней радиуса: `full` + 16 + 12.

```yaml
rounded:
  xs: 6px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Components

Компоненты ниже — только те, что описаны в PRD. Новые элементы (вкладки, поиск, промо, статус-фильтр, категории-иконки, заметки, даты) не создаются.

### Шапка

Заголовок «Хочу попробовать» — `display`, цвет `ink`, `text-wrap: balance`. Под ним счётчик: число и слово — оба `ink-secondary`, между ними пробел; русские склонения сохраняются. Верхний отступ 40 px, нижний 16 px. Разделителя под шапкой нет.

### Чипы фильтра

Пилюля высотой 44 px, padding по горизонтали 16 px, фон `surface-muted`, текст `ink`, `chip`, без рамки. Счётчик — `count`, цвет `ink-secondary`, отделён точкой `·` с `opacity: 0.45`; в выбранном состоянии текст и счётчик белые, счётчик с `opacity: 0.8`.

Выбранный чип (`aria-pressed="true"`): фон `ink`, текст `on-dark`, рамки нет. Hover невыбранного — `surface-hover`; focus — общее кольцо. Чипы не переносятся на новую строку, прокручиваются горизонтально.

### Карточка желания

Белая, радиус 16 px, padding 16 px, без рамки и тени. Верхняя строка: метка категории слева, пассивный статус (только у «Попробовано») и кнопки редактирования и удаления справа. Заголовок — `title`, `ink`, отступ сверху 8 px, переносится по словам и по длинным токенам. Футер — кнопка действия, отступ сверху 12 px.

Метка категории: пилюля высотой 24 px, **пять цветовых пар** (Еда, Фильмы, Книги, Места, Другое — токены `category-*-bg/ink`), радиус `full`, padding 0 9px, текст `badge`, **точки нет**. Все пять категорий имеют свои палитры; цвет несёт смысл навигации.

«Попробовано»: фон карточки `surface-tried`, заголовок `ink-secondary`, метка категории гасится до `opacity: 0.85` — контраст её текста остаётся 4.8:1 и выше. Тень не появляется.

Подсветка новой записи: фон `accent-soft` и кольцо `success` 2 px, длительность 1.5 s, затем возврат к обычному виду. При reduced motion — статичная рамка без анимации.

### Статус и действие

Статус — пассивный инлайн-элемент, не фокусируется и не выглядит кнопкой. Пилюли у статуса нет: фона, рамки и padding не существует.

- **«Хочу попробовать»** — не показывается. Текст остаётся в `sr-only` и связан с кнопкой действия через `aria-describedby`.
- **«Попробовано»** — галочка 12 px и текст `success` (`#0A5A1C`), 12 px / 600, gap 4 px, без фона.

Токены `status-want-*` и `success-soft` остались в палитре для совместимости, но в разметке не применяются.

Действие — настоящая outline-кнопка: высота не меньше 44 px, padding 0 14 px, фон `surface`, рамка 1 px `line-strong`, радиус 12 px, текст `action` `ink`. Это единственный компонент, которому разрешена видимая рамка. Hover — фон `surface-hover`; active — `translateY(1px)`; focus — общее кольцо. На 320 px подпись может переноситься; кнопка растягивается по контенту, но не уже 44 px по высоте. Текст без стрелки.

Кнопка удаления: 44 × 44 px, без фона и рамки, иконка 18 px цветом `muted`; hover — фон `danger-soft`, иконка `danger`. Красный не используется постоянно, только в hover/focus и в опасных действиях.

### Кнопки

- **Primary:** высота 44 px, фон `ink` (`#101010`), текст `on-dark` (`#FFFFFF`), радиус `full`, `button`, без тени, `flex: 1 1 0` (равная ширина с «Отмена»). Текст 14 px / 600. Hover — `#2B2B2B`, pressed — `translateY(1px)`. Disabled — фон `surface-muted` (`#E2E1E4`), текст `ink-secondary` (`#3D3D42`). Иконка не используется. Это «Добавить», «Добавить желание», «Создать копию и начать заново».
- **Ghost:** высота 44 px, padding 0 20 px, фон `transparent`, текст `ink-secondary` (`#3D3D42`), вес 600, радиус `full`, без рамки, `flex: 1 1 0` (равная ширина с «Добавить»). Текст 14 px. Hover — `surface-hover`. Это «Отмена» в форме добавления.
- **Secondary:** высота 48 px, фон `surface-muted`, текст `ink`, без рамки. Это «Отмена» в других контекстах.
- **Outline:** высота 44 px, белый фон, рамка 1 px `line-strong`, текст `ink`. Это действие статуса.
- **Danger:** высота 48 px, фон `danger-soft`, текст `danger`, без рамки. Это «Начать новый каталог».
- Иконка в кнопке — 18 px; gap 8 px. Тени у кнопок отсутствуют.

### FAB

56 × 56 px, круг, фон `ink` (`#101010`), иконка «+» 24 px цветом `on-dark` (`#FFFFFF`), без рамки. Fixed справа снизу, привязан к краю контента. Hover — `#2B2B2B`, active — `scale(0.96)`. Focus — кольцо `accent`. Тень — только у FAB из всех кнопок.

### Форма добавления

Нижний лист: фон `surface`, радиус 24 px сверху, padding 20 px, `max-height: 92svh`, внутренний скролл. Backdrop — `backdrop` + blur 2 px. Отдельной кнопки закрытия и ручки-граббера нет; закрытие — «Отмена», `Escape`, клик по оверлею.

Поле: высота 52 px, фон `surface-muted`, без рамки, радиус 12 px, padding 0 16 px, текст `body` `ink`; placeholder — `muted`. Focus — кольцо 2 px `ink`; ошибка названия — кольцо 2 px `danger` и текст ошибки `danger` под полем. Красная рамка относится только к названию: невыбранная категория его не подсвечивает. Подсказка/ошибка — `body-sm`, `muted`/`danger`, без `alert`. Подсказка имеет `min-height: 0` и видна только когда есть текст — ошибка или подсказка.

Категория: пока чип не выбран, после ухода из заполненного названия под полем показывается тихая подсказка `muted` «Выберите категорию»; по Enter («Готово») та же строка становится ошибкой `danger`. Строка остаётся в общем месте под полем названия.

Категории — те же чипы: невыбранная `surface-muted` / `ink`, выбранная `ink` / `on-dark`, высота 44 px. Кнопки формы — ghost «Отмена» (прозрачный фон, без рамки, `ink-secondary` текст) и primary «Добавить» (чёрная, `full` радиус, полная ширина).

### Уведомления и тост

Системное предупреждение: фон `warning-soft`, радиус 16 px, padding 16 px, без рамки и тени. Слева — AlertTriangle 20 px цвета `warning`, справа — текст `label` `ink`. Ошибка: фон `danger-soft`, иконка `danger`, текст `ink`. Отступ снизу 16 px.

Undo-тост: фон `ink`, текст `on-dark`, `body-sm`, радиус 16 px, padding 10 px 10 px 10 px 16 px, ширина `calc(100% - 32px)` и максимум 508 px, bottom 20 px + safe-area (над FAB — 92 px). Кнопка «Отменить»: высота 44 px, прозрачный фон, рамка 1 px `rgba(255,255,255,0.42)`, радиус `full`, текст `on-dark`, вес 600; hover — `rgba(255,255,255,0.12)`. Текст уведомления — «Удалено» (без точки).

Тост входа/выхода: та же форма и ширина, padding `14px 16px`, bottom 20 px + safe-area (над FAB — 92 px), без кнопки. Если он появляется, пока виден undo-тост, то встаёт над ним с зазором 8 px: bottom 92 px без FAB и 164 px над FAB. Тексты — «Вы вошли как {почта}» и «Вы вышли. Желания остались на устройстве» (без точки), автоскрытие 6 с.

### Пустые состояния

Без фона и рамки. По центру экрана, padding 48px 16px 0. Заголовок — `title-lg`, ink, `letter-spacing: -0.015em`. Подпись — `body`, `#3D3D42` (ink-secondary), `font-weight: 500`, max-width 280 px, line-height 1.5. Кнопка — primary, высота 56px, padding 0 24px, `font-size: 15px`, `font-weight: 700`, радиус `full`, чёрная, `box-shadow: 0 6px 20px -8px rgba(16,16,16,0.4)`, по центру. В пустом каталоге чипы и FAB скрыты, кнопка одна; в пустой категории чипы и FAB остаются, компактный вариант — padding 24px, без кнопки.

### Скелетон

Карточки высотой 132 px, фон `skeleton`, радиус 16 px, без градиента и без рамки. Анимация — мягкое изменение прозрачности 1.4 s (не shimmer-градиент). При reduced motion анимация отключается. Пока идёт загрузка, чипы и FAB скрыты.

### Экран ошибки хранения

Белая карточка, радиус 16 px, padding 20 px, без тени. Заголовок — `title-lg`, `ink`; текст — `body-sm`, `muted`, отступ 8 px. Действия — secondary и danger, flex-wrap, gap 8 px. Блок подтверждения отделён линией 1 px `line` и отступом 16 px; предупреждение о перезаписи — `label` `danger`. Ошибка восстановления — `body-sm`, `danger`, фон `danger-soft`, радиус 12 px, padding 12 px 14 px.

### Вход (демо, только dev)

Кнопка «Войти» в шапке — outline-пилюля: 44 px, padding `0 14px`, радиус `full`, рамка 1 px `line-strong`, фон `surface`, текст `ink`, 14 px / 600; hover — `surface-hover`. Правый край пилюли совпадает с краем контента, без отрицательного отступа. В состоянии профиля — круг 44 × 44 без рамки и фона, правый край аватара совпадает с краем контента.


Полноэкранный лист до 640 px: панель без скруглений, высота 100 %, padding `20px 16px` + safe-area снизу. От 640 px — карточка 420 px по центру, радиус 24 px.

Строка шага: на нетривиальных шагах ghost «Назад» слева (44 px, без иконки). Заголовок и метка «Демо» стоят в одной строке: заголовок 22 px / 700, `−0.015em`, метка — пилюля `surface-muted`, `ink-secondary`, 12 px / 600, padding `3px 10px`, gap 8 px. Фокус ставится на заголовок, кольцо не показывается.

Пояснение к демо — одна нейтральная плашка `canvas`, радиус 16 px, padding `12px 14px`, 13 px / 1.45 `ink-secondary`, сразу под заголовком и **над содержимым шага**, на всех шагах: «Демо-вход, а не настоящая авторизация: письма не отправляются, аккаунт не проверяется, Google не открывается, сессию можно подделать. Подойдёт любой адрес — настоящую почту вводить не нужно». Отдельной строки про Google на шаге аккаунтов нет. Оранжевый `warning-soft` для постоянного дисклеймера не используется: он остаётся цветом системных предупреждений и ошибок.

Действия — колонка, ширина 100 %, высота 44 px, радиус `full`, 14 px / 600 у всех: `primary` «Получить код на почту», `outline` «Продолжить с Google», `ghost` «Продолжить без аккаунта» (полная ширина, без подчёркивания). Единственное исключение из правила «иконка в кнопке не используется» — монохромный знак Google 18 px цветом `currentColor`. Замков, щитов и слова «безопасно» в этом блоке нет.

Поле почты — 52 px, `surface-muted`, радиус 12 px, как поле формы. Поле кода — 56 px, 22 px / 600, табличные цифры, `letter-spacing: 0.32em`, по центру; подпись «Код из 6 цифр», под полем muted-подсказка «Демо-код: 123456». Placeholder не используется: трекинг растянул бы его на всю ширину. Ошибка кода — `danger`, кольцо 2 px `danger`, `aria-invalid` и `aria-describedby` на текст ошибки.

Длинный адрес в строке «Отправили на …» переносится: `overflow-wrap: anywhere`.

Строки аккаунтов Google — 56 px: круг 36 px `ink` с инициалом, имя 14 px / 600, адрес 13 px `muted`, рамка 1 px `line-strong`, радиус 12 px.

Профиль — круг 36 px внутри кнопки 44 × 44 в мета-строке шапки. Заголовок «Профиль» с той же меткой «Демо». Плашка профиля: «Желания хранятся в этом браузере, а не в аккаунте: между устройствами ничего не синхронизируется». Выход и отмена — 44 px, 14 px / 600, радиус `full`: «Выйти» — нейтральный `outline`, потому что выход ничего не удаляет; в подтверждении главная — безопасная «Отмена» (`primary`), «Выйти» остаётся `outline`. `danger` в блоке входа не используется. Кольцо фокуса профиля — 2 px `ink-secondary` по аватару; внешнее кольцо кнопки не показывается.

Тост входа и выхода — как undo-toast, но без кнопки: `ink`, `on-dark`, радиус 16 px, padding `14px 16px`, 14 px, снизу 20 px, над FAB — 92 px. Выход: «Вы вышли. Желания остались на устройстве»; показ 6 с. Вход: «Вы вошли как {почта}».

### Движение

Переходы цвета/фона/рамки — 0.12–0.16 s ease; нажатие — 0.1 s; подъём листа — 0.24 s `cubic-bezier(0.22, 0.75, 0.2, 1)`; тост — 0.18 s; подсветка карточки — 1.5 s. Появление карточек и декоративные анимации отсутствуют. При `prefers-reduced-motion: reduce` все переходы — 0.01 ms, подсветка статичная, скелетон без пульсации.

```yaml
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-dark}"
    typography: "{typography.action}"
    rounded: "{rounded.full}"
    height: 44px
    padding: 20px
    flex: 1 1 0
  button-primary-hover:
    backgroundColor: "#2B2B2B"
  button-primary-pressed:
    backgroundColor: "{colors.ink}"
  button-primary-disabled:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.ink-secondary}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink-secondary}"
    typography: "{typography.action}"
    rounded: "{rounded.full}"
    height: 44px
    padding: "0 20px"
    fontWeight: 600
    flex: 1 1 0
    borderWidth: 0
  button-ghost-hover:
    backgroundColor: "{colors.surface-hover}"
  button-secondary:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    height: 48px
    padding: 20px
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.action}"
    rounded: "{rounded.md}"
    height: 44px
    padding: 14px
  button-outline-hover:
    backgroundColor: "{colors.surface-hover}"
  button-danger:
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.danger}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    height: 48px
    padding: 20px
  chip:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.ink}"
    typography: "{typography.chip}"
    rounded: "{rounded.full}"
    height: 44px
    padding: 16px
  chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-dark}"
  chip-hover:
    backgroundColor: "{colors.surface-hover}"
  card:
    backgroundColor: "{colors.surface}"
    typography: "{typography.title}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding}"
  card-tried:
    backgroundColor: "{colors.surface-tried}"
  card-highlighted:
    backgroundColor: "{colors.accent-soft}"
  category-badge:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.ink}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    height: 24px
    padding: "0 9px"
  category-badge-food:
    backgroundColor: "{colors.category-food-bg}"
    textColor: "{colors.category-food-ink}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    height: 24px
    padding: "0 9px"
  category-badge-movies:
    backgroundColor: "{colors.category-movies-bg}"
    textColor: "{colors.category-movies-ink}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    height: 24px
    padding: "0 9px"
  category-badge-books:
    backgroundColor: "{colors.category-books-bg}"
    textColor: "{colors.category-books-ink}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    height: 24px
    padding: "0 9px"
  category-badge-places:
    backgroundColor: "{colors.category-places-bg}"
    textColor: "{colors.category-places-ink}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    height: 24px
    padding: "0 9px"
  status-want:
    # в разметке не отображается: только sr-only
    visible: false
  status-tried:
    backgroundColor: transparent
    textColor: "{colors.success}"
    typography: "{typography.badge}"
    icon: 12px
    gap: 4px
  input:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: 52px
    padding: 16px
  fab:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-dark}"
    rounded: "{rounded.full}"
    size: 56px
    hover: "#2B2B2B"
  sheet:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
    padding: 20px
  toast:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-dark}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.lg}"
    padding: 16px
  toast-action:
    backgroundColor: "transparent"
    textColor: "{colors.on-dark}"
    typography: "{typography.action}"
    rounded: "{rounded.full}"
    height: 44px
    padding: 12px
  notice-warning:
    backgroundColor: "{colors.warning-soft}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: 16px
  notice-error:
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: 16px
  empty-state:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    padding: "48px 16px 0"
    textAlign: "center"
    maxContentWidth: 280px
  empty-state-title:
    typography: "{typography.title-lg}"
    textColor: "{colors.ink}"
  empty-state-button:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-dark}"
    typography: "{typography.button}"
    rounded: "{rounded.full}"
    height: 48px
    padding: "0 24px"
    fontWeight: 700
    shadow: "0 6px 20px -8px rgba(16,16,16,0.4)"
  storage-error:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: 20px
  skeleton:
    backgroundColor: "{colors.skeleton}"
    rounded: "{rounded.lg}"
```

## Do's and Don'ts

- **Do** держать один экран светлым: серый холст, белые карточки, чёрный текст. Если хочется «оживить» — добавляйте воздух, а не декор.
- **Do** держать зелёный точечным: `success` — текст и галочка «Попробовано», `accent-soft` — кратковременная подсветка новой карточки. Постоянных зелёных заливок нет: главное действие и FAB — чёрные.
- **Do** сохранять 44 px для любого тапа, включая удаление, чипы и действие статуса. 48 px — для главных кнопок.
- **Do** использовать `muted` только для второстепенного текста и проверять контраст на `surface-muted` (там он не проходит — внутри серых пилюль используйте `ink`).
- **Do** оставлять карточки плоскими: тень — признак плавающего слоя, а не карточки.
- **Do** соблюдать один breakpoint 640 px и одну колонку.
- **Do** уважать `prefers-reduced-motion`: подсветка становится статичной, скелетон не пульсирует.
- **Do** использовать shadcn/ui компоненты (`Button`, `Badge`, `Input`, `ToggleGroup`, `Skeleton`, `Alert`, `Dialog`) вместо кастомных CSS-компонентов.

- **Don't** переносить функции образца: вкладки, «Активные/Завершённые», поиск, «назад», заказы, адреса, купоны, перфорацию, «Получить», нижнюю навигацию.
- **Don't** добавлять цветовое кодирование категорий сверх четырёх утверждённых пар. Метка категории имеет смысл навигации.
- **Don't** брать для категорий красный и оранжевый: эти зоны закреплены за `danger` и `warning`, и постоянная метка начинает читаться как ошибка или предупреждение.
- **Don't** делать статус «Хочу попробовать» текстовой ссылкой или пилюлей: он не показывается, остаётся только `sr-only`-текст. «Попробовано» — зелёный текст с галочкой без фона. Ни один статус не выглядит кнопкой.
- **Don't** использовать `accent` для текста, иконок, рамок и больших фонов: `accent` на белом — 1.6:1. Текст «Попробовано» — только `success` (8.4:1).
- **Don't** использовать белый текст на `accent`: это 1.6:1. На `accent` допустим только `ink`.
- **Don't** добавлять тени карточкам, чипам, кнопкам и полям; не добавлять рамки карточкам и чипам.
- **Don't** смешивать антикву и гротеск, вводить второй шрифт или внешние веб-шрифты.
- **Don't** использовать верхний регистр и положительный трекинг для русского текста.
- **Don't** применять градиенты, glassmorphism, неон, цветные тени, перфорацию и пунктирные рамки.
- **Don't** добавлять тёмную тему: её нет в границах версии.
- **Don't** анимировать появление карточек, кроме 1.5-секундной подсветки новой записи.
- **Don't** делать кнопку-иконку удаления меньше 44 px и красить её в красный в покое.
- **Don't** использовать радиусы вне шкалы и больше трёх уровней скругления на экране.
- **Don't** заменять outline-кнопку действия на текстовую ссылку: PRD требует видимую рамку и высоту не менее 44 px.
