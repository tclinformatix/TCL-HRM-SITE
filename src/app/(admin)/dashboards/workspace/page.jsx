'use client'

import { Suspense, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import LoadingComponent from '@/components/ui/LoadingComponent'

/**
 * Redirect to the workspace's permanent home.
 *
 * This route existed for one phase while the workspace was built beside the
 * dashboard it replaces. It now forwards, preserving the query string, so a link
 * made during that phase still lands on the same tab with the same filters.
 * Delete in Phase 12.
 */
const Redirector = () => {
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    const query = searchParams.toString()
    router.replace(`/dashboards/analytics${query ? `?${query}` : ''}`)
  }, [router, searchParams])

  return <LoadingComponent message="Opening your workspace…" />
}

const WorkspaceRedirect = () => (
  // `useSearchParams` needs a Suspense boundary to keep the route statically
  // routable; without it the build opts the whole page into dynamic rendering.
  <Suspense fallback={<LoadingComponent message="Opening your workspace…" />}>
    <Redirector />
  </Suspense>
)

export default WorkspaceRedirect
