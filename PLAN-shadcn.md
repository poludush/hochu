# План перехода на shadcn/ui

**Статус:** реализован частично
**Дата:** 2026-11-08
**Проект:** «Хочу попробовать» — React 19.3.1, TypeScript 7.0.2, Vite 8.3.6
**Цель:** заменить подходящие UI-элементы на shadcn/ui, сохранив функции, тексты, сценарий, данные в `localStorage` и общую компоновку.

**Фактически внедрено:** `Button`, `Input`, `Label`, `Badge`, `Alert`. Фильтры, скелетон, undo-тост и форма на нативном `<dialog>` остаются собственными.

---

## 1. Проверка доступности

Проверка выполнена в одноразовой копии проекта; рабочий проект не изменялся.

| Проверка | Результат |
| --- | --- |
| `registry.npmjs.org` | HTTP 200 |
| `ui.shadcn.com` | HTTP 200 |
| Registry компонентов shadcn | HTTP 200 |
| `shadcn` CLI | 4.23.0, запускается |
| `shadcn init` | нашёл Vite, Tailwind v4 и alias |
| `shadcn add` | создал 13 компонентов без ошибок |
| `tsc -b && vite build` | проходит |
| Tailwind CSS | 4.3.5 |
| `@tailwindcss/vite` | 4.3.5 |
| `radix-ui` | 1.8.1 |
| `cn` | 0.5.2 |
| `lucide-react` | 1.70.0 |

Вывод: библиотека доступна, переход технически возможен.

### 1.1. Ограничения среды

1. **npm-кэш принадлежит root.** `~/.npm` недоступен для записи, обычный `npm`/`npx` падает с `EPERM`. Решение — локальный кэш:
   ```bash
   export npm_config_cache="$PWD/.tools/npm-cache"
   ```
2. **`pnpm` нет в `PATH`, corepack-кэш недоступен.** `shadcn init` определяет пакетный менеджер по `pnpm-lock.yaml` и вызывает `pnpm`. Решение — поставить `pnpm` в локальный Node:
   ```bash
   export PATH="$PWD/.tools/node/bin:$PATH"
   export npm_config_cache="$PWD/.tools/npm-cache"
   npm install -g pnpm@12.18.0
   pnpm --version
   ```
   `npm` установит `pnpm` в `.tools/node/bin`, который уже используется через `dev.sh`/`build.sh`.
3. **TypeScript 7 удалил `baseUrl`.** Официальная инструкция shadcn для Vite всё ещё добавляет `baseUrl`; с TS 7 это ошибка `TS5102`. Нужно оставить только `paths`:
   ```json
   "paths": { "@/*": ["./src/*"] }
   ```
   Проверено: `shadcn init` и `tsc -b` работают без `baseUrl`.
4. **Vite 8 и `__dirname`.** Использовать `import.meta.dirname` в `vite.config.ts`, иначе появится предупреждение о будущем native config loader.

---

## 2. Согласованные решения

| № | Решение |
| --- | --- |
| D1 | **Отметка выполнения — вариант A:** пассивный `Badge` + отдельная `Button variant="outline"` с видимой рамкой и высотой не менее 44 px. Тексты и стрелка остаются прежними. |
| D2 | **Пассивный статус не выглядит как кнопка:** без рамки, без фона-«таблетки», без hover-эффекта; только текст и маркер. Вместе с D1 это два согласованных визуальных изменения; остальная компоновка не меняется. |
| D3 | **Форма добавления:** нативный `<dialog>` заменяется на shadcn `Dialog` отдельным этапом, чтобы не смешивать с миграцией контролов. |
| D4 | **План хранится в `PLAN-shadcn.md`.** |
| D5 | **`Card` не входит в первый проход.** Его можно добавить позже, чтобы не менять семантику `li`/`h2` и не бороться с `flex`/`gap`. |
| D6 | **Undo-тост остаётся кастомным.** `Sonner` изменил бы позиционирование, таймер и поведение фокуса; новых функций не добавляем. |

