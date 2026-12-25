import { delay, http, HttpResponse } from 'msw'
import { beforeEach, expect, test, vi } from 'vitest'

import { server } from '~/mocks/node'

// Адрес API читается при загрузке модуля, поэтому каждый тест загружает его заново.
beforeEach(() => {
  vi.resetModules()
  vi.stubEnv('VITE_API_URL', 'https://api.example.com')
})

test('sends requests to the API address', async () => {
  server.use(http.get('https://api.example.com/profile', () => HttpResponse.json({ name: 'Ann' })))
  const { axiosInstance } = await import('./axiosInstance')

  const { data } = await axiosInstance.get<unknown>('/profile')

  expect(data).toStrictEqual({ name: 'Ann' })
})

test('gives up when the server does not answer in 30 seconds', async () => {
  const onRequest = vi.fn()
  server.use(
    http.get('https://api.example.com/profile', async () => {
      onRequest()
      await delay('infinite')
    }),
  )
  const { axiosInstance } = await import('./axiosInstance')
  vi.useFakeTimers({ toFake: ['clearTimeout', 'setTimeout'] })

  const failure = axiosInstance.get('/profile').catch((error: unknown) => error)
  await vi.waitUntil(() => onRequest.mock.calls.length > 0)
  await vi.advanceTimersByTimeAsync(30_000)

  await expect(failure).resolves.toMatchObject({ code: 'ECONNABORTED' })
})
