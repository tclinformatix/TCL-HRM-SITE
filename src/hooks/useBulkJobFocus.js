'use client'

/**
 * `?bulk_job=<id>` in the URL — the assistant's way of saying "it's this one".
 *
 * When Nexora AI starts an import it does not write anything: it hands ERP the
 * rows, ERP checks them, and the job stops at VALIDATED waiting for a person to
 * confirm. Saying so in the reply was not enough. The user was told their rows
 * "are being checked in ERP" and then left on whatever page they were on, with
 * no way to find the thing that was checked.
 *
 * So the redirect carries the job id, and the page it lands on opens its bulk
 * history modal on that job. The id is a query parameter rather than component
 * state because the redirect crosses a page boundary — there is no shared
 * state to put it in — and because a reload before the user has decided must
 * still show them the decision.
 *
 * `clear()` strips the parameter with `router.replace`, so closing the modal
 * leaves a clean URL and the back button does not walk into a modal that pops
 * open again.
 */
import { useCallback } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

export const BULK_JOB_PARAM = 'bulk_job'

export const useBulkJobFocus = () => {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()

  const jobId = searchParams.get(BULK_JOB_PARAM) || null

  const clear = useCallback(() => {
    if (!searchParams.get(BULK_JOB_PARAM)) return
    const next = new URLSearchParams(searchParams.toString())
    next.delete(BULK_JOB_PARAM)
    const query = next.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }, [pathname, router, searchParams])

  return { jobId, clear }
}

export default useBulkJobFocus
