'use client'

import { useEffect, useState } from 'react'
import { Offcanvas, Spinner } from 'react-bootstrap'
import Link from 'next/link'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import { resolveEntityRoute } from './planningRoutes'

/**
 * EntityPeekDrawer — inspect a linked record without leaving the page (frontend doc `01 §5`).
 * A react-bootstrap Offcanvas that shows a record's summary. Supply either a pre-loaded `record`
 * or a `fetcher` (async () => record) that is called when the drawer opens. `fields` describes the
 * summary rows; an "Open full record" link routes via the EntityLink contract.
 *
 * @param {boolean} show
 * @param {function} onHide
 * @param {string} title
 * @param {string} [type]        - entity type for the "Open full record" deep-link
 * @param {string|number} [id]
 * @param {string} [projectCode]
 * @param {object} [record]      - pre-loaded record (skip fetch)
 * @param {function} [fetcher]   - async () => record, called on open if no record given
 * @param {Array}  [fields]      - [{ key, label, render? }] summary rows
 */
const EntityPeekDrawer = ({
  show,
  onHide,
  title = 'Details',
  type,
  id,
  projectCode,
  record: recordProp = null,
  fetcher = null,
  fields = [],
}) => {
  const [record, setRecord] = useState(recordProp)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!show) return
    if (recordProp) {
      setRecord(recordProp)
      return
    }
    if (typeof fetcher === 'function') {
      let active = true
      setLoading(true)
      setError('')
      Promise.resolve(fetcher())
        .then((data) => active && setRecord(data?.data ?? data))
        .catch((e) => active && setError(e.message || 'Failed to load record.'))
        .finally(() => active && setLoading(false))
      return () => {
        active = false
      }
    }
  }, [show, recordProp, fetcher])

  const href = resolveEntityRoute({
 type,
id,
projectCode 
})

  return (
    <Offcanvas show={show} onHide={onHide} placement="end" style={{ width: 420 }}>
      <Offcanvas.Header closeButton className="border-bottom">
        <Offcanvas.Title className="fs-16 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:eye-broken" />
          {title}
        </Offcanvas.Title>
      </Offcanvas.Header>
      <Offcanvas.Body>
        {loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" variant="primary" size="sm" className="me-2" />
            <span className="text-muted">Loading…</span>
          </div>
        ) : error ? (
          <div className="alert alert-danger">{error}</div>
        ) : !record ? (
          <div className="text-muted text-center py-5">No record to display.</div>
        ) : (
          <>
            <dl className="row mb-3">
              {fields.map((f) => (
                <div key={f.key} className="mb-2">
                  <dt className="text-muted small text-uppercase" style={{
 letterSpacing: '0.04em',
fontSize: '0.7rem' 
}}>
                    {f.label}
                  </dt>
                  <dd className="mb-0 text-dark">
                    {typeof f.render === 'function' ? f.render(record[f.key], record) : record[f.key] ?? '—'}
                  </dd>
                </div>
              ))}
            </dl>
            {href && (
              <Link href={href} onClick={onHide} className="text-decoration-none">
                <AppButton variant="soft-primary" size="sm" icon="solar:arrow-right-up-broken">
                  Open full record
                </AppButton>
              </Link>
            )}
          </>
        )}
      </Offcanvas.Body>
    </Offcanvas>
  )
}

export default EntityPeekDrawer
