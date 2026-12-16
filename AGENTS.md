# Правила для ИИ-агентов

## Общее

- Пакетный менеджер — pnpm, не npm и не yarn. Скрипты запускай через `pnpm run <скрипт>`, исполняемые файлы пакетов — через `pnpm exec <команда>`: сокращение `pnpm <скрипт>` запускает встроенную команду pnpm, если её имя совпадает с именем скрипта (https://pnpm.io/cli/run).
- Ориентир — официальная документация инструментов для установленных версий (`node_modules`, `pnpm-lock.yaml`), а не память или примеры для старых версий.
- При любом изменении кода или конфигурации документация (`AGENTS.md`, `README.md`, комментарии) обновляется в той же правке.
- `AGENTS.md`, `README.md`, комментарии и собственные скиллы пишутся по-русски; скопированные скиллы зависимостей остаются как в источнике. Обращение в текстах: в `README.md` — к читателю на «вы», повелительно («запустите»); в `AGENTS.md` и собственных скиллах — к агенту на «ты»; комментарии и сообщения линтера — безлично (см. «Комментарии»).
- Код раскладывается по слоям Feature-Sliced Design (`app`, `pages`, `widgets`, `features`, `entities`, `shared`; `src/mocks` — моки для тестов, вне слоёв), импорты из других слоёв — через алиас `~/`. Архитектуру проверяет `pnpm run arch:check`.
- `src/app/router/generatedRouteTree.ts` не правь вручную: его генерирует `pnpm run routes:generate` (входит в `pnpm run types:check`). После изменения маршрутов добавляй его в коммит, иначе pre-commit заблокирует коммит.
- `eslint.config.js` собирает группы правил из `tooling/eslint/` (код, тесты, JSON и YAML, совместимость с Prettier), `vite.config.ts` — крупные блоки `build` и `test` из `tooling/vite/`; небольшие настройки остаются в корневом файле. Новую группу правил или крупный блок выноси туда же отдельным модулем.
- Переменные окружения (`VITE_*`) объявляй в `src/app/declarations/vite/client.d.ts` и добавляй в `.env.example`; наличие обязательных проверяй в `vite.config.ts` (через `loadEnv`), а не в коде приложения: там ошибка дала бы пустую страницу. `.env` не хранится в репозитории: на свежем клоне скопируй `.env.example` в `.env`.
- Версию Node.js проверяет `devEngines.runtime` в `package.json`: с `onFail: error` pnpm прерывает установку на версии вне `^26.0.0` (поле для среды разработки; `engines` описывает требования к потребителям пакета). `engineStrict` в `pnpm-workspace.yaml` делает то же для `engines.node` зависимостей. Обновляя Node.js, меняй вместе `.nvmrc`, мажорную версию `@types/node`, `devEngines.runtime.version`, образ `node:26-alpine` и `pnpm runtime set node 26` в `.gitlab-ci.yml`.
- `@tanstack/router-core` стоит в `devDependencies` только ради скилла `router-core` (см. `pnpm-workspace.yaml`). Обновляя `@tanstack/react-router`, ставь `@tanstack/router-core` той версии, от которой он зависит: иначе скилл может описывать другую версию, а в `node_modules` окажутся две копии пакета.
- CI — GitHub Actions (`.github/workflows/ci.yml`) и GitLab (`.gitlab-ci.yml`) с одинаковыми проверками: меняя одну конфигурацию, меняй и другую. Обновляя `playwright`, меняй и тег образа `mcr.microsoft.com/playwright` в задании `test` GitLab на ту же версию: в образе только браузеры своей версии (в GitHub Actions браузер ставит `pnpm run browsers:install`). Действия GitHub закреплены по SHA коммита с тегом в комментарии; их обновляет Dependabot (`.github/dependabot.yml`). Обновляя действие вручную, бери SHA коммита тега (`git ls-remote <репозиторий> 'refs/tags/<тег>*'`, строка `^{}` у аннотированного тега).
- Перед завершением задачи запускай `pnpm run check` (ESLint, Prettier, типы, архитектура, тесты); автоисправление линта и форматирования — `pnpm run check:fix`. ESLint запускается с `--max-warnings 0`: предупреждение валит проверку так же, как ошибка. Если после `eslint --fix` остались ошибки, форматирование не запускается: исправь их и повтори `pnpm run check:fix`.
- Исправляя ошибку, сначала добавь тест или правило линтера, которое без исправления падает: так она не вернётся.
- Сообщения коммитов — по Conventional Commits: `type(scope): subject`, строки до 100 символов (проверяет commitlint).
- Шаблон заранее настроен для того, что понадобится каждому проекту на его основе, даже если таких файлов пока нет: `.env` и XML в редакторе, JSON5 в ESLint, фикстуры Vitest, browser-тесты (`optimizeDeps.include`). Это не избыточность, не удаляй такие настройки. Исключения сортировки под это правило не подпадают (см. «Сортировка в конфигурациях»).
- В компонентах React ставь хук рядом с кодом, который его использует: хук вместе с его `useEffect` или обработчиком, следующий хук — ближе к месту использования, а не все хуки в начале компонента. Порядок вызова хуков при этом не должен зависеть от условий (правила хуков React).
- Пропсы компонента типизируй как `Readonly<Props>`; тело условий и циклов всегда в фигурных скобках (проверяет `curly`).
- Компонент с именем объявляй функцией (`function Card() {}`), а не стрелочной функцией в константе; встроенные модули Node.js импортируй с префиксом `node:`. Это и стиль JSX (самозакрывающиеся элементы, `<>…</>`, проп `disabled` без `={true}`, строки без лишних `{}`) проверяет ESLint.
- Пустая строка в теле функции отделяет логические шаги (подготовка, действие, проверка или очистка; в тестах — подготовка, действие, проверка), а не каждую инструкцию: инструкции одного шага идут подряд. Prettier сохраняет до одной пустой строки, но сам их не расставляет, а правила для этого в ESLint нет, поэтому соглашение соблюдается вручную.
- Строки, комментарии и регулярные выражения — до 120 символов (`@stylistic/max-len`). Длинную строку разбивай на части через `+`, длинный список классов Tailwind — через `classNames('…', '…')` из `~/shared/lib`.

## Комментарии

- Комментарии пиши по-русски, строчными комментариями `//` (в CSS — `/* */`), а не блоками JSDoc. Аннотации типов `/** @type … */` в JS-конфигах — не комментарии, их не убирай.
- Комментарии и сообщения линтера пишутся безлично: «Ключи сортируются…», «Тест с DOM называется…», а не «сортируем» и не «называй».
- Каждая настройка в файле конфигурации снабжена комментарием: зачем она нужна или что делает; очевидную группу настроек можно пояснить одним комментарием над ней. Исключения — файлы, формат которых не допускает комментариев (`.env.example`, `.nvmrc`, `package.json`, `tsr.config.json`): поля `package.json` поясняет этот файл (`devEngines` — в «Общем»), остальные — `README.md` и `vite.config.ts`.
- В `eslint.config.js`, модулях `tooling/`, `tsconfig*.json` и `vite.config.ts` помечай «Дополнение:» всё, чего нет в шаблоне Vite React + TypeScript. Если добавлен целый блок, пометка над ним относится и к вложенным настройкам.

## Тесты (Vitest)

- Запускай тесты командой `pnpm run test` (или `pnpm exec vitest run <путь>`): она выполняет их один раз. `pnpm run test:watch` оставляет Vitest в режиме наблюдения — для работы человека, не агента.
- `pnpm run test` не устанавливает браузер: если browser-тесты падают из-за отсутствующего Chromium, выполни `pnpm run browsers:install` (`pnpm run check` делает это сам).
- Тест лежит рядом с тестируемым файлом. Образец стиля — `src/shared/lib/classNames.test.ts`.
- `*.test.{ts,tsx}` выполняется в Node.js без DOM. Тест, которому нужен DOM, называй `*.browser.test.{ts,tsx}`: он выполняется в настоящем Chromium (Browser Mode), jsdom и Testing Library в проекте нет.
- Настройки одного проекта Vitest (`browser`, `unit`) задавай в нём, а не на верхнем уровне `test` в `tooling/vite/test.ts`: проекты наследуют верхний уровень (`extends` по умолчанию `true`).

### Как писать тесты

- Проверяй поведение, которое видит пользователь или вызывающий код, а не детали реализации (внутреннее состояние, приватные функции, CSS-классы). Название теста — коротко о поведении: `shows error when email is invalid`.
- Покрывай граничные случаи: пустые значения, `null`/`undefined`, границы диапазонов, пустые списки, ошибки и неуспешные запросы. Однотипные случаи с разными данными — через `test.for`.
- Не мокай лишнего: мокай только внешние границы (сеть — через MSW, время, браузерные API), а собственный код проекта — только когда без этого тест не написать. Роутер не мокай: рендери компонент внутри роутера с историей в памяти (пример — `src/pages/not-found/ui/NotFoundPage.browser.test.tsx`).

### Моки

- Перед каждым тестом моки сбрасываются (`mockReset`), поэтому в фабрике `vi.mock` задавай реализацию через `vi.fn(() => value)`, а не `.mockReturnValue(value)`: иначе тест получит `undefined`.
- Подмены Vitest восстанавливать вручную не нужно: перед каждым тестом сбрасываются шпионы `vi.spyOn` и подмены `vi.stubEnv` и `vi.stubGlobal`, после каждого — `vi.setSystemTime` и `vi.useFakeTimers`. В `afterEach` подмены последнего теста ещё действуют, в `afterAll` — все, кроме таймеров. Ручной сброс (`vi.clearAllMocks`, `vi.restoreAllMocks`, `vi.unstubAllGlobals` и т. п.) запрещает `no-restricted-properties`. Остальные подмены (атрибуты `document`, свойства прототипов) снимай в `afterEach`, а не в конце теста: упавшая проверка не должна оставлять их следующим тестам.

### Browser-тесты

- `test` импортируй из `~/mocks/test-extend`, а не из `vitest`: его фикстура запускает MSW.
- Рендери через `render` из `vitest-browser-react` (асинхронный, нужен `await`), ищи элементы локаторами `screen.getBy*` (предпочтительно `getByRole`) и проверяй их через `await expect.element(...)` — эта проверка сама повторяется, пока условие не выполнится.
- Действия выполняй методами локатора (`click`, `fill`) или через `userEvent` из `vitest/browser`, а не через `@testing-library/user-event`. Для интерактивных элементов проверяй и работу с клавиатуры (`userEvent.keyboard`, `userEvent.tab`) и фокус.
- Хук тестируй через небольшой тестовый компонент и `render`, а не через `renderHook`.
- Компоненты рендерятся в `StrictMode`: в тестах React, как и в разработке, вызывает эффекты дважды.
- В Vitest 5 текст сравнивается точно: `getByText('Save')` не найдёт «Save changes», `toHaveTextContent` требует полного совпадения и не принимает RegExp. Для части текста — `getByText('Save', { exact: false })` и `toMatchTextContent`.
- `vi.spyOn` на импортированный модуль (`import * as mod`) в браузере выбрасывает ошибку; используй `vi.mock(import('./module'), { spy: true })`.
- Если первый запуск нового теста падает с `Vite unexpectedly reloaded a test` после строки `dependency optimized: <пакет>` (или `dependencies optimized: <пакеты>`), это не ошибка теста: добавь пакет в `optimizeDeps.include` browser-проекта в `tooling/vite/test.ts`.

```tsx
import { http, HttpResponse } from 'msw'
import { expect } from 'vitest'
import { render } from 'vitest-browser-react'

import { test } from '~/mocks/test-extend'

test('shows error when loading fails', async ({ worker }) => {
  worker.use(http.get('/api/user', () => HttpResponse.json(null, { status: 500 })))

  const screen = await render(<UserCard />)

  await expect.element(screen.getByRole('alert')).toHaveTextContent('Failed to load')
})
```

### Запросы к API (MSW 3)

- Запросы мокай через MSW, а не подменой `fetch`. Общие успешные ответы — в `src/mocks/handlers.ts`; ответ для отдельного теста подменяй в тесте: `server.use(...)` из `~/mocks/node` в unit-тестах, `worker.use(...)` из контекста теста в browser-тестах. После каждого теста эти подмены сбрасываются.
- Запрос без хендлера — ошибка: в unit-тесте `fetch` отклоняется, в browser-тесте возвращается ответ 500, а в выводе появляется `[MSW] Error: intercepted a request without a matching request handler`. Добавь хендлер, а не ослабляй проверку.
- В Node.js `fetch` принимает только абсолютный URL: относительный (`/api/user`) падает с `Failed to parse URL` ещё до MSW. Код с относительными запросами тестируй в browser-тесте.
- В MSW 3 опция называется `onUnhandledFrame`; `onUnhandledRequest` из примеров для MSW 2 молча игнорируется.

## Сортировка в конфигурациях

- Ключи объектов, union-типы и другие конструкции JS/TS сортирует Perfectionist, импорты — `@ianvs/prettier-plugin-sort-imports`, классы Tailwind — `prettier-plugin-tailwindcss`; их вручную не переставляй.
- Порядок ключей и значений массивов в JSON и YAML, а также массивов из литералов в `*.config.{js,ts}` и `tooling/` проверяет ESLint (`jsonc/sort-*`, `perfectionist/sort-arrays`, `yml/sort-*`). После правки конфигурации запускай `pnpm run lint` (исправление — `pnpm run lint:fix`).
- Места, где порядок задан не алфавитом, перечислены в `tooling/eslint/code.js` и `tooling/eslint/json-yaml.js` с причинами: `lint-staged.config.js`, массивы `extends`, `importOrder`, `plugins`, `setupFiles`, массивы `compilerOptions.paths`, верхний уровень `package.json`, блоки `compilerOptions` и команды `before_script` и `script` в `.gitlab-ci.yml`. Исключение есть только для того, что уже есть в проекте (даже если в массиве пока один элемент): новое место добавляй в исключения вместе с ним (не заранее и не отключением правила, иначе `pnpm run lint:fix` молча переставит элементы), а исключение для удалённого места убирай.
- Комментарии разрешены только в `*.json5`, `*.jsonc`, `.vscode/*.json` и `tsconfig*.json` (в JSON5 разрешён и остальной его синтаксис); остальные JSON (`package.json`, `tsr.config.json`) читаются как строгий JSON.
- Остальное автоматически не проверяется, держи его по алфавиту сам: массивы с вызовами функций, объектами, переменными или шаблонными строками в JS/TS-конфигах (если порядок в них не важен), массивы объектов в JSON (например, `references` в `tsconfig.json`), ключи `.editorconfig`, строки `.gitignore` и `.prettierignore`. Добавляя элемент, ставь его на место по алфавиту, а не в конец.
- Среди непроверяемого не сортируй то, где порядок меняет поведение: секции `.editorconfig`, шаги заданий в `.github/workflows/ci.yml`, отрицания `!` в `.gitignore` (сразу после шаблона, который отменяют), `rules` в `.gitlab-ci.yml` (проверяются сверху вниз до первого совпадения), команды в `.husky/*`, порядок групп в `eslint.config.js` (`prettier` в конце), массивы конфигов и `extends` в `tooling/eslint/`, `plugins` в `vite.config.ts` (`tanstackRouter()` перед `react()`).
- Порядок по договорённости: группы `.gitignore` под комментариями — по первому шаблону группы; `codeSplitting.groups` в `tooling/vite/build.ts` — по убыванию `priority`.
- Если порядок важен, но это не очевидно, поясни это комментарием рядом.

## Порядок в тексте

- Перечисления имён (API, инструментов, ключей, команд, опций, пакетов, правил, файлов, языков) в документации, комментариях и строках — по алфавиту: без учёта регистра, без обратных кавычек Markdown, посимвольно по коду символа (латиница перед кириллицей), числа — в естественном порядке. Имя с определением («файл `.nvmrc`») сравнивается по имени. Перечисления описаний, а не имён («функции, сторы, мапперы»), и пункты-предложения упорядочиваются по смыслу. Если имена перечислены в паре с описаниями, по алфавиту идут имена, а описания — в их порядке: «архитектура и типы — Steiger, tsc».
- Другой порядок — только когда он несёт смысл: задаёт иерархию, последовательность действий или повторяет описываемый файл. Всё, что не по алфавиту и не в этом списке, — ошибка:
  - слои FSD — сверху вниз (`app`, `pages`, `widgets`, `features`, `entities`, `shared`), как в `importOrder` и структуре `src/`;
  - состав `pnpm run check` (ESLint, Prettier, типы, архитектура, тесты) и `lint-staged.config.js` (tsc, Steiger, Vitest) — в порядке выполнения;
  - список мест с порядком не по алфавиту в «Сортировке в конфигурациях» — в порядке блоков итоговой конфигурации ESLint (`tooling/eslint/code.js`, затем `tooling/eslint/json-yaml.js`); ключи `package.json` в комментарии `tooling/eslint/json-yaml.js` — в порядке шаблона Vite;
  - таблица скриптов в `README.md`: установка зависимостей и браузера идёт первой, остальные команды — по алфавиту.

## Различия с ui-kit

Структура и стиль согласованы с ui-kit — библиотекой компонентов того же автора. Различия, которые задаёт назначение или стек, остаются, не переноси их:

- ESLint, husky, lint-staged, Prettier и Steiger вместо Vite+ (Oxfmt, Oxlint); имена скриптов — по инструменту (`format`, а не `fmt`); порядок ключей проверяет ESLint, а не ручное соглашение. Массивы объектов, где порядок не важен, тоже идут по алфавиту, как массивы литералов, которые проверяет ESLint, а не по смыслу: одно правило для всех таких массивов. Комментарии переносятся в пределах 120 символов (`@stylistic/max-len`), без жадного переноса: его проверяет только скрипт аудита ui-kit.
- Блоки конфигурации — в `tooling/eslint/` и `tooling/vite/` по инструменту, а не плоским `tooling/`: корневых конфигов два, а не единый `vite.config.ts` Vite+. Модули ESLint — на JS, как `eslint.config.js`: TS-конфиг ESLint 10 загружает только через `jiti` или нестабильный флаг `unstable_native_nodejs_ts_config`. Вместо `satisfies` типы модулям ESLint даёт `defineConfig`, только в редакторе: JS-модули, как и `eslint.config.js`, tsc не проверяет.
- Feature-Sliced Design вместо atomic design; комментарии `//` без JSDoc и без обязательного типа результата функций: у приложения нет публичного API, документацию из JSDoc ничто не строит.
- tsconfig из шаблона Vite: `moduleResolution: bundler` и импорты без расширений, `strict` по умолчанию TypeScript 6, `noUnusedLocals` и `noUnusedParameters`. Неиспользуемый параметр удаляется (параметры перед используемым правило не проверяет: `args: 'after-used'`), а не переименовывается в `_…`: `@typescript-eslint/no-unused-vars` исключения для `_` не делает, в отличие от `no-unused-vars` Oxlint.
- `Readonly<Props>` (проверяет SonarJS, `prefer-read-only-props`) и хуки рядом с местом использования: в ui-kit их нет, в Oxlint такого правила нет.
- `AGENTS.md` (открытый формат для разных агентов) и `CLAUDE.md` с импортом, а не правила `.claude/rules`; скиллы зависимостей — и в `.agents/skills`.
- `README.md` — разделы шаблона приложения («Быстрый старт», «Переменные окружения», «Тесты»), а не «Использование» библиотеки.
- `.nvmrc` (файл nvm), а не `.node-version`: в CI версию Node.js задают `devEngines.runtime` (её берёт `pnpm/setup`), а в `.gitlab-ci.yml` — `pnpm runtime set` и образы заданий, а файл нужен менеджеру версий на машине разработчика.
- GitLab CI вместе с GitHub Actions; задания CI параллельные, и новый запуск отменяет старый и в `main`: публикации из CI нет.
- В pre-commit — проверка типов, архитектуры и связанных тестов: unit- и browser-тесты шаблона быстрые.
- Названия тестов — по-английски, как в примерах Vitest.
- Тесты с DOM идут в настоящем Chromium (Browser Mode), unit-тесты — в Node.js без DOM, а не в jsdom с Testing Library: у приложения нет историй Storybook, которые проверяли бы компоненты в браузере, поэтому браузерные тесты пишутся сами. Скриншоты `page.screenshot()` сохраняются в `.vitest/screenshots` (`screenshotDirectory`), а не рядом с эталонами `toMatchScreenshot`.
- Между тестами сбрасывается больше, чем в ui-kit: ещё `mockReset` (реализации `vi.fn` в фабриках `vi.mock`), `unstubEnvs` (`vi.stubEnv` подменяет `import.meta.env`: `DEV` и переменные `VITE_*`) и таймеры (`vitest.setup.ts`). Ручной сброс запрещён, как в ui-kit (`no-restricted-properties`).
- Порога покрытия нет: 100% подходит библиотеке небольших компонентов, а экраны приложения проверяются по сценариям пользователя, а не по каждой строке; `pnpm run test:coverage` показывает непокрытое. GitHub Actions покрытие не собирает (причина — в `ci.yml`).
- Нет `import/no-cycle`, `import/no-unassigned-import` и `jsx-no-useless-fragment`: в ESLint для них нужны отдельные плагины. Циклы между слоями и слайсами запрещает Steiger (`fsd/forbidden-imports`); импорт без имени нужен не только стилям: `src/app/entrypoint/index.ts` импортирует `./main` ради порядка выполнения. Повторные импорты из одного модуля (`import/no-duplicates`) объединяет Prettier (`@ianvs/prettier-plugin-sort-imports`). Вместо категории `suspicious` Oxlint вероятные ошибки ищут пресеты SonarJS и `strictTypeChecked` typescript-eslint. Остальные правила стиля компонентов и JSX и импорт встроенных модулей с `node:` из ui-kit проверяются через `@stylistic` и правила ядра ESLint.
- `pnpm run check` включает установку браузера и тесты, а не только форматирование, линтинг и типы: одна команда перед завершением задачи (см. «Общее»).
- `engineStrict` в `pnpm-workspace.yaml`: установка прерывается, если зависимость не поддерживает текущую версию Node.js, а не только предупреждает.
- Порядок ключей `package.json`: верхний уровень — как в шаблоне Vite (`name`, `private`, `version`, …), вложенные — по алфавиту (`jsonc/sort-keys`, в том числе `devEngines.runtime`), а не порядок `sortPackageJson`; поля — как в шаблоне Vite, без `description`, плюс `devEngines` (см. «Общее»), `license` (лицензия MIT, файл `LICENSE`) и `packageManager` (точная версия pnpm: её ставит `pnpm/setup` в CI, см. `.github/workflows/ci.yml`).
- `.gitignore` — группы шаблона Vite с комментарием над группой, а не плоский список с комментарием у каждой строки; `*.tsbuildinfo` не нужен: `tsc -b` пишет их в `node_modules/.tmp` (`tsBuildInfoFile` в tsconfig).
- VS Code: автоисправление ESLint при явном сохранении (как `fixAll.oxc` в ui-kit) и `formatOnPaste`: Prettier форматирует вставленный фрагмент, поэтому `formatOnSaveMode` не нужен.
- `prettier.config.js` повторяет `printWidth` и настройку Markdown из `.editorconfig`: API Prettier (`resolveConfig`) читает `.editorconfig` только с опцией `editorconfig: true`, а Oxfmt в ui-kit читает его всегда.