---

## 3. Карта замен

| Элемент | Сейчас | Компонент shadcn | Что сохраняем / что меняем |
| --- | --- | --- | --- |
| Основные кнопки | `.button--primary` | `Button` + app-размеры | 46 px высота, радиус 13 px, цвет `#c04e2d`, disabled-состояние |
| Второстепенные кнопки | `.button--ghost` | `Button variant="outline"` | Рамка `#d7cdbe`, фон `#fffdf9`, hover |
| Опасная кнопка | `.button--danger` | `Button variant="outline"` + классы | Светлый фон, красный текст, без «тяжёлой» заливки |
| Иконка удаления | `.icon-button` | `Button variant="ghost" size="icon"` | 44×44 px, `data-action="delete"`, `aria-label` |
| FAB | `.fab` | `Button size="icon"` | 58×58 px, fixed-позиция, круглая форма, тень |
| Поле ввода | `.form-input` | `Input` + `Label`/`Field` | 50 px, 16 px текст, autofocus, `maxLength=120`, `aria-invalid`, `aria-describedby` |
| Подсказка/ошибка поля | `.form-hint` | `FieldDescription` | 12 px, цвет ошибки, `aria-live="polite"`, тексты без изменений |
| Статус | `.status-label` (pill) | `Badge` с визуальным сбросом | **Без рамки, фона и pill**; только текст + маркер. `Badge` остаётся семантической обёрткой |
| Действие статуса | `.status-action` | `Button variant="outline"` | Те же тексты, стрелка, видимая рамка, высота не менее 44 px, `data-action="status"`, `aria-describedby`, `aria-label` |
| Метка категории | `.category-tag` | `Badge` | Цвета четырёх категорий, точка, 24 px |
| Фильтр категорий | `.chip` | `ToggleGroup type="single"` | `rovingFocus={false}`, `aria-pressed`, счётчики, горизонтальный скролл |
| Выбор категории | `.category-option` | `ToggleGroup type="single"` | Ни одна не выбрана по умолчанию, 44 px, `aria-pressed` |
| Системные уведомления | `.system-notice` | `Alert` | `role="status"` для предупреждения, `role="alert"` для ошибки, иконка |
| Скелетон | `.skeleton-card` | `Skeleton` | 132 px, радиус 18 px, шиммер можно сохранить классом |
| Экран ошибки хранения | `StorageErrorScreen` | `Button` + lucide-иконка | Структура и инлайновое подтверждение сброса не меняются |
| Иконки | inline SVG `Icons.tsx` | `lucide-react` | `Plus`, `Trash2`, `TriangleAlert`; размеры 18–25 px |
| Форма добавления | нативный `<dialog>` | `Dialog` (этап 6) | Bottom sheet на телефоне, центр на десктопе, без кнопки X |
| Undo-тост | кастомный | не мигрируется | Таймер 5 с, позиционирование, тёмное оформление |
| Заголовок, счётчик, пустые состояния | собственная типографика | не мигрируются | Компоновка и тексты |

### 3.1. Статус: как именно

```tsx
<Badge
  id={statusId}
  variant="ghost"
  className={[
    'h-auto gap-1.5 rounded-none border-0 bg-transparent px-0 py-0 text-xs font-semibold hover:bg-transparent hover:text-current',
    isTried ? 'status-label--tried' : 'status-label--want',
  ].join(' ')}
>
  <span className="status-mark" aria-hidden="true" />
  {isTried ? 'Попробовано' : 'Хочу попробовать'}
</Badge>
```

Требования:

- `Badge` рендерится как `span`, не фокусируется, не имеет `role="button"`.
- Убрать `background`, `border`, `padding`, `border-radius`, `min-height` у статуса.
- Цвет текста: «Хочу попробовать» — `--muted-foreground`, «Попробовано» — `--success`.
- После чистки `.status-label--want` и `.status-label--tried` задают **только цвет текста**, без `background`, `padding` и `border-radius`.
- Маркер: существующий `.status-mark` (8 px), у «Попробовано» — заливка.
- `hover:bg-transparent` и `hover:text-current` обязательны, потому что у `Badge variant="ghost"` есть hover-стили.

