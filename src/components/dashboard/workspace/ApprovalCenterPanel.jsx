'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Badge, Card, CardBody, Form, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import IconActionButton from '@/components/ui/buttons/IconActionButton'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import useDashboardQuery, { invalidateDashboard } from '@/hooks/useDashboardQuery'
import { showToast } from '@/utils/toast'
import { canActInline, normaliseApprovalActions, runApprovalAction } from '@/utils/approvalActions'
import useErpScope from './useErpScope'
import WidgetBoundary from './WidgetBoundary'

/**
 * Everything waiting on this person, from both services, in one list.
 *
 * NEXORA approvals live in two engines that know nothing about each other:
 * ERP's generic `ERPSignatoryApproval` covers ~31 entities, and HRM keeps six
 * hand-rolled workflows of its own. Before this panel a user had to visit both
 * systems and several module pages to find out what was blocked on them.
 *
 * ## Deciding here
 *
 * Rows can be approved and rejected in place, and the panel still holds no
 * approval logic. Each row arrives carrying an `actions` block naming the
 * owning module's own endpoint; `runApprovalAction` posts to it, so the layer
 * walk, the "is it your turn" check and the transaction all still happen in the
 * module that owns the record. This is the difference between offering the
 * button and reimplementing the decision.
 *
 * A workflow whose approval genuinely needs more input than a comment — salary
 * increment takes a recommended structure, designation and location — says so
 * with `requires_form`, and those rows show a link instead of a button. An
 * approval posted with those fields blank would record a decision that quietly
 * discarded the approver's recommendation.
 *
 * It still **does not merge server-side**. The two summaries are fetched
 * independently and concatenated here, so ERP being down costs one line of this
 * panel rather than the whole page.
 *
 * @param {object}   approvals       the manifest's `approvals` block, or null
 * @param {object}   [filters]       company/location to scope by
 * @param {boolean}  [compact]       header-badge mode: counts only, no queue
 * @param {boolean}  [allowActions]  render Approve/Reject on rows that support it
 * @param {string[]} [services]      which halves to read; defaults to both.
 * @param {function} [groupFilter]   `(group) => boolean`, applied after both
 *        summaries arrive. Lets a page keep the workflows it is about and drop
 *        the rest.
 *
 *        The HR Analytics page uses it, and the reason is worth stating: a
 *        workforce dashboard showing purchase orders, journal entries and stock
 *        transfers buries the leave queue it exists to clear. But it cannot
 *        simply drop ERP either — **attendance regularization approvals live
 *        there**, in `ERPSignatoryApproval` against an `HRMTaskSnapshot` through
 *        the signatory bridge, and reach this panel only through ERP's half. So
 *        that page keeps both services and filters to ERP's `HR` module, which
 *        is exactly the bridge's own workflows: regularizations, payroll runs,
 *        loans and salary advances.
 *
 *        The count in the header is summed from the groups that survive this,
 *        not from the envelope totals, so a filtered panel never reports a
 *        number larger than the queues it is willing to show.
 * @param {string}   [title]
 */

/** Rows per page. Ten filled the screen; five leaves room for the page under it. */
const PAGE_SIZE = 5

const AGING_LABELS = {
  '0_3': '0-3 days',
  '4_7': '4-7 days',
  '8_14': '8-14 days',
  '15_plus': '15+ days',
}

const ageVariant = (days) => {
  if (days >= 15) return 'danger'
  if (days >= 8) return 'warning'
  if (days >= 4) return 'info'
  return 'secondary'
}

const agingTitle = (aging) =>
  Object.entries(aging || {})
    .filter(([, count]) => count > 0)
    .map(([bucket, count]) => `${AGING_LABELS[bucket] || bucket}: ${count}`)
    .join(' · ')

