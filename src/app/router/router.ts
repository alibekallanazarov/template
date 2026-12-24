import { createRouter } from '@tanstack/react-router'

import { NotFoundPage } from '~/pages/not-found'

import { queryClient } from '~/shared/api'

import { routeTree } from './generatedRouteTree'

export const router = createRouter({
  // Тот же клиент, что в QueryClientProvider: loader и компоненты работают с одним кешем.
  context: { queryClient },
  // Страница для адресов, которым не соответствует ни один маршрут.
  defaultNotFoundComponent: NotFoundPage,
  // Свежестью данных управляет TanStack Query: без нуля роутер 30 с не вызывал бы loader предзагруженного маршрута,
  // даже если запрос уже инвалидирован (https://tanstack.com/router/latest/docs/guide/preloading).
  defaultPreloadStaleTime: 0,
  // Селекторы (useLoaderData, useSearch и т. п.) возвращают прежние ссылки на неизменившиеся данные,
  // поэтому компонент не перерисовывается, если выбранные данные не изменились.
  defaultStructuralSharing: true,
  // Переходы между страницами выполняются через document.startViewTransition(); браузеры без поддержки
  // переходят без анимации.
  defaultViewTransition: true,
  // Неизвестный адрес показывает страницу 404 корневого маршрута, а не ближайшего совпавшего родителя
  // (по умолчанию 'fuzzy').
  notFoundMode: 'root',
  routeTree,
  // Позиция прокрутки восстанавливается при переходах назад и вперёд (по умолчанию выключено).
  scrollRestoration: true,
})
