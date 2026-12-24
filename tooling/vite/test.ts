import { playwright } from '@vitest/browser-playwright'
import { msw } from 'msw/vite'
import type { ViteUserConfig } from 'vitest/config'

// Дополнение: блок test — настройки Vitest. Тип — тип поля test конфигурации (vitest/config дописывает его в
// UserConfig Vite), а не TestUserConfig: тот шире, с опциями CLI (project, shard и т. п.), и пропустил бы их здесь.
export const test = {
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
  // Два набора тестов; оба наследуют плагины, алиасы и общие настройки test из vite.config.ts.
  projects: [
    {
      // Зависимости для браузера собираются заранее. Иначе, если кеш Vite уже есть, а новый тест импортирует
      // зависимость впервые, Vite пересобирает её и перезагружает страницу: первый запуск теста падает
      // с «Vite unexpectedly reloaded a test». Такие зависимости добавляются сюда.
      // vitest-browser-react указан явно: setup-файл импортирует только vitest-browser-react/pure,
      // а render из основного входа нужен почти каждому тесту.
      optimizeDeps: {
        include: [
          '@tanstack/react-query-devtools',
          '@tanstack/react-router',
          '@tanstack/react-router-devtools',
          'axios',
          'clsx',
          'tailwind-merge',
          'vitest-browser-react',
        ],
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
        // Запросы перехватывает MSW, но если в окружении задан прокси (HTTPS_PROXY), сначала открывалось бы соединение
        // с ним, и тесты падали бы, когда он недоступен или отвечает медленно. Значение * отключает прокси для всех
        // адресов; axios и Node.js сначала читают no_proxy, затем NO_PROXY, поэтому заданы обе переменные.
        env: { NO_PROXY: '*', no_proxy: '*' },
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
} satisfies NonNullable<ViteUserConfig['test']>
