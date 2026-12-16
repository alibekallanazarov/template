/// <reference types="vitest/config" />
// Дополнение: ссылка на типы Vitest добавляет в defineConfig из vite поле test: Vitest читает настройки тестов
// из этого же файла, поэтому тесты используют те же плагины и алиасы, что и приложение.
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

import { build } from './tooling/vite/build.ts'
import { test } from './tooling/vite/test.ts'

// https://vite.dev/config/
// Основа — конфигурация шаблона Vite React + TypeScript (plugins: [react()]).
// Пометка «Дополнение:» означает, что этого нет в шаблоне (если добавлен целый блок, пометка над ним относится
// и к вложенным настройкам); остальные комментарии описывают настройки из шаблона.
// Дополнение: крупные блоки (build, test) вынесены в tooling/vite/ и подключаются импортами; Vite собирает
// конфигурацию вместе с её локальными импортами, поэтому настройки по-прежнему действуют из этого файла.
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
    // Дополнение: как Rolldown делит сборку на чанки (tooling/vite/build.ts).
    build,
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
    // Дополнение: настройки Vitest (tooling/vite/test.ts).
    test,
  }
})