Действие остаётся отдельной кнопкой:

```tsx
<Button
  variant="outline"
  className={[
    'status-action h-auto min-h-11 w-fit max-w-full justify-start gap-[5px] whitespace-normal rounded-[13px] border border-[var(--border-strong)] bg-transparent px-3 py-2 text-left text-[0.8125rem] font-semibold text-[var(--primary)] no-underline shadow-none hover:border-[#c8bdad] hover:bg-transparent hover:text-[var(--primary-hover)]',
    isTried ? 'text-[var(--ink)] hover:text-[var(--ink)]' : '',
  ].join(' ')}
  data-action="status"
  aria-describedby={statusId}
  aria-label={/* прежний текст */}
>
  {isTried ? 'Вернуть в «Хочу»' : 'Отметить как попробованное'}
  <span aria-hidden="true">→</span>
</Button>
```

Требования к действию статуса:

- Видимая рамка `--border-strong`, прозрачный фон, радиус 13 px; кнопка больше не выглядит текстовой ссылкой, подчёркивание убирается.
- Высота не меньше 44 px (`h-auto min-h-11`), ширина по содержимому (`w-fit max-w-full`). На 320 px текст переносится, а не обрезается (`whitespace-normal text-left`).
- Тексты «Отметить как попробованное» / «Вернуть в «Хочу»» и стрелка `→` остаются дословно.
- На приглушённой карточке — тот же контур, текст `--ink-soft`; hover только усиливает рамку и меняет цвет текста, без заливки.
- `data-action="status"`, `aria-describedby` и `aria-label` сохраняются, чтобы не сломать фокус и озвучивание.

---

## 4. Зависимости

### 4.1. Добавить

| Пакет | Версия | Тип | Назначение |
| --- | --- | --- | --- |
| `tailwindcss` | 4.3.5 | build | База Tailwind v4 |
| `@tailwindcss/vite` | 4.3.5 | build | Плагин Vite |
| `shadcn` | 4.23.0 | dep | CLI и `@import "shadcn/tailwind.css"` |
| `tw-animate-css` | 1.4.0 | dep | Анимации Dialog/overlay |
| `radix-ui` | 1.8.1 | dep | Dialog, Checkbox, Label, ToggleGroup, Slot |
| `class-variance-authority` | 0.7.1 | dep | Варианты Button/Badge/Alert |
| `lucide-react` | 1.70.0 | dep | Иконки |
| `cn` | 0.5.2 | dep | Замена `clsx` + `tailwind-merge` |

`@types/node` 24.19.2 уже есть в devDependencies.

### 4.2. Удалить

| Пакет | Причина |
| --- | --- |
| `@fontsource-variable/geist` | `shadcn init` добавляет Geist и меняет шрифт; сохраняем системный и serif-шрифты проекта |

### 4.3. Не добавлять

- отдельные `@radix-ui/react-*` — в shadcn v4 используется единый `radix-ui`;
- `clsx`, `tailwind-merge` — их заменяет `cn`;
- `react-hook-form`, `zod`, `date-fns`, `recharts` — новых функций и форм нет;
- `sonner` — undo-тост остаётся кастомным;
- `@radix-ui/react-alert-dialog` — подтверждение сброса остаётся инлайновым.

---

## 5. Конфигурация

### 5.1. `tsconfig.json` и `tsconfig.app.json`

Добавить только `paths`, без `baseUrl`:

