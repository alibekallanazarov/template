# Правила для ИИ-агентов

## Общее

- Пакетный менеджер — pnpm, не npm и не yarn. Скрипты запускай через `pnpm run <скрипт>`, исполняемые файлы пакетов — через `pnpm exec <команда>`: сокращение `pnpm <скрипт>` запускает встроенную команду pnpm, если её имя совпадает с именем скрипта (https://pnpm.io/cli/run).
- Ориентир — официальная документация инструментов для установленных версий (`node_modules`, `pnpm-lock.yaml`), а не память или примеры для старых версий.
- При любом изменении кода или конфигурации документация (`AGENTS.md`, `README.md`, комментарии) обновляется в той же правке.
- `AGENTS.md`, `README.md`, комментарии и собственные скиллы пишутся по-русски; скопированные скиллы зависимостей остаются как в источнике. Обращение в текстах: в `README.md` — к читателю на «вы», повелительно («запустите»); в `AGENTS.md` и собственных скиллах — к агенту на «ты»; комментарии и сообщения линтера — безлично (см. «Комментарии»).
- Код раскладывается по слоям Feature-Sliced Design (`app`, `pages`, `widgets`, `features`, `entities`, `shared`; `src/mocks` — моки для тестов, вне слоёв), импорты из других слоёв — через алиас `~/`. Архитектуру проверяет `pnpm run arch:check`.
- `src/app/router/generatedRouteTree.ts` не правь вручную: его генерирует `pnpm run routes:generate` (входит в `pnpm run types:check`). После изменения маршрутов добавляй его в коммит, иначе pre-commit заблокирует коммит. Коммит из одних удалений он не проверяет: удалив маршрут, запусти `pnpm run types:check` и добавь файл сам.
- `eslint.config.js` собирает группы правил из `tooling/eslint/` (код, тесты, JSON и YAML, совместимость с Prettier), `vite.config.ts` — крупные блоки `build` и `test` из `tooling/vite/`; небольшие настройки остаются в корневом файле. Новую группу правил или крупный блок выноси туда же отдельным модулем. `tooling/conventions.ts` (`pnpm run conventions:check`) проверяет соглашения, которых не видят ESLint, Prettier и tsc: размер инструкций агента, пути и скрипты в документации, закрепление действий GitHub, согласованные версии, копии скиллов, переменные окружения. Новое такое соглашение, если его можно проверить детерминированно, добавляй туда.
- Переменные окружения (`VITE_*`) объявляй в `src/app/declarations/vite/client.d.ts` и добавляй в `.env.example` и в таблицу переменных в `README.md`; наличие обязательных проверяй в `vite.config.ts` (через `loadEnv`), а не в коде приложения: там ошибка дала бы пустую страницу. `.env` не хранится в репозитории: на свежем клоне скопируй `.env.example` в `.env`.
- Версию Node.js проверяет `devEngines.runtime` в `package.json`: с `onFail: error` pnpm прерывает установку на версии вне `^26.0.0` (поле для среды разработки; `engines` описывает требования к потребителям пакета). `engineStrict` в `pnpm-workspace.yaml` делает то же для `engines.node` зависимостей. Обновляя Node.js, меняй вместе `.nvmrc`, мажорную версию `@types/node`, `devEngines.runtime.version`, версию в `README.md` («Требования»), образ `node:26-alpine` и `pnpm runtime set node 26` в `.gitlab-ci.yml` (расхождение находит `pnpm run conventions:check`).
- `@tanstack/router-core` стоит в `devDependencies` только ради скилла `router-core` (см. `pnpm-workspace.yaml`). Обновляя `@tanstack/react-router`, ставь `@tanstack/router-core` той версии, от которой он зависит: иначе скилл может описывать другую версию, а в `node_modules` окажутся две копии пакета.
- CI — GitHub Actions (`.github/workflows/ci.yml`) и GitLab (`.gitlab-ci.yml`) с одинаковыми проверками: меняя одну конфигурацию, меняй и другую. Обновляя `playwright`, меняй и тег образа `mcr.microsoft.com/playwright` в задании `test` GitLab на ту же версию: в образе только браузеры своей версии (в GitHub Actions браузер ставит `pnpm run browsers:install`). Действия GitHub закреплены в `.github/workflows/actions.lock`: он хранит SHA коммита и самого действия, и тех, которые оно вызывает, а в `ci.yml` стоит тег версии. Действие и его запись обновляет Dependabot (`.github/dependabot.yml`). Добавляя, удаляя или обновляя действие вручную, укажи в `ci.yml` полный тег и запусти в корне `gh actions-lock` (расширение GitHub CLI: `gh extension install github/gh-actions-lock`); сам lock-файл не правь.
- Исправляя ошибку, сначала добавь тест или правило линтера, которое без исправления падает: так она не вернётся.
- Сообщения коммитов — по Conventional Commits: `type(scope): subject`, строки до 100 символов (проверяет commitlint).
- Шаблон заранее настроен для того, что понадобится каждому проекту на его основе, даже если таких файлов пока нет: `.env` и XML в редакторе, JSON5 в ESLint, фикстуры Vitest, browser-тесты (`optimizeDeps.include`). Это не избыточность, не удаляй такие настройки. Исключения сортировки под это правило не подпадают (см. «Порядок»).
- В компонентах React ставь хук рядом с кодом, который его использует: хук вместе с его `useEffect` или обработчиком, следующий хук — ближе к месту использования, а не все хуки в начале компонента. Порядок вызова хуков при этом не должен зависеть от условий (правила хуков React).
- Пустая строка в теле функции отделяет логические шаги (подготовка, действие, проверка или очистка; в тестах — подготовка, действие, проверка), а не каждую инструкцию: инструкции одного шага идут подряд. Prettier сохраняет до одной пустой строки, но сам их не расставляет, а правила для этого в ESLint нет, поэтому соглашение проверяет чек-лист.
- Строку длиннее 120 символов (`@stylistic/max-len`) разбивай на части через `+`, длинный список классов Tailwind — через `classNames('…', '…')` из `~/shared/lib`.

## Готовность

Задача готова, когда выполнено по порядку, каждое — один раз:

1. Проходит `pnpm run check` (ESLint, Prettier, типы, архитектура, соглашения, тесты); автоисправление линта и форматирования — `pnpm run check:fix`. ESLint запускается с `--max-warnings 0`: предупреждение валит проверку так же, как ошибка. Если после `eslint --fix` остались ошибки, форматирование не запускается: исправь их и повтори `pnpm run check:fix`.
2. Пройден скилл `checklist` по итоговому diff.
3. Итоговый diff прошёл ревью кода (в Claude Code — `/code-review`), найденное исправлено, и `pnpm run check` снова проходит. Повторное ревью не нужно.

## Комментарии

- Комментарии пиши по-русски, строчными комментариями `//` (в CSS — `/* */`), а не блоками JSDoc. Аннотации типов `/** @type … */` в JS-конфигах — не комментарии, их не убирай.
- Комментарии и сообщения линтера пишутся безлично: «Ключи сортируются…», «Тест с DOM называется…», а не «сортируем» и не «называй».
- Каждая настройка в файле конфигурации снабжена комментарием: зачем она нужна или что делает; очевидную группу настроек можно пояснить одним комментарием над ней. Исключения — `.env.example`, переменные которого описывает таблица в `README.md`, и файлы, формат которых не допускает комментариев (`.nvmrc`, `package.json`, `tsr.config.json`): поля `package.json` поясняет этот файл (`devEngines` — в «Общем»), остальные — `README.md` и `vite.config.ts`.
- В `eslint.config.js`, модулях `tooling/`, `tsconfig*.json` и `vite.config.ts` помечай «Дополнение:» всё, чего нет в шаблоне Vite React + TypeScript. Если добавлен целый блок, пометка над ним относится и к вложенным настройкам.

## Тесты (Vitest)

- Запускай тесты командой `pnpm run test` (или `pnpm exec vitest run <путь>`): она выполняет их один раз. `pnpm run test:watch` оставляет Vitest в режиме наблюдения — для работы человека, не агента.
- `pnpm run test` не устанавливает браузер: если browser-тесты падают из-за отсутствующего Chromium, выполни `pnpm run browsers:install` (`pnpm run check` делает это сам).
- Тест лежит рядом с тестируемым файлом. Образец стиля — `src/shared/lib/classNames.test.ts`.
- `*.test.{ts,tsx}` выполняется в Node.js без DOM. Тест, которому нужен DOM (в том числе `localStorage`), называй `*.browser.test.{ts,tsx}`: он выполняется в настоящем Chromium (Browser Mode), jsdom и Testing Library в проекте нет.
- Настройки одного проекта Vitest (`browser`, `unit`) задавай в нём, а не на верхнем уровне `test` в `tooling/vite/test.ts`: проекты наследуют верхний уровень (`extends` по умолчанию `true`).

### Как писать тесты

- Проверяй поведение, которое видит пользователь или вызывающий код, а не детали реализации (внутреннее состояние, приватные функции, CSS-классы). Название теста — коротко о поведении: `shows error when email is invalid`.
- Покрывай граничные случаи: пустые значения, `null`/`undefined`, границы диапазонов, пустые списки, ошибки и неуспешные запросы. Однотипные случаи с разными данными — через `test.for`.
- Не мокай лишнего: мокай только внешние границы (сеть — через MSW, время, браузерные API), а собственный код проекта — только когда без этого тест не написать. Роутер не мокай: рендери компонент внутри роутера с историей в памяти (пример — `src/pages/not-found/ui/NotFoundPage.browser.test.tsx`).

### Моки

- Перед каждым тестом моки сбрасываются (`mockReset`), поэтому в фабрике `vi.mock` задавай реализацию через `vi.fn(() => value)`, а не `.mockReturnValue(value)`: иначе тест получит `undefined`.
- Подмены Vitest восстанавливать вручную не нужно: перед каждым тестом сбрасываются шпионы `vi.spyOn` и подмены `vi.stubEnv` и `vi.stubGlobal`, после каждого — `vi.setSystemTime` и `vi.useFakeTimers`. В `afterEach` подмены последнего теста ещё действуют, в `afterAll` — все, кроме таймеров. Ручной сброс (`vi.clearAllMocks`, `vi.restoreAllMocks`, `vi.unstubAllGlobals` и т. п., а также `mockClear`, `mockReset` и `mockRestore` отдельного мока) запрещает `no-restricted-properties`; чтобы считать только вызовы после действия, запомни `mock.calls.length` перед ним. Остальные подмены (атрибуты `document`, свойства прототипов) снимай в `afterEach`, а не в конце теста: упавшая проверка не должна оставлять их следующим тестам.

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

## Порядок

- Порядок задают только инструменты: ключи объектов, union-типы и массивы литералов в `*.config.{js,ts}` и `tooling/` сортирует Perfectionist, ключи и массивы JSON и YAML — `jsonc/sort-*` и `yml/sort-*`, импорты — `@ianvs/prettier-plugin-sort-imports`, классы Tailwind — `prettier-plugin-tailwindcss`. Вручную их не переставляй (исправление — `pnpm run lint:fix` и `pnpm run format`).
- Остальное — перечисления в тексте, комментариях и строках, массивы, которые инструменты не сортируют, ключи `.editorconfig`, строки `.gitignore` и `.prettierignore` — по алфавиту, если порядок не несёт смысла: без учёта регистра и обратных кавычек Markdown, латиница перед кириллицей, числа в естественном порядке (a2 раньше a10); новый элемент ставь на его место, а не в конец. Смысловой порядок (иерархия, последовательность действий или выполнения, порядок макета или описываемого файла) сохраняется. Перечисления описаний, а не имён, и пункты-предложения идут по смыслу.
- Места, где порядок задан не алфавитом, перечислены с причинами в `tooling/eslint/code.js` и `tooling/eslint/json-yaml.js`. Исключение есть только для того, что уже есть в проекте (даже если в массиве пока один элемент): новое место добавляй в исключения вместе с ним (не заранее и не отключением правила, иначе `pnpm run lint:fix` молча переставит элементы), а исключение для удалённого места убирай.
- Если порядок важен, но это не очевидно, поясни это комментарием рядом.

## Различия с ui-kit

Структура и стиль согласованы с ui-kit — библиотекой компонентов того же автора. Различия, которые задаёт назначение или стек, остаются, не переноси их:

- ESLint, husky, lint-staged, Prettier и Steiger вместо Vite+ (Oxfmt, Oxlint); имена скриптов — по инструменту (`format`, а не `fmt`); ESLint сортирует и ключи JSON и YAML, а в ui-kit их держат по алфавиту вручную: Oxlint их не проверяет. Комментарии переносятся в пределах 120 символов (`@stylistic/max-len`), без жадного переноса: в ui-kit его выполняет `conventions:check`, потому что у Oxlint нет правила длины строки.
- Блоки конфигурации — в `tooling/eslint/` и `tooling/vite/` по инструменту, а не плоским `tooling/`: корневых конфигов два, а не единый `vite.config.ts` Vite+. Модули ESLint — на JS, как `eslint.config.js`: TS-конфиг ESLint 10 загружает только через `jiti` или нестабильный флаг `unstable_native_nodejs_ts_config`. Вместо `satisfies` типы модулям ESLint даёт `defineConfig`, только в редакторе: JS-модули, как и `eslint.config.js`, tsc не проверяет.
- Feature-Sliced Design вместо atomic design; комментарии `//` без JSDoc и без обязательного типа результата функций: у приложения нет публичного API, документацию из JSDoc ничто не строит.
- tsconfig из шаблона Vite: `moduleResolution: bundler` и импорты без расширений, `strict` по умолчанию TypeScript 6, `noUnusedLocals` и `noUnusedParameters`. Неиспользуемый параметр удаляется, а не переименовывается в `_…`: `@typescript-eslint/no-unused-vars` исключения для `_` не делает, в отличие от `no-unused-vars` Oxlint. Только параметр перед используемым получает `_`: этого требует `noUnusedParameters`, а правило ESLint такие параметры не проверяет (`args: 'after-used'`).
- `Readonly<Props>` (проверяет SonarJS, `prefer-read-only-props`) и хуки рядом с местом использования: в ui-kit их нет, в Oxlint такого правила нет.
- `AGENTS.md` (открытый формат для разных агентов) и `CLAUDE.md` с импортом, а не правила Claude Code с `paths`, как в ui-kit; скиллы зависимостей — и в `.agents/skills`.
- `README.md` — разделы шаблона приложения («Быстрый старт», «Переменные окружения», «Тесты»), а не «Использование» библиотеки.
- `.nvmrc` (файл nvm), а не `.node-version`: в CI версию Node.js задают `devEngines.runtime` (её берёт `pnpm/setup`), а в `.gitlab-ci.yml` — `pnpm runtime set` и образы заданий, а файл нужен менеджеру версий на машине разработчика.
- GitLab CI вместе с GitHub Actions; задания CI параллельные, и новый запуск отменяет старый и в `main`: публикации из CI нет.
- В pre-commit запускаются и связанные тесты (unit- и browser-тесты шаблона быстрые), а типы и архитектура проверяются во всём проекте, а не только в файлах коммита.
- Тесты объявляет `test` с названием по-английски, как в примерах Vitest, а не `it` с названием по-русски.
- Тесты с DOM идут в настоящем Chromium (Browser Mode), unit-тесты — в Node.js без DOM, а не в jsdom с Testing Library: у приложения нет историй Storybook, которые проверяли бы компоненты в браузере, поэтому браузерные тесты пишутся сами. Скриншоты `page.screenshot()` сохраняются в `.vitest/screenshots` (`screenshotDirectory`), а не рядом с эталонами `toMatchScreenshot`.
- Между тестами сбрасывается больше, чем в ui-kit: ещё `mockReset` (реализации `vi.fn` в фабриках `vi.mock`), `unstubEnvs` (`vi.stubEnv` подменяет `import.meta.env`: `DEV` и переменные `VITE_*`) и таймеры (`vitest.setup.ts`). Ручной сброс запрещён, как в ui-kit (`no-restricted-properties`).
- Порога покрытия нет: 100% подходит библиотеке небольших компонентов, а экраны приложения проверяются по сценариям пользователя, а не по каждой строке; `pnpm run test:coverage` показывает непокрытое. GitHub Actions покрытие не собирает (причина — в `ci.yml`).
- Нет `import/no-cycle`, `import/no-unassigned-import` и `jsx-no-useless-fragment`: в ESLint для них нужны отдельные плагины. Циклы между слоями и слайсами запрещает Steiger (`fsd/forbidden-imports`); импорт без имени нужен не только стилям: `src/app/entrypoint/index.ts` импортирует `./main`, чтобы выполнить его. Повторные импорты из одного модуля (`import/no-duplicates`) объединяет Prettier (`@ianvs/prettier-plugin-sort-imports`). Вместо категории `suspicious` Oxlint вероятные ошибки ищут пресеты SonarJS и `strictTypeChecked` typescript-eslint. Остальные правила стиля компонентов и JSX и импорт встроенных модулей с `node:` из ui-kit проверяются через `@stylistic` и правила ядра ESLint.
- `pnpm run check` включает установку браузера и тесты, а не только форматирование, линтинг и типы: одна команда перед завершением задачи (см. «Готовность»).
- `engineStrict` в `pnpm-workspace.yaml`: установка прерывается, если зависимость не поддерживает текущую версию Node.js, а не только предупреждает.
- Порядок ключей `package.json`: верхний уровень — как в шаблоне Vite (`name`, `private`, `version`, …), вложенные — по алфавиту (`jsonc/sort-keys`, в том числе `devEngines.runtime`), а не порядок `sortPackageJson`; поля — как в шаблоне Vite, без `description`, плюс `devEngines` (см. «Общее»), `license` (лицензия MIT, файл `LICENSE`) и `packageManager` (точная версия pnpm: её ставит `pnpm/setup` в CI, см. `.github/workflows/ci.yml`).
- `.gitignore` — группы шаблона Vite с комментарием над группой, а не плоский список с комментарием у каждой строки; `*.tsbuildinfo` не нужен: `tsc -b` пишет их в `node_modules/.tmp` (`tsBuildInfoFile` в tsconfig).
- VS Code: автоисправление ESLint при явном сохранении (как `fixAll.oxc` в ui-kit) и `formatOnPaste`: Prettier форматирует вставленный фрагмент, поэтому `formatOnSaveMode` не нужен.
- `prettier.config.js` повторяет `printWidth` и настройку Markdown из `.editorconfig`: API Prettier (`resolveConfig`) читает `.editorconfig` только с опцией `editorconfig: true`, а Oxfmt в ui-kit читает его всегда.
