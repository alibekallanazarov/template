import { queryOptions } from '@tanstack/react-query'
import { createMemoryHistory, createRootRoute, createRoute, createRouter, RouterProvider } from '@tanstack/react-router'
import { expect, onTestFinished, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page } from 'vitest/browser'

import { Route as appRootRoute } from '~/app/routes/__root'

import { queryClient } from '~/shared/api'

import { test } from '~/mocks/test-extend'

import { router as appRouter } from './router'

function renderApp(path = '/') {
  const router = createRouter({ ...appRouter.options, history: createMemoryHistory({ initialEntries: [path] }) })

  return render(<RouterProvider router={router} />)
}

// Страницы 404 и ошибки проверяются рядом с ними; здесь — что приложение их подключает: настройки берутся из роутера
// и корневого маршрута приложения.
test.for(['/unknown', '/sign-in/unknown'])('shows only the not found page for %s', async (path) => {
  const screen = await renderApp(path)

  await expect.element(screen.getByRole('heading', { name: 'Not Found Page' })).toBeVisible()
  // Адрес внутри группы маршрутов показывает 404 в корне, без макета группы.
  await expect.element(screen.getByRole('banner')).not.toBeInTheDocument()
})

test.for([
  { heading: 'Home Page', path: '/' },
  { heading: 'Sign In Page', path: '/sign-in' },
])('shows $heading inside its layout for $path', async ({ heading, path }) => {
  const screen = await renderApp(path)

  await expect.element(screen.getByRole('main').getByRole('heading', { name: heading })).toBeVisible()
  await expect.element(screen.getByRole('banner')).toBeVisible()
})

test('leaves most of a narrow screen to the page, not to the sidebar', async () => {
  await page.viewport(320, 640)
  onTestFinished(async () => {
    await page.viewport(414, 896)
  })
  const screen = await renderApp()
  await expect.element(screen.getByRole('heading', { name: 'Home Page' })).toBeVisible()

  const widthOf = (role: 'complementary' | 'main') => screen.getByRole(role).element().getBoundingClientRect().width

  expect(widthOf('main')).toBeGreaterThan(widthOf('complementary'))
})

test('shows the error page when a route fails', async () => {
  const rootRoute = createRootRoute({ errorComponent: appRootRoute.options.errorComponent })
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    loader: () => {
      throw new Error('Failed to load')
    },
    path: '/',
  })
  const router = createRouter({
    history: createMemoryHistory(),
    routeTree: rootRoute.addChildren([indexRoute]),
  })
  const screen = await render(<RouterProvider router={router} />)

  await expect.element(screen.getByRole('heading', { name: 'Something went wrong' })).toBeVisible()
})

test('loads invalidated data when a preloaded route is opened', async () => {
  const load = vi.fn(() => 'old')
  const todos = queryOptions({ queryFn: load, queryKey: ['todos'] })
  const rootRoute = createRootRoute()
  const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/' })
  const todosRoute = createRoute({
    getParentRoute: () => rootRoute,
    loader: () => queryClient.query(todos),
    path: '/todos',
  })
  const router = createRouter({
    defaultPreloadStaleTime: appRouter.options.defaultPreloadStaleTime,
    history: createMemoryHistory(),
    routeTree: rootRoute.addChildren([indexRoute, todosRoute]),
  })
  await router.load()
  await router.preloadRoute({ to: '/todos' })

  load.mockReturnValue('new')
  await queryClient.invalidateQueries({ queryKey: todos.queryKey })
  router.history.push('/todos')
  await router.load()

  // Прежние данные видны сразу, а loader обновляет их в фоне.
  await expect.poll(() => router.state.matches.at(-1)?.loaderData).toBe('new')
})