```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

### 5.2. `vite.config.ts`

```ts
import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
})
```

### 5.3. `components.json`

Генерируется CLI:

```json
{
  "style": "radix-nova",
  "rsc": false,
  "tsx": true,
  "tailwind": {
    "config": "",
    "css": "src/index.css",
    "baseColor": "neutral",
    "cssVariables": true,
    "prefix": ""
  },
  "iconLibrary": "lucide",
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils",
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks"
  }
}
```

### 5.4. `src/lib/utils.ts`

Генерируется CLI:

```ts
export { cn } from "cn"
```

### 5.5. `src/index.css`

Порядок:

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";

@custom-variant dark (&:is(.dark *));

:root {
  /* бренд-токены shadcn */
}

/* существующие стили приложения */

@theme inline {
  /* маппинг --color-* и --font-* */
}

@layer base {
  /* базовая типографика */
}
```

Важно: `@import` должны идти первыми. Существующие стили не удаляем на этом этапе.

---

## 6. Критично: конфликт CSS-токенов

`shadcn init` записывает свои `--muted`, `--accent`, `--border`, `--primary` и другие в `:root`. В текущем CSS уже есть `--muted` (цвет текста), `--accent` (брендовый терракотовый) и `--border`. Без подготовки `init` перезапишет их нейтральными `oklch`-значениями и сломает палитру.

### 6.1. Переименовать legacy-токены до `init`

| Сейчас | Куда переходит | Значение |
| --- | --- | --- |
| `--bg` | `--background` | `#f5f1e9` |
| `--surface` | `--card` | `#fffdf9` |
| `--ink` | `--foreground` | `#27231d` |
| `--muted` | `--muted-foreground` | `#6f665a` |
| `--accent` | `--primary` | `#c04e2d` |
| `--accent-hover` | `--primary-hover` (custom) | `#a94225` |
| `--accent-ink` | `--primary-foreground` | `#fffaf5` |
| `--danger` | `--destructive` | `#ae2f22` |
| `--border` | `--border` | `#e6dfd3` (значение совпадает) |

`--bg-glow`, `--surface-muted`, `--ink-soft`, `--border-strong`, `--success*`, `--notice-*`, `--shadow-*`, `--font-*`, `--content-*` остаются кастомными.

После механической замены `var(--...)` в CSS старые определения удалить. Тогда `init` сможет безопасно создать собственные `--muted`, `--accent` и `--border`.

### 6.2. Итоговые значения shadcn-токенов

```css
:root {
  --background: #f5f1e9;
  --foreground: #27231d;
  --card: #fffdf9;
  --card-foreground: #27231d;
  --popover: #fffdf9;
  --popover-foreground: #27231d;
  --primary: #c04e2d;
  --primary-foreground: #fffaf5;
  --primary-hover: #a94225;
  --secondary: #f0ece3;
  --secondary-foreground: #27231d;
  --muted: #f0ece3;
  --muted-foreground: #6f665a;
  --accent: #f0ece3;
  --accent-foreground: #27231d;
  --destructive: #ae2f22;
  --destructive-foreground: #fffaf5;
  --border: #e6dfd3;
  --input: #d7cdbe;
  --ring: #c04e2d;
  --radius: 0.8125rem; /* 13px; rounded-xl ≈ 18px */
}
```

`--radius: 0.8125rem` даёт `rounded-lg` = 13 px (кнопки/инпуты) и `rounded-xl` ≈ 18 px (карточки).

### 6.3. Шрифты

`init` добавляет:

```css
@import "@fontsource-variable/geist";
```

и ставит `--font-sans: 'Geist Variable', sans-serif`. Это меняет внешний вид. Нужно:

- удалить импорт Geist и зависимость `@fontsource-variable/geist`;
- в `@theme inline` задать:
  ```css
  --font-sans: var(--font-body);
  --font-heading: var(--font-body);
  ```
- заголовок приложения продолжает использовать `--font-display` через `.app-header__title`;
- `CardTitle`/`DialogTitle` используют `font-heading`, то есть системный шрифт, как сейчас.

### 6.4. Слои CSS

Текущие стили — без `@layer`, поэтому они перебивают Tailwind-утилиты. Это удобно для переходного периода: можно навесить старый класс на shadcn-компонент и получить пиксель-в-пиксель.

Правило миграции:

