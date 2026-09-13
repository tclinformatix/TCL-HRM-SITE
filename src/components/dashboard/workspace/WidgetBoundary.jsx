'use client'

import { Card, CardBody, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * The four states every widget can be in, rendered once.
 *
 * Loading, empty, denied and failed are not widget-specific, and writing them
 * per widget is how the old dashboards ended up with a spinner in one card, a
 * blank card next to it and a raw stack trace in a third. A widget passes its
 * query result in and renders only its success case.
 *
 * `forbidden` is a first-class state, not an error. A user without payroll
 * permission has not hit a fault; they are simply not the audience for that
 * tile, and it says so in one calm line without naming the permission -- naming
 * it would tell them exactly what to go and ask for, which is the inference the
 * scope rules exist to prevent.
 *
 * @param {string}   status     'idle'|'loading'|'ready'|'forbidden'|'missing'|'error'
 * @param {object}   [error]    {message, code, status}
 * @param {boolean}  [isEmpty]  the request succeeded and there is nothing to show
 * @param {string}   [emptyMessage]
 * @param {string}   [emptyHint]  what the user could do about it
 * @param {function} [onRetry]
 * @param {number}   [minHeight]
 * @param {boolean}  [bare]     skip the card wrapper (the parent already has one)
 */
const WidgetBoundary = ({
  status,
  error,
  isEmpty = false,
  emptyMessage = 'Nothing to show',
  emptyHint = '',
  onRetry,
  minHeight = 160,
  bare = false,
  children,
}) => {
  const shell = (content) => {
    const inner = (
      <div
        className="d-flex flex-column align-items-center justify-content-center text-center px-3 py-4 h-100"
        style={{ minHeight }}>
        {content}
      </div>
    )
    if (bare) return inner
    return (
      <Card className="h-100 mb-0">
        <CardBody className="p-0 d-flex">{inner}</CardBody>
      </Card>
    )
  }

  if (status === 'loading') {
    return shell(
      <>
        <Spinner animation="border" size="sm" className="text-primary mb-2" />
        <span className="text-muted" style={{ fontSize: '0.8rem' }}>
          Loading…
        </span>
      </>,
    )
  }

  if (status === 'forbidden') {
    return shell(
      <>
        <IconifyIcon icon="solar:lock-keyhole-minimalistic-bold-duotone" className="text-secondary fs-32 mb-2" />
        <span className="fw-semibold text-body-secondary" style={{ fontSize: '0.85rem' }}>
          Not available to you
        </span>
        <span className="text-muted mt-1" style={{ fontSize: '0.76rem', maxWidth: 280 }}>
          Your access does not include this information.
        </span>
      </>,
    )
  }

  if (status === 'missing') {
    return shell(
      <>
        <IconifyIcon icon="solar:danger-circle-bold-duotone" className="text-warning fs-32 mb-2" />
        <span className="fw-semibold text-body-secondary" style={{ fontSize: '0.85rem' }}>
          Not configured
        </span>
        <span className="text-muted mt-1" style={{ fontSize: '0.76rem', maxWidth: 280 }}>
          This view is not available on this deployment yet.
        </span>
      </>,
    )
  }

  if (status === 'error') {
    return shell(
      <>
        <IconifyIcon icon="solar:close-circle-bold-duotone" className="text-danger fs-32 mb-2" />
        <span className="fw-semibold text-body-secondary" style={{ fontSize: '0.85rem' }}>
          Could not load
        </span>
        {/* The backend sends a safe sentence; it never sends SQL or a model
            name, because `AnalyticsProvider.run` logs the real exception and
            replaces it. Showing this is therefore safe and far more useful
            than a generic apology. */}
        <span className="text-muted mt-1" style={{ fontSize: '0.76rem', maxWidth: 320 }}>
          {error?.message || 'Something went wrong.'}
        </span>
        {onRetry && (
          <button type="button" className="btn btn-sm btn-outline-secondary mt-3" onClick={onRetry}>
            <IconifyIcon icon="solar:refresh-bold" className="me-1" />
            Try again
          </button>
        )}
      </>,
    )
  }

  if (isEmpty) {
    return shell(
      <>
        <IconifyIcon icon="solar:inbox-line-duotone" className="text-secondary fs-32 mb-2 opacity-75" />
        <span className="fw-semibold text-body-secondary" style={{ fontSize: '0.85rem' }}>
          {emptyMessage}
        </span>
        {emptyHint && (
          <span className="text-muted mt-1" style={{ fontSize: '0.76rem', maxWidth: 320 }}>
            {emptyHint}
          </span>
        )}
      </>,
    )
  }

  return children
}

export default WidgetBoundary
