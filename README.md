# template

Шаблон фронтенд-приложения на React и TypeScript. Архитектура — [Feature-Sliced Design](https://feature-sliced.design/).

Шаблон собран 18 ноября 2026 года: зависимости, настройки и подходы соответствуют официальной документации и лучшим практикам на эту дату.

## Стек

- **Сборка:** TypeScript, Vite
- **UI:** React, Tailwind CSS
- **Маршрутизация:** TanStack Router (файловые маршруты)
- **Данные:** axios, TanStack Query
- **Тесты:** MSW, Vitest (unit в Node.js и browser-тесты в Chromium)
- **Качество кода:** commitlint, ESLint, husky, lint-staged, Prettier, Steiger (проверка FSD)
- **CI/CD:** GitHub Actions, GitLab CI

## Требования

- Node.js 26 (версия в `.nvmrc`)
- pnpm 12; точную версию pnpm берёт из поля `packageManager` в `package.json`

## Быстрый старт

```sh
pnpm install
cp .env.example .env   # затем заполните значения в .env
pnpm run dev           # http://localhost:3000
```

## Переменные окружения

`.env` не хранится в репозитории; список переменных — в `.env.example`. Без обязательных переменных `pnpm run build`, `pnpm run dev`, `pnpm run preview` и тесты не запускаются и сообщают, какой переменной не хватает.

| Переменная     | Назначение                                                                           |
| -------------- | ------------------------------------------------------------------------------------ |
| `VITE_API_URL` | Базовый адрес API. Пустая строка — запросы на тот же origin (например, через proxy). |

Переменные с префиксом `VITE_` попадают в код приложения и видны в браузере: не храните в них секреты.

## Скрипты

Скрипты запускаются через `pnpm run`: встроенная команда pnpm с тем же именем перекрыла бы сокращение `pnpm <скрипт>`.

| Команда                      | Что делает                                                                             |
| ---------------------------- | -------------------------------------------------------------------------------------- |
| `pnpm install`               | Установка зависимостей                                                                 |
| `pnpm run browsers:install`  | Установка Chromium для browser-тестов (`pnpm run check` выполняет её сам)              |
| `pnpm run arch:check`        | Проверка архитектуры FSD (Steiger)                                                     |
| `pnpm run build`             | Проверка типов и сборка в `dist`                                                       |
| `pnpm run check`             | Все проверки по очереди: ESLint, Prettier, типы, архитектура, соглашения, тесты        |
| `pnpm run check:fix`         | Автоисправление ESLint и форматирование Prettier                                       |
| `pnpm run conventions:check` | Проверка соглашений, которых не проверяют ESLint и Prettier (`tooling/conventions.ts`) |
| `pnpm run dev`               | Dev-сервер на порту 3000                                                               |
| `pnpm run format`            | Форматирование Prettier                                                                |
| `pnpm run format:check`      | Проверка форматирования Prettier                                                       |
| `pnpm run lint`              | Проверка ESLint                                                                        |
| `pnpm run lint:fix`          | Автоисправление ESLint                                                                 |
| `pnpm run preview`           | Просмотр собранного приложения на порту 3000                                           |
| `pnpm run routes:generate`   | Генерация дерева маршрутов (входит в `pnpm run types:check`)                           |
| `pnpm run test`              | Тесты однократно                                                                       |
| `pnpm run test:coverage`     | Тесты с отчётом покрытия в `coverage`                                                  |
| `pnpm run test:watch`        | Тесты в режиме наблюдения                                                              |
| `pnpm run types:check`       | Генерация дерева маршрутов и проверка типов                                            |

## Структура

```text
src/
  app/       инициализация приложения: точка входа, провайдеры, роутер, маршруты, макеты, стили
  pages/     страницы
  widgets/   крупные самостоятельные блоки страниц
  shared/    переиспользуемый код без бизнес-логики: API-клиент, конфигурация, утилиты
  mocks/     моки API для тестов (MSW)
```

Слои `features` и `entities` добавляются по мере необходимости. Импорты из других слоёв — через алиас `~/`.

`eslint.config.js` и `vite.config.ts` собираются из модулей в `tooling/eslint/` и `tooling/vite/`; `tooling/conventions.ts` проверяет соглашения, которых не проверяют ESLint и Prettier.

## Тесты

- `*.test.ts(x)` выполняются в Node.js без DOM.
- `*.browser.test.ts(x)` выполняются в настоящем Chromium (Vitest Browser Mode).
- Запросы к API в тестах перехватывает MSW.

## Коммиты

Сообщения коммитов — по [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): subject`. Перед коммитом husky и lint-staged проверяют изменения, commitlint проверяет сообщение.

## CI

Конвейер GitLab CI описан в `.gitlab-ci.yml`: сборка, проверка сообщений коммитов, линтинг и тесты с отчётами в merge request. Перед первым запуском задайте в проекте GitLab переменную `VITE_API_URL` (Settings → CI/CD → Variables, область окружения «All»): без неё задание сборки остановится.

Те же проверки для GitHub Actions — в `.github/workflows/ci.yml`; там сообщение последнего коммита проверяется и при push. Переменную `VITE_API_URL` задайте в репозитории GitHub (Settings → Secrets and variables → Actions → Variables): без неё сборка пройдёт с пустым адресом API (запросы на тот же origin). Версии GitHub Actions раз в неделю обновляет Dependabot (`.github/dependabot.yml`). Конфигурацию ненужной платформы удалите.

## Лицензия

[MIT](LICENSE)