1. На этапе контролов использовать `className="button button--primary"` и аналоги, чтобы не менять внешний вид.
2. Для каждого мигрированного элемента отдельно удалять его старый CSS и заменять утилитами/вариантами.
3. Не оборачивать весь `index.css` в `@layer components` сразу — это изменит приоритеты и может дать визуальный дрейф.

---

## 7. Этапы

### Этап 0. Бэкап и базовые скриншоты

- В проекте нет git, поэтому сделать копию:
  - `src/`
  - `package.json`, `pnpm-lock.yaml`
  - `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`
  - `vite.config.ts`, `index.html`
- Снять скриншоты 390×844, 768×1024, 1280×1000 в демо-режиме `?demo=1`.
- Сохранить текущий сырой `localStorage` (`hochu.wishes.v1`) в отдельный файл/профиль, не очищая данные пользователя.
- Зафиксировать список текстов и чек-лист из `PLAN-v2.md` §10.

**Критерий:** есть точка возврата и эталон для сравнения.

### Этап 1. Инфраструктура

- Поставить локальный `pnpm` (см. §1.1).
- Установить Tailwind:
  ```bash
  pnpm add -D tailwindcss@4.3.5 @tailwindcss/vite@4.3.5
  ```
- Добавить `@import "tailwindcss";` в начало `src/index.css`.
- Настроить `tsconfig` и `vite.config.ts` (см. §5).
- Выполнить:
  ```bash
  pnpm dlx shadcn@4.23.0 init --base radix --preset nova --yes
  ```
- Добавить компоненты:
  ```bash
  pnpm dlx shadcn@4.23.0 add button input label checkbox badge card alert skeleton dialog toggle-group field separator --yes
  ```
- Проверить, что появились `components.json`, `src/lib/utils.ts`, `src/components/ui/*`.

**Критерий:** `pnpm build` и `pnpm lint` проходят; приложение открывается; визуально ещё не менялось.

### Этап 2. Токены, шрифты, базовая проверка

- Выполнить замену токенов из §6.1 до или сразу после `init`, но до работы с компонентами.
- Задать бренд-значения из §6.2.
- Удалить Geist и настроить `--font-sans`/`--font-heading`.
- Удалить/не использовать сгенерированные `--sidebar-*` и `--chart-*`, если они не нужны (необязательно).
- Сравнить скриншоты с эталоном.

**Критерий:** цвета, шрифты, радиусы и компоновка совпадают с текущими. После этапа 3 допустимы только два согласованных отличия: плоский статус без pill и outline-кнопка действия статуса.

### Этап 3. Контролы

Порядок:

1. `Button`:
   - primary: «Добавить желание», «Добавить», «Создать/перезаписать копию и начать заново»;
   - outline: «Повторить», «Скачать копию», «Отмена», «Начать новый каталог»;
   - ghost: «Отмена» в форме;
   - icon: удаление, FAB.
2. `Input` + `Label`/`Field` + `FieldDescription`.
3. `Badge`:
   - категория;
   - статус (плоский, по D2).
4. `Button variant="outline"` для действия статуса: видимая рамка, `min-h-11`, тексты и стрелка без изменений.
5. `Alert` для системных уведомлений.
6. `Skeleton` для загрузки.
7. `StorageErrorScreen`: кнопки + иконка, структура и инлайновый confirm без изменений.

**Критерии:**

- Все тексты дословно прежние.
- 44×44 px для интерактивных элементов.
- Фокус: после добавления — на действии новой карточки; после удаления — на следующей карточке/кнопке пустого состояния; после сброса — на кнопке пустого состояния.
- `aria-live`-сообщения прежние.
- Статус не фокусируется и не выглядит кнопкой.
- Ошибки записи не меняют карточку/статус.

### Этап 4. Фильтры и категории

- `FilterChips` → `ToggleGroup type="single"`:
  - `value={filter}`;
  - `onValueChange` игнорирует пустую строку;
  - `rovingFocus={false}`;
  - `spacing={2}`;
  - `aria-label` у чипа с количеством: `«Еда: 3»`;
  - `aria-pressed` автоматически от Radix.