const GroupChip = ({ group, active, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    title={agingTitle(group.aging)}
    className={`btn btn-sm text-start d-flex align-items-center justify-content-between gap-3 flex-grow-1 flex-sm-grow-0 ${
      active ? 'btn-primary' : 'btn-outline-secondary'
    }`}
    style={{ borderRadius: 8, minWidth: 0, maxWidth: '100%' }}>
    <span className="d-flex flex-column align-items-start lh-sm min-w-0">
      <span className="fw-semibold text-truncate d-block" style={{ fontSize: '0.78rem', maxWidth: 150 }}>
        {group.label}
      </span>
      <span className={active ? 'opacity-75' : 'text-muted'} style={{ fontSize: '0.66rem' }}>
        {group.module}
      </span>
    </span>
    <span className="d-flex align-items-center gap-1">
      {group.oldest_days > 0 && (
        <Badge bg={active ? 'light' : `${ageVariant(group.oldest_days)}-subtle`}
               text={active ? 'dark' : `${ageVariant(group.oldest_days)}-emphasis`}
               style={{ fontSize: '0.6rem' }}>
          {group.oldest_days}d
        </Badge>
      )}
      <span className="fw-bold" style={{ fontSize: '0.95rem' }}>{group.count}</span>
    </span>
  </button>
)

const QueueRow = ({ row, allowActions, onAct, busy }) => {
  const actionable = allowActions && canActInline(row)
  const actions = normaliseApprovalActions(row)

  return (
    // Wraps below `sm` and nowhere else. On a phone an age badge, a two-line
    // title and three controls in one unbreakable row crush the title to
    // nothing -- and the title is the only part that says WHICH request you are
    // approving, so the actions drop to their own line instead. From `sm` up
    // there is room for all of it, and wrapping there would only add height.
    <div className="d-flex align-items-center gap-2 gap-sm-3 px-3 py-2 border-bottom flex-wrap flex-sm-nowrap">
      <Badge
        bg={`${ageVariant(row.age_days)}-subtle`}
        text={`${ageVariant(row.age_days)}-emphasis`}
        className="flex-shrink-0"
        style={{ minWidth: 46, fontSize: '0.68rem' }}
        title={row.requested_at ? `Requested ${new Date(row.requested_at).toLocaleString()}` : undefined}>
        {row.age_days}d
      </Badge>
      <div className="min-w-0 flex-grow-1">
        <div className="fw-semibold text-truncate" style={{ fontSize: '0.82rem' }}>
          {row.title}
        </div>
        <div className="text-muted text-truncate" style={{ fontSize: '0.72rem' }}>
          {[row.label, row.requested_by, row.subtitle].filter(Boolean).join(' · ')}
        </div>
      </div>

      {/* Neutral, destructive, then forward -- the house order. Open is the
          escape hatch and sits furthest from the thumb; Approve is the one you
          came here to press and sits nearest it. Icons rather than words
          because the same three labels repeat on every row and, spelled out,
          took more width than the request they act on. */}
      <div className="d-flex align-items-center gap-1 flex-shrink-0 ms-auto">
        {/* A row whose module has no deep-link template shows no button rather
            than a link that 404s. `links.deep_link` returns null in exactly
            that case. */}
        {row.deep_link ? (
          <IconActionButton
            as={Link}
            href={row.deep_link}
            icon="solar:arrow-right-up-broken"
            variant="soft-secondary"
            // When the decision needs a form, the link IS the action, so it
            // says so rather than sitting there as a neutral "Open" beside two
            // buttons that are missing for a reason the reader cannot see.
            label={allowActions && actions?.requiresForm ? 'Open to decide' : 'Open'}
            hint={actions?.requiresForm
              ? 'This approval needs details collected on its own page'
              : undefined}
          />
        ) : (
          <span className="text-muted" style={{ fontSize: '0.7rem' }}>
            No direct link
          </span>
        )}

        {actionable && (
          <>
            <IconActionButton
              variant="soft-danger"
              icon="solar:close-circle-broken"
              label="Reject"
              hint="Sends the request back to whoever raised it"
              loading={busy === 'reject'}
              disabled={Boolean(busy)}
              onClick={() => onAct(row, 'reject')}
            />
            <IconActionButton
              variant="soft-success"
              icon="solar:check-circle-broken"
              label="Approve"
              hint="Passes it to the next approver, or completes it"
              loading={busy === 'approve'}
              disabled={Boolean(busy)}
              onClick={() => onAct(row, 'approve')}
            />
          </>
        )}
      </div>
    </div>
  )
}

const ApprovalCenterPanel = ({
  approvals,
  filters = {},
  compact = false,
  allowActions = false,
  services = ['hrm', 'erp'],
  groupFilter = null,
  title = 'Awaiting your approval',
}) => {
  const [selected, setSelected] = useState(null)
  const [offset, setOffset] = useState(0)
  // `{row, verb}` while the confirmation is open, then `busy` while it posts.
  const [pending, setPending] = useState(null)
  const [comments, setComments] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [actionError, setActionError] = useState('')

  const sources = approvals?.sources || []
  // Two services is the architecture, not a list length that varies at runtime,
  // so the two hooks below are unconditional and simply park themselves when a
  // source is absent. A `sources.map(useDashboardQuery)` would break the rules
  // of hooks the first time ERP's origin was unset.
  // A source the caller did not ask for is dropped here, before any hook reads
  // it, so an unwanted half costs no request rather than being fetched and then
  // filtered out of the display.
  const wanted = (service) => services.includes(service)
  const hrmSource = wanted('hrm') ? sources.find((source) => source.service === 'hrm') : null
  const erpSource = wanted('erp') ? sources.find((source) => source.service === 'erp') : null
  const refreshSeconds = approvals?.refresh_seconds || 60
  const params = { company: filters.company, location: filters.location }

  // ERP names the same company by a UUID, not by HRM's integer primary key.
  // Sending `company=1` there returns `400 You do not have access to this
  // company` -- which reads as a permission fault and is really a vocabulary
  // mismatch -- and that is what happened here on every page with a company
  // selected, which is every page with one company in scope. It took ERP's whole
  // half of the queue down: payroll runs, loans, salary advances and
  // **attendance regularizations**, all of which live in `ERPSignatoryApproval`
  // behind the signatory bridge and reach this panel only through that source.
  //
  // The translator already existed for exactly this and every ERP tab uses it;
  // this panel was the one caller that did not.
  const erpScope = useErpScope({ enabled: Boolean(erpSource) })
  const erpParams = useMemo(() => erpScope.translate(params).filters,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [erpScope.translate, params.company, params.location])

  const hrm = useDashboardQuery({
    endpoint: hrmSource?.summary,
    service: 'hrm',
    baseUrl: hrmSource?.base_url,
    params,
    enabled: Boolean(hrmSource),
    refreshSeconds,
    refreshOnFocus: true,
  })

  const erp = useDashboardQuery({
    endpoint: erpSource?.summary,
    service: 'erp',
    baseUrl: erpSource?.base_url,
    params: erpParams,
    // Waiting for the mapping rather than firing with the untranslated id: the
    // request would 400, be cached as an error, and leave the panel reporting a
    // degraded ERP for as long as the page stays open.
    enabled: Boolean(erpSource) && erpScope.isReady,
    refreshSeconds,
    refreshOnFocus: true,
  })

  const groups = useMemo(() => {
    const merged = []
    if (hrm.data?.groups) {
      hrm.data.groups.forEach((group) =>
        merged.push({ ...group, service: 'hrm', base_url: hrmSource?.base_url }))
    }
    if (erp.data?.groups) {
      erp.data.groups.forEach((group) =>
        merged.push({ ...group, service: 'erp', base_url: erpSource?.base_url }))
    }
    merged.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    return groupFilter ? merged.filter(groupFilter) : merged
  }, [hrm.data, erp.data, hrmSource?.base_url, erpSource?.base_url, groupFilter])

  // Summed from the groups actually shown, not from the two envelopes. With a
  // `groupFilter` in play those disagree, and the badge must not advertise work
  // this panel has decided not to list.
  const total = groups.reduce((sum, group) => sum + (group.count || 0), 0)

  // Which service failed matters to the message: "some approvals could not be
  // loaded" is honest; silently showing HRM's four and calling it the total is
  // not, because the user would reasonably conclude nothing else is waiting.
  const degraded = [
    hrmSource && hrm.status === 'error' ? 'HR' : null,
    // The scope call failing is an ERP outage too, and without this line it was
    // the silent kind: the queue simply never enabled, and the panel reported a
    // complete count that was missing everything ERP owns.
    erpSource && (erp.status === 'error' || erpScope.status === 'error') ? 'ERP' : null,
  ].filter(Boolean)

  const bothDenied =
    (!hrmSource || hrm.status === 'forbidden') && (!erpSource || erp.status === 'forbidden')

  // Loading only while there is genuinely nothing to show. The two halves are
  // independent and ERP's is the slower by construction -- its summary cannot
  // start until `/api/analytics/scope/` has returned the company-id mapping, so
  // it is always a second request deep. Gating on `hrm.isLoading ||
  // erp.isLoading` held HRM's groups off screen for the whole of that chain,
  // which on this deployment was several seconds of an empty panel with the
  // leave queue already in hand.
  const anyLoading = (hrm.isLoading || erp.isLoading) && groups.length === 0

  const activeGroup = useMemo(
    () => groups.find((group) => `${group.service}:${group.key}` === selected) || null,
    [groups, selected],
  )

  // The first group is opened for you: a panel that makes you click before it
  // shows anything is a list of numbers, not a work queue.
  useEffect(() => {
    if (!compact && !activeGroup && groups.length) {
      setSelected(`${groups[0].service}:${groups[0].key}`)
    }
  }, [compact, activeGroup, groups])

  // Switching group starts at its first page; without this you land on page 3
  // of a queue that has one.
  useEffect(() => setOffset(0), [selected])

  const queue = useDashboardQuery({
    endpoint: activeGroup?.queue_url,
    service: activeGroup?.service || 'hrm',
    baseUrl: activeGroup?.base_url,
    // `recent`, not `age`: the newest request belongs at the top. Oldest-first
    // is the right order for chasing a backlog, but this panel is read many
    // times a day by somebody checking what has just landed, and burying that
    // under a fortnight-old item is how it stops being read.
    // The group's own service decides the vocabulary. An ERP group's queue takes
    // ERP's ids exactly as its summary does, and mixing the two here would have
    // reproduced the summary bug one level down.
    params: {
      ...(activeGroup?.service === 'erp' ? erpParams : params),
      limit: PAGE_SIZE,
      offset,
      sort: 'recent',
    },
    enabled: Boolean(activeGroup) && !compact,
  })

  // `queueTotal`, not `total`: `total` is already the count across BOTH
  // services in the header badge, and this is the size of the one group being
  // paged through.
  const queueTotal = queue.data?.total || 0
  const pageStart = queueTotal ? offset + 1 : 0
  const pageEnd = Math.min(offset + PAGE_SIZE, queueTotal)

  const openConfirm = useCallback((row, verb) => {
    setPending({ row, verb })
    setComments('')
    setActionError('')
  }, [])

  const closeConfirm = useCallback(() => {
    if (submitting) return
    setPending(null)
    setComments('')
    setActionError('')
  }, [submitting])

  const confirmAction = useCallback(async () => {
    if (!pending) return
    const { row, verb } = pending
    const actions = normaliseApprovalActions(row)

    if (verb === 'reject' && actions?.commentRequiredOnReject && !comments.trim()) {
      setActionError('A reason is required to reject this.')
      return
    }

    setSubmitting(true)
    setActionError('')
    const result = await runApprovalAction(row, verb, comments.trim())
    setSubmitting(false)

    if (!result.ok) {
      // Kept in the dialog rather than toasted away: the commonest failure here
      // is "it is no longer your turn", and the reader needs it next to the row
      // it refers to, not floating over the page after the modal closed.
      setActionError(result.error)
      return
    }

    setPending(null)
    setComments('')
    showToast(`${row.title || 'Item'} ${verb === 'approve' ? 'approved' : 'rejected'}.`, 'success')
    // Drops every cached approval read, so the badge, the group chips and the
    // queue all recount themselves. The row leaves the list on its own; nothing
    // reloads the page.
    invalidateDashboard('approvals')
  }, [pending, comments])

  if (!approvals) return null

  if (compact) {
    return (
      <span className="d-inline-flex align-items-center gap-1">
        <IconifyIcon icon="solar:clipboard-check-bold-duotone" />
        <span className="fw-semibold">{anyLoading ? '—' : total}</span>
      </span>
    )
  }

  const refreshAll = () => {
    hrm.refetch()
    erp.refetch()
  }

  return (
    <Card className="mb-3">
      <CardBody className="p-0">
        <div className="d-flex align-items-center justify-content-between gap-2 px-3 py-2 border-bottom">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <IconifyIcon icon="solar:clipboard-check-bold-duotone" className="text-primary fs-20" />
            <span className="fw-semibold" style={{ fontSize: '0.9rem' }}>
              {title}
            </span>
            {!anyLoading && (
              <Badge bg={total ? 'primary' : 'secondary-subtle'} text={total ? undefined : 'secondary-emphasis'}>
                {total}
              </Badge>
            )}
          </div>
          <div className="d-flex align-items-center gap-2">
            {(hrm.isRefreshing || erp.isRefreshing) && <Spinner animation="border" size="sm" className="text-muted" />}
            <button type="button" className="btn btn-sm btn-link text-muted p-0" onClick={refreshAll} title="Refresh">
              <IconifyIcon icon="solar:refresh-bold" className="fs-16" />
            </button>
          </div>
        </div>

        {degraded.length > 0 && (
          <div className="px-3 py-2 small text-warning-emphasis bg-warning-subtle border-bottom">
            <IconifyIcon icon="solar:danger-triangle-bold" className="me-1" />
            {degraded.join(' and ')} approvals could not be loaded, so this count is incomplete.
          </div>
        )}

        <WidgetBoundary
          bare
          minHeight={120}
          status={anyLoading ? 'loading' : bothDenied ? 'forbidden' : 'ready'}
          isEmpty={groups.length === 0 && degraded.length === 0}
          emptyMessage="Nothing is waiting on you"
          emptyHint="Approvals appear here as soon as it is your turn to act on them."
          onRetry={refreshAll}>
          <>
            <div className="d-flex flex-wrap gap-2 p-3">
              {groups.map((group) => (
                <GroupChip
                  key={`${group.service}:${group.key}`}
                  group={group}
                  active={`${group.service}:${group.key}` === selected}
                  onClick={() => setSelected(`${group.service}:${group.key}`)}
                />
              ))}
            </div>

            {activeGroup && (
              <div className="border-top">
                <WidgetBoundary
                  bare
                  minHeight={100}
                  status={queue.status}
                  error={queue.error}
                  isEmpty={queue.status === 'ready' && !(queue.data?.rows || []).length}
                  emptyMessage="No items in this queue"
                  onRetry={queue.refetch}>
                  <>
                    {(queue.data?.rows || []).map((row) => (
                      <QueueRow
                        key={`${row.source}-${row.approval_id}`}
                        row={row}
                        allowActions={allowActions}
                        onAct={openConfirm}
                        busy={
                          submitting
                          && pending?.row?.approval_id === row.approval_id
                          && pending?.row?.source === row.source
                            ? pending.verb
                            : null
                        }
                      />
                    ))}
                    {queueTotal > PAGE_SIZE && (
                      <div className="d-flex align-items-center justify-content-between gap-2 px-3 py-2">
                        <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                          {pageStart}–{pageEnd} of {queueTotal}
                        </span>
                        <div className="d-flex align-items-center gap-1">
                          <AppButton
                            variant="soft-secondary"
                            icon="solar:alt-arrow-left-linear"
                            disabled={offset === 0 || queue.isLoading}
                            onClick={() => setOffset((current) => Math.max(current - PAGE_SIZE, 0))}>
                            Newer
                          </AppButton>
                          <AppButton
                            variant="soft-secondary"
                            icon="solar:alt-arrow-right-linear"
                            disabled={pageEnd >= queueTotal || queue.isLoading}
                            onClick={() => setOffset((current) => current + PAGE_SIZE)}>
                            Older
                          </AppButton>
                        </div>
                      </div>
                    )}
                  </>
                </WidgetBoundary>
              </div>
            )}
          </>
        </WidgetBoundary>
      </CardBody>

      <ActionConfirmModal
        show={Boolean(pending)}
        onHide={closeConfirm}
        onConfirm={confirmAction}
        actionName={pending?.verb === 'reject' ? 'Reject' : 'Approve'}
        variant={pending?.verb === 'reject' ? 'danger' : 'success'}
        icon={pending?.verb === 'reject'
          ? 'solar:close-circle-broken'
          : 'solar:check-circle-broken'}
        itemName={pending?.row?.title || ''}
        message={
          pending?.verb === 'reject'
            ? 'This sends the request back to whoever raised it.'
            : 'This passes the request to the next approver, or completes it if you are the last.'
        }
        submitting={submitting}
        error={actionError}>
        <Form.Group className="mt-3 text-start">
          <Form.Label style={{ fontSize: '0.8rem' }}>
            Comment
            {pending?.verb === 'reject'
              && normaliseApprovalActions(pending?.row)?.commentRequiredOnReject && (
                <span className="text-danger"> *</span>
              )}
          </Form.Label>
          <Form.Control
            as="textarea"
            rows={2}
            value={comments}
            autoFocus
            placeholder={pending?.verb === 'reject'
              ? 'Why is this being sent back?'
              : 'Optional note for the record'}
            onChange={(event) => setComments(event.target.value)}
          />
        </Form.Group>
      </ActionConfirmModal>
    </Card>
  )
}

export default ApprovalCenterPanel
