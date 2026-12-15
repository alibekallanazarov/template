/// <reference types="vitest/config" />
// Дополнение: ссылка на типы Vitest добавляет в defineConfig из vite поле test: Vitest читает настройки тестов
// из этого же файла, поэтому тесты используют те же плагины и алиасы, что и приложение.
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { playwright } from '@vitest/browser-playwright'
import { msw } from 'msw/vite'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
// Основа — конфигурация шаблона Vite React + TypeScript (plugins: [react()]).
// Пометка «Дополнение:» означает, что этого нет в шаблоне (если добавлен целый блок, пометка над ним относится
// и к вложенным настройкам); остальные комментарии описывают настройки из шаблона.
// Дополнение: конфигурация задана функцией, чтобы получить mode и проверить переменные окружения.
export default defineConfig(({ mode }) => {
  // Дополнение: обязательные переменные окружения проверяются до запуска (pnpm run build, pnpm run dev, Vitest).
  // Vite подставляет import.meta.env.VITE_* в код при сборке, поэтому без переменной в коде было бы undefined
  // и ошибка проявилась бы только в браузере. loadEnv читает .env-файлы режима и переменные окружения
  // процесса (https://vite.dev/guide/api-javascript#loadenv). Пустая строка допустима: запросы идут
  // на тот же origin, например через proxy dev-сервера.
  const env = loadEnv(mode, process.cwd())

  if (!('VITE_API_URL' in env)) {
    throw new Error('VITE_API_URL is not set: copy .env.example to .env and fill in the values')
  }

  return {
    // Дополнение: как Rolldown делит сборку на чанки.
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              // React и React DOM отделены от остальных зависимостей, чтобы общий vendor не забирал эти модули.
              {
                name: 'react-vendor',
                // Более высокий приоритет назначает совпавшим модулям группу React раньше общей vendor-группы.
                priority: 20,
                // Совпадение ограничено пакетами react и react-dom, без пакетов с похожим префиксом. Их зависимости
                // (scheduler) попадают в группу вместе с ними: includeDependenciesRecursively по умолчанию true.
                test: /node_modules[\\/]react(?:-dom)?(?:[\\/]|$)/,
              },
              // Общий vendor-чанк — зависимости из node_modules, нужные при первой загрузке страницы.
              {
                name: 'vendor',
                // Приоритет ниже специализированных групп оставляет их совпадениям преимущество.
                priority: 10,
                // Только модули, которые статически импортирует точка входа приложения или её зависимости:
                // зависимости, нужные лишь ленивым маршрутам, остаются в их чанках и не грузятся на каждой странице.
                tags: ['$initial'],
                test: /node_modules/,
              },
              // Общий чанк — модули, которые используют несколько точек входа, включая чанки маршрутов.
              {
                // Модуль должны использовать как минимум две точки входа.
                minShareCount: 2,
                // Общий чанк не создаётся для модулей суммарным размером меньше 10 КБ.
                minSize: 10000,
                name: 'common',
                // Более низкий приоритет оставляет специализированные группы выше общей группы common.
                priority: 5,
              },
            ],
          },
        },
      },
    },
    plugins: [
      // Дополнение: дерево маршрутов генерируется, а маршруты делятся на чанки. Плагин должен стоять перед react(),
      // иначе разделение маршрутов на чанки не сработает.
      // Пути маршрутов плагин берёт из tsr.config.json, общего с CLI `tsr generate` (pnpm run routes:generate).
      // JSON не поддерживает комментарии, поэтому они пояснены здесь:
      // - generatedRouteTree: дерево маршрутов генерируется рядом с конфигурацией роутера в src/app/router;
      // - routesDirectory: файловые маршруты лежат в слое app (src/app/routes), а не в src/routes по умолчанию.
      tanstackRouter({
        // Компоненты маршрутов выносятся в отдельные чанки, которые загружаются при переходе.
        autoCodeSplitting: true,
      }),
      // Компиляция JSX и Fast Refresh для React.
      react(),
      // Дополнение: Tailwind CSS v4 через Vite-плагин.
      tailwindcss(),
    ],
    // Дополнение: порт pnpm run preview совпадает с dev-сервером.
    preview: {
      port: 3000,
    },
    resolve: {
      // Дополнение: алиасы берутся из paths в tsconfig, чтобы не дублировать их здесь.
      tsconfigPaths: true,
    },
    // Дополнение: dev-сервер на порту 3000. Доступен только с этой машины (localhost);
    // для доступа из сети — pnpm run dev --host.
    server: {
      port: 3000,
    },
    // Дополнение: настройки Vitest.
    test: {
      coverage: {
        // Объявления типов и сгенерированное дерево маршрутов в покрытии не учитываются;
        // файлы тестов Vitest исключает сам.
        exclude: [
          'src/**/*.d.ts',
          'src/app/router/generatedRouteTree.ts',
          // Плагин TanStack преобразует объявления файловых маршрутов;
          // ветки V8 в сгенерированной обёртке не сопоставлены с исходниками.
          'src/app/routes/**/*.tsx',
          // Моки API нужны только тестам.
          'src/mocks/**',
        ],
        // Покрытие считается по всем исходникам, а не только по импортированным в тестах, чтобы видеть непокрытые
        // файлы.
        include: ['src/**/*.{ts,tsx}'],
      },
      // Перед каждым тестом моки сбрасываются до реализации, переданной в vi.fn(impl), чтобы mockReturnValue
      // из одного теста не влиял на следующие: restoreMocks касается только vi.spyOn,
      // а clearMocks — только истории вызовов. Сбрасываются и mockImplementation/mockReturnValue,
      // заданные в фабрике vi.mock: там реализация передаётся в vi.fn(() => …).
      mockReset: true,
      // Два набора тестов; оба наследуют плагины, алиасы и общие настройки test из этого файла.
      projects: [
        {
          // Зависимости для браузера собираются заранее. Иначе, если кеш Vite уже есть, а новый тест импортирует
          // зависимость впервые, Vite пересобирает её и перезагружает страницу: первый запуск теста падает
          // с «Vite unexpectedly reloaded a test». Такие зависимости добавляются сюда.
          // vitest-browser-react указан явно: setup-файл импортирует только vitest-browser-react/pure,
          // а render из основного входа нужен почти каждому тесту.
          optimizeDeps: {
            include: ['@tanstack/react-router', 'clsx', 'tailwind-merge', 'vitest-browser-react'],
          },
          // Скрипт Service Worker для MSW отдаётся браузеру без копии в public,
          // поэтому в сборку приложения он не попадает.
          // worker-only: worker создаётся в проекте через setupWorker (src/mocks/browser.ts).
          plugins: [msw({ mode: 'worker-only' })],
          test: {
            // Компоненты рендерятся в настоящем Chromium через Playwright, а не в эмуляции DOM.
            browser: {
              enabled: true,
              // Без окна браузера: по умолчанию headless включён только в CI,
              // а локально, в pre-commit и у ИИ-агента окно мешает.
              headless: true,
              instances: [{ browser: 'chromium' }],
              provider: playwright(),
              // Скриншоты page.screenshot() сохраняются в игнорируемый git каталог,
              // а не в __screenshots__ рядом с тестом: там лежат эталоны toMatchScreenshot,
              // которые хранятся в репозитории. Скриншоты упавших тестов
              // Vitest сам кладёт в attachmentsDir (.vitest/attachments), эта опция на них не влияет.
              screenshotDirectory: '.vitest/screenshots',
            },
            // Сюда попадают только тесты с суффиксом .browser.test.
            include: ['src/**/*.browser.test.{ts,tsx}'],
            name: 'browser',
            // StrictMode для render из vitest-browser-react.
            setupFiles: ['./vitest.browser.setup.ts'],
          },
        },
        {
          test: {
            // Тесты браузерного набора сюда не попадают.
            exclude: ['src/**/*.browser.test.{ts,tsx}'],
            // Логика без DOM (функции, сторы, мапперы) быстро выполняется в Node.js.
            include: ['src/**/*.test.{ts,tsx}'],
            name: 'unit',
            // MSW для запросов из unit-тестов.
            setupFiles: ['./vitest.unit.setup.ts'],
          },
        },
      ],
      // Перед каждым тестом шпионы vi.spyOn снимаются, чтобы они не влияли на следующие тесты.
      restoreMocks: true,
      // Общий setup обоих наборов: setupFiles наборов выполняются после него. Сбрасывает фальшивые таймеры.
      setupFiles: ['./vitest.setup.ts'],
      // Перед каждым тестом сбрасываются подмены vi.stubEnv.
      unstubEnvs: true,
      // Перед каждым тестом сбрасываются подмены vi.stubGlobal.
      unstubGlobals: true,
    },
  }
})