- `AddWishSheet`:
  - `ToggleGroup type="single"` для категорий;
  - `value={category ?? ''}`;
  - при снятии выбора — `null`;
  - `aria-labelledby` указывает на `legend`.

**Критерии:**

- Tab проходит по всем чипам, как сейчас.
- Счётчики и выбранное состояние совпадают.
- На 320 px нет горизонтального переполнения.
- Пустая категория и сброс фильтра работают как раньше.

### Этап 5. Dialog (отдельно)

Заменить нативный `<dialog>` на `Dialog`:

- `DialogContent`:
  - `showCloseButton={false}` — отдельной кнопки закрытия нет;
  - `aria-describedby={undefined}` — подсказка остаётся у input;
  - mobile: `top-auto bottom-0 translate-y-0 max-w-none rounded-b-none rounded-t-[24px]`;
  - desktop: центрированная панель `max-w-[480px]`;
  - `max-h-[92svh] overflow-y-auto`;
  - safe-area padding снизу.
- `DialogOverlay`: тот же фон `rgba(38, 31, 23, 0.46)` и blur 3 px.
- `DialogTitle asChild` оборачивает существующий `<Label htmlFor="add-wish-title">`, чтобы не дублировать текст и сохранить `<label>`.
- Autofocus на input.
- Esc, клик по оверлею, «Отмена» — закрывают.
- Убрать ручную блокировку `document.body.style.overflow`; Radix делает это сам.
- Проверить возврат фокуса: если Radix и `App.tsx` конфликтуют, добавить `onCloseAutoFocus={(event) => event.preventDefault()}` и оставить ручной возврат из `App.tsx`.

**Критерии:**

- Фокус-ловушка, Esc, оверлей, autofocus.
- Фокус возвращается на FAB или кнопку пустого состояния.
- На телефоне — снизу, на десктопе — по центру.
- Нет кнопки X и английского «Close».
- Ошибка сохранения оставляет форму открытой и значения на месте.

### Этап 6. Чистка

- Удалить старые CSS-правила мигрированных элементов:
  `button`, `form-input`, `form-label`, `form-hint`, `category-option`, `chip`, `status-label` (оставить только цвет/маркер), `skeleton-card` (если заменён), `sheet*` (после Dialog).
- Удалить `Icons.tsx`, если все иконки заменены lucide.
- Удалить `@fontsource-variable/geist`.
- Проверить, что не осталось дублирующих стилей и неиспользуемых зависимостей.
- Прогнать полный чек-лист.

**Критерий:** визуальная регрессия отсутствует; сборка и линт чистые.

---

## 8. Что сохраняется

### 8.1. Данные

Не меняются:

- `src/types.ts`;
- `src/data/catalog.ts`;
- `src/data/wishRepository.ts`;
- ключ `hochu.wishes.v1`;
- формат `{ version: 1, items: Wish[] }`;
- backup-ключ `hochu.wishes.v1.backup`;
- логика чтения/записи, backup, reset, restore.

Миграции данных нет. Существующие записи загружаются как есть и не перезаписываются при старте.

### 8.2. Тексты

Все текущие строки сохраняются дословно. Новые видимые тексты не добавляются. У `Dialog` отключается стандартная кнопка «Close». Проверка — сравнение строк до/после (ручное или grep по кириллице).

Ключевые тексты:

- «Хочу попробовать», «0 желаний» и склонения;
- «Пока пусто. Добавьте первое желание»;
- «В категории «…» пока ничего нет»;
- «Хранилище недоступно. Изменения не сохранятся после перезагрузки.»;
- «Что хочу попробовать», «Например, пад тай»;
- «Введите название», «Введите название и выберите категорию», «Выберите категорию»;
- «Еда», «Фильмы», «Книги», «Места»;
- «Отметить как попробованное», «Вернуть в «Хочу»»;
- «Хочу попробовать», «Попробовано»;
- тексты ошибок хранения и сброса;
- «Удалено.», «Отменить»;
- «Добавлено: …», «Добавлено в текущую сессию: …», «Восстановлено: …», «Новый каталог создан.».

