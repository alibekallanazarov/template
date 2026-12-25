import { createFileRoute } from '@tanstack/react-router'

import { UnauthenticatedLayout } from '~/app/layouts/unauthenticated/UnauthenticatedLayout'

export const Route = createFileRoute('/_unauthenticated')({
  component: UnauthenticatedLayout,
})
