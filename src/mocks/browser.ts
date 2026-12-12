import { setupWorker } from 'msw/browser'

import { handlers } from './handlers'

// Перехват запросов в browser-тестах через Service Worker; запуск и сброс — в test-extend.ts.
export const worker = setupWorker(...handlers)