### 8.3. Сценарий

- Первый запуск: пустой каталог, нет фильтров и FAB, одна кнопка добавления.
- Добавление: форма, валидация, сброс фильтра, скролл, подсветка 1,5 с, `aria-live`, фокус на действии.
- Смена статуса в обе стороны; ошибка записи не меняет статус.
- Удаление: карточка исчезает после успешной записи, тост 5 с, undo с полным восстановлением.
- Удаление последней записи и undo.
- Пустая категория при наличии других записей.
- Битый JSON, несовместимая версия, недоступный `localStorage`.
- Backup/reset, перезапись копии, сбои backup/reset.
- Демо-режим не пишет в пользовательский `localStorage`.
- `prefers-reduced-motion`.

### 8.4. Компоновка

- Ширина контента 540 px, отступы 16 px.
- Заголовок и счётчик не меняются.
- Список карточек: gap 10 px, карточка: padding 11/12 px, радиус 18 px.
- FAB: fixed справа снизу, 58 px.
- Телефон: bottom sheet; десктоп: центрированная панель.
- 320 px: нет горизонтального переполнения.
- 44 px области нажатия.

---

## 9. QA-чек-лист

### 9.1. Автоматические

- [ ] `pnpm lint` — 0 ошибок/предупреждений.
- [ ] `pnpm build` — успешно.
- [ ] Production bundle не содержит демо-данных.
- [ ] `git`-аналог diff: изменены только UI-файлы, `src/data/*` и `src/types.ts` не тронуты.

### 9.2. Данные

- [ ] Существующий валидный `localStorage` загружается, ключ не перезаписывается при старте.
- [ ] Добавление сохраняется после F5.
- [ ] Смена статуса сохраняется после F5.
- [ ] Удаление сохраняется сразу; undo возвращает все поля.
- [ ] Undo исчезает через 5 секунд; повторное удаление заменяет предыдущее.
- [ ] Битый JSON: экран ошибки, исходная строка не изменена.
- [ ] Несовместимая версия: ошибка, без автоперезаписи.
- [ ] «Повторить» не меняет повреждённые данные.
- [ ] Сброс: backup, пустой каталог, подтверждение, перезапись копии.
- [ ] Сбой backup: сброс не выполнен, данные не изменены.
- [ ] Сбой записи пустого каталога после backup: остаёмся в ошибке.
- [ ] Недоступный `localStorage`: работа в памяти, предупреждение, нет записи.
- [ ] Демо `?demo=1`: 8 карточек, реальный ключ не читается и не пишется.
- [ ] Сравнить сырой `localStorage` до/после миграции — побайтово не изменился.

### 9.3. Интерфейс и доступность

- [ ] 320 px: нет горизонтального скролла.
- [ ] 390/768/1280 px: компоновка совпадает с эталоном.
- [ ] Все интерактивные области ≥ 44×44 px.
- [ ] Tab: фильтры, категории, форма, карточки — в прежнем порядке.
- [ ] Статус не фокусируется и не выглядит кнопкой.
- [ ] Кнопка действия статуса: видимая рамка, `min-h-11`, тексты и стрелка сохранены; на 320 px текст переносится.
- [ ] `aria-pressed` у фильтров и категорий.
- [ ] `aria-describedby` статуса указывает на пассивный статус.
- [ ] `aria-live` добавления/восстановления.
- [ ] `aria-invalid` и подсказки формы.
- [ ] Dialog: фокус-ловушка, Esc, оверлей, autofocus, возврат фокуса.
- [ ] Нет кнопки X и текста «Close».
- [ ] `prefers-reduced-motion`: нет анимации подсветки; Radix-анимации отключены.
- [ ] Скринридер: статус, кнопка действия, уведомления не дублируются.
- [ ] Ошибка записи при добавлении/статусе/удалении.

