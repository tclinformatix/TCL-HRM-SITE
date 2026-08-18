'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, CardHeader, Collapse, Form } from 'react-bootstrap'

import AppButton from '@/components/ui/AppButton'
import PaginationBar from '@/components/table/PaginationBar'
import ChangesTable from '@/components/modals/ChangesTable'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatDateText from '@/utils/formatDateText'
import formatTime from '@/utils/formatTime'
import { showToast } from '@/utils/toast'

import { accessAuditApi } from '../utils/permissionApi'

const ACTION_OPTIONS = [
  { value: '', label: 'All actions' },
  { value: 'GRANT', label: 'Granted' },
  { value: 'REVOKE', label: 'Revoked' },
  { value: 'DENY', label: 'Denied' },
  { value: 'ASSIGN', label: 'Role assigned' },
  { value: 'UNASSIGN', label: 'Role removed' },
  { value: 'SYNC', label: 'Registry sync' },
]

const ACTION_VARIANT = {
  GRANT: 'success',
  REVOKE: 'warning',
  DENY: 'danger',
  ASSIGN: 'primary',
  UNASSIGN: 'secondary',
  SYNC: 'info',
}

const PAGE_SIZE = 15

/**
 * Who changed access recently, across the whole module.
 *
 * There was no equivalent view before: permission changes were logged (when the
 * logging didn't silently fail) but never surfaced anywhere in the UI.
 */
const AccessAuditFeed = ({ defaultCollapsed = true }) => {
  const [collapsed, setCollapsed] = useState(defaultCollapsed)
  const [entries, setEntries] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [expandedId, setExpandedId] = useState(null)
  const [filters, setFilters] = useState({ action: '', actor: '', search: '' })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await accessAuditApi.getLog({
        page,
        page_size: PAGE_SIZE,
        action: filters.action || undefined,
        actor: filters.actor || undefined,
        search: filters.search || undefined,
      })
      setEntries(data?.results ?? [])
      setTotal(data?.count ?? 0)
      setLoaded(true)
    } catch (err) {
      showToast(err.message || 'Failed to load the access log.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [page, filters])

  // Deferred until opened — this is a secondary panel and shouldn't cost a
  // request on every page load.
  useEffect(() => {
    if (!collapsed) load()
  }, [collapsed, load])

  const pagination = useMemo(
    () => ({
      currentPage: page,
      totalPage: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      totalRecords: total,
      previousPage: page > 1 ? page - 1 : null,
      nextPage: page * PAGE_SIZE < total ? page + 1 : null,
    }),
    [page, total],
  )

  const setFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
    setPage(1)
  }

  return (
    <Card className="mb-3 border-0 shadow-sm">
      <CardHeader
        className={`py-2 bg-transparent ${collapsed ? '' : 'border-bottom'} cursor-pointer`}
        onClick={() => setCollapsed((prev) => !prev)}>
        <div className="d-flex align-items-center justify-content-between gap-2">
          <span className="fw-semibold text-dark fs-14 d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:clipboard-check-broken" className="fs-18 text-primary" />
            Access Change Log
            {loaded && (
              <Badge bg="secondary" className="bg-opacity-10 text-secondary fs-12 fw-normal">
                {total}
              </Badge>
            )}
          </span>
          <IconifyIcon
            icon={collapsed ? 'solar:alt-arrow-down-linear' : 'solar:alt-arrow-up-linear'}
            className="fs-16 text-muted"
          />
        </div>
      </CardHeader>

      <Collapse in={!collapsed}>
        <div>
          <CardBody className="p-3">
            <div className="d-flex gap-2 mb-3 flex-wrap">
              <Form.Select
                size="sm"
                style={{ width: 170 }}
                value={filters.action}
                onChange={(e) => setFilter('action', e.target.value)}>
                {ACTION_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Form.Select>
              <Form.Control
                size="sm"
                style={{ width: 200 }}
                placeholder="Filter by who changed it…"
                value={filters.actor}
                onChange={(e) => setFilter('actor', e.target.value)}
              />
              <Form.Control
                size="sm"
                style={{ width: 260 }}
                placeholder="Search role, feature or action…"
                value={filters.search}
                onChange={(e) => setFilter('search', e.target.value)}
              />
              <AppButton variant="soft-secondary" size="sm" icon="solar:refresh-broken" onClick={load}>
                Refresh
              </AppButton>
            </div>

            {loading ? (
              <div className="text-center py-4 text-muted fs-13">Loading…</div>
            ) : entries.length === 0 ? (
              <div className="text-muted text-center py-4 d-flex flex-column align-items-center">
                <IconifyIcon icon="solar:inbox-line-broken" className="fs-28 mb-2 text-muted-30" />
                <span className="fs-13">No access changes match these filters.</span>
              </div>
            ) : (
              <div>
                {entries.map((entry) => {
                  const variant = ACTION_VARIANT[entry.action] || 'secondary'
                  const isOpen = expandedId === entry.id
                  return (
                    <div key={entry.id} className="border rounded-3 p-2 mb-2">
                      <div
                        className="d-flex align-items-start justify-content-between gap-2 cursor-pointer"
                        onClick={() => setExpandedId(isOpen ? null : entry.id)}>
                        <div className="d-flex align-items-start gap-2 overflow-hidden">
                          <Badge
                            bg={variant}
                            className={`bg-opacity-10 text-${variant} fs-11 fw-semibold text-uppercase flex-shrink-0`}>
                            {entry.action_display || entry.action}
                          </Badge>
                          <div className="overflow-hidden">
                            <div className="fs-13 text-dark">{entry.summary}</div>
                            <div className="text-muted fs-11">
                              {entry.performed_by} · {formatDateText(entry.timestamp)}{' '}
                              {formatTime(entry.timestamp)}
                              {entry.ip_address && entry.ip_address !== 'Unknown'
                                ? ` · ${entry.ip_address}`
                                : ''}
                            </div>
                          </div>
                        </div>
                        {entry.changes_count > 0 && (
                          <IconifyIcon
                            icon={isOpen ? 'solar:alt-arrow-up-linear' : 'solar:alt-arrow-down-linear'}
                            className="fs-14 text-muted flex-shrink-0"
                          />
                        )}
                      </div>

                      <Collapse in={isOpen}>
                        <div>
                          <div className="pt-2">
                            <ChangesTable changes={entry.changes_made} />
                          </div>
                        </div>
                      </Collapse>
                    </div>
                  )
                })}

                {pagination.totalPage > 1 && (
                  <div className="mt-3 d-flex flex-column flex-sm-row justify-content-center justify-content-sm-end align-items-center gap-2">
                    <PaginationBar info={pagination} onPage={setPage} pageSize={PAGE_SIZE} />
                  </div>
                )}
              </div>
            )}
          </CardBody>
        </div>
      </Collapse>
    </Card>
  )
}

export default AccessAuditFeed
