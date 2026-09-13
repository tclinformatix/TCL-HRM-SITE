'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { revalidateDashboard } from '@/hooks/useDashboardQuery'
import { showToast } from '@/utils/toast'
import { normaliseApprovalActions, runApprovalAction } from '@/utils/approvalActions'

/**
 * Approve or reject a row from wherever it is shown, without the page rebuilding
 * itself afterwards.
 *
 * Two panels now offer inline decisions -- the Approval Center and the "Not in
 * today" band, which lets HR clear a leave request from the list of people it
 * explains the absence of. Both need the same four things: a confirmation with a
 * comment box, a POST to the owning module's own endpoint, the row leaving the
 * list, and the counts around it correcting themselves. Written once, here.
 *
 * ## What this fixes, and it is the reason the hook exists
 *
 * The old flow ended with `invalidateDashboard('approvals')`, which DELETES every
 * matching cache entry. Every widget reading one of those keys lost its data in
 * the same tick, so `isLoading` went true across the panel, the group chips and
 * the queue -- the whole section collapsed to a spinner and rebuilt itself,
 * roughly two seconds, to remove one row. On the HR page, where the leave
 * summary feeds four other panels, the blast radius was most of the screen.
 *
 * Two changes together fix it:
 *
 *   * `revalidateDashboard` refetches in the BACKGROUND and keeps the current
 *     answer on screen, so nothing blanks and no chart re-animates; and
 *   * the decided row is remembered here and hidden immediately, so the list is
 *     correct in the same frame as the click rather than one round trip later.
 *
 * The optimistic hide is safe because it is not a claim about the server: it is
 * only applied AFTER the POST has returned `ok`. The refetch behind it is what
 * makes it true; this only removes the gap where a decided row sits there
 * looking undecided.
 *
 * ## What it deliberately does not do
 *
 * No approval logic. `runApprovalAction` posts to the endpoints the ROW carries,
 * which the backend fills from the owning module's own approval descriptor, so
 * the layer walk, the "is it your turn" check and the transaction all still
 * happen where the record lives.
 *
 * @param {object}   options
 * @param {function} options.keyOf       `(row) => string`, stable per decidable row
 * @param {string[]} [options.revalidate] cache prefixes to refresh after a decision
 * @param {function} [options.onDecided]  `(row, verb, result)` for extra local state
 */
export function useInlineApproval({ keyOf, revalidate = ['approvals'], onDecided } = {}) {
  // `{row, verb}` while the confirmation is open, then `submitting` while it posts.
  const [pending, setPending] = useState(null)
  const [comments, setComments] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  // Rows decided in this session, hidden from their list until the refetch
  // behind them agrees. A Set, so a list of any length costs one lookup a row.
  const [decided, setDecided] = useState(() => new Set())

  // Held in a ref rather than listed as a dependency. Callers pass an array
  // literal, so it is a new value every render, and spreading it into a
  // dependency list would additionally change that list's LENGTH between
  // renders -- which React rejects outright.
  const revalidateRef = useRef(revalidate)
  useEffect(() => { revalidateRef.current = revalidate })

  const open = useCallback((row, verb) => {
    setPending({ row, verb })
    setComments('')
    setError('')
  }, [])

  const close = useCallback(() => {
    if (submitting) return
    setPending(null)
    setComments('')
    setError('')
  }, [submitting])

  const confirm = useCallback(async () => {
    if (!pending) return
    const { row, verb } = pending
    const actions = normaliseApprovalActions(row)

    if (verb === 'reject' && actions?.commentRequiredOnReject && !comments.trim()) {
      setError('A reason is required to reject this.')
      return
    }

    setSubmitting(true)
    setError('')
    const result = await runApprovalAction(row, verb, comments.trim())
    setSubmitting(false)

    if (!result.ok) {
      // Kept in the dialog rather than toasted away: the commonest failure here
      // is "it is no longer your turn", and the reader needs it next to the row
      // it refers to, not floating over the page after the modal closed.
      setError(result.error)
      return
    }

    setPending(null)
    setComments('')
    if (keyOf) {
      const id = keyOf(row)
      if (id) setDecided((current) => new Set(current).add(id))
    }
    showToast(
      `${row.title || row.name || 'Item'} ${verb === 'approve' ? 'approved' : 'rejected'}.`,
      'success',
    )
    // Background refresh, not a cache purge: the panels stay on screen with
    // their current numbers and swap in the new ones when they land.
    revalidateRef.current.forEach((prefix) => revalidateDashboard(prefix))
    onDecided?.(row, verb, result)
  }, [pending, comments, keyOf, onDecided])

  /** True while THIS row's decision is in flight, for the button's spinner. */
  const busyVerb = useCallback(
    (row) => (
      submitting && keyOf && pending && keyOf(pending.row) === keyOf(row)
        ? pending.verb
        : null
    ),
    [submitting, pending, keyOf],
  )

  const isDecided = useCallback(
    (row) => Boolean(keyOf && decided.has(keyOf(row))),
    [decided, keyOf],
  )

  return useMemo(() => ({
    pending, comments, submitting, error, decided,
    setComments, open, close, confirm, busyVerb, isDecided,
  }), [pending, comments, submitting, error, decided, open, close, confirm, busyVerb, isDecided])
}

export default useInlineApproval