### 9.4. Визуальная регрессия

- [ ] Цвета категорий: еда, фильмы, книги, места.
- [ ] Приглушённая карточка «Попробовано».
- [ ] Подсветка новой карточки 1,5 с.
- [ ] FAB, тост, пустые состояния.
- [ ] Шрифты: системный body и serif-заголовок.
- [ ] Радиусы: кнопки 13 px, карточки 18 px.
- [ ] Статус: без рамки/фона/pill, только текст и маркер.
- [ ] Действие статуса: outline-кнопка с видимой рамкой, без подчёркивания, тексты и стрелка прежние.

---

## 10. Риски и меры

| Риск | Вероятность | Мера |
| --- | --- | --- |
| `init` перезапишет `--muted`/`--accent`/`--border` | Высокая | Переименовать legacy-токены до init; задать бренд-значения вручную; скриншот-дифф |
| Tailwind Preflight изменит базовые стили | Средняя | Оставить legacy CSS без слоёв; проверить фон, списки, кнопки, input, dialog |
| TS 7 `baseUrl` | Высокая | Только `paths`, без `baseUrl`; проверять `tsc -b` |
| `pnpm`/npm cache | Высокая | Локальный `pnpm` и `npm_config_cache` в `.tools` |
| Geist меняет шрифт | Высокая | Удалить импорт и зависимость; `--font-sans: var(--font-body)` |
| Legacy CSS перебивает Tailwind | Средняя | Переходные классы; удалять старые правила по одному элементу |
| ToggleGroup ломает Tab | Средняя | `rovingFocus={false}`; проверить клавиатуру |
| Dialog конфликтует с ручным фокусом | Средняя | `onCloseAutoFocus` + ручной возврат; отдельный этап |
| Card меняет `flex`/`gap` | Средняя | Не включать в первый проход |
| `Alert` меняет `role`/обрезку заголовка | Низкая | `role="status"` для предупреждения; `line-clamp-none` |
| Рост CSS-бандла | Низкая | Tailwind генерирует только используемые классы; проверить размер |
| Нет git | Высокая | Бэкап `src/`, конфигов, lockfile до начала |

---

## 11. Откат

При проблемах:

1. Остановить dev-сервер.
2. Восстановить из `.backup/`:
   - `src/`;
   - `package.json`, `pnpm-lock.yaml`;
   - `tsconfig*.json`, `vite.config.ts`.
3. Удалить `components.json`, `src/components/ui/`, `src/lib/utils.ts`.
4. Выполнить `pnpm install`.
5. Проверить, что `localStorage` не тронут (миграция данных не выполняется).

Данные пользователя при откате не затрагиваются.

---

## 12. Вне объёма

- Новые функции: поиск, редактирование, заметки, рейтинги, свои категории, фильтр по статусу, тёмная тема, PWA.
- Замена undo-тоста на `Sonner`.
- Замена инлайнового подтверждения сброса на `AlertDialog`.
- `CardHeader`/`CardTitle`/`CardFooter` с изменением семантики `h2`/`li`.
- Изменение `localStorage`-схемы, ключей, backup-логики.
- Переработка общей компоновки, ширины, отступов, позиции FAB.
- Новые тексты и кнопки.

---

## 13. Порядок выполнения

1. Бэкап и эталонные скриншоты.
2. Локальный `pnpm`, Tailwind, alias, `shadcn init`.
3. Токены, шрифты, удаление Geist.
4. `Button`, `Input`, `Field`, `Badge`, `Alert`, `Skeleton`, статус.
5. `ToggleGroup` для фильтров и категорий.
6. `Dialog` отдельным этапом.
7. Чистка CSS/иконок/зависимостей.
8. Полный QA и сравнение скриншотов.

После каждого этапа: `pnpm lint`, `pnpm build`, проверка сценария и скриншот-дифф. Код данных и `localStorage` не меняются.
