import { createFileRoute } from '@tanstack/react-router'

import { AuthenticatedLayout } from '~/app/layouts/authenticated/AuthenticatedLayout'

export const Route = createFileRoute('/_authenticated')({
  component: AuthenticatedLayout,
})
