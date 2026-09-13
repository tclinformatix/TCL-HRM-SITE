'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge } from 'react-bootstrap'

import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { showToast } from '@/utils/toast'

import { bulkPermissionApi, defaultPermissionApi } from '../utils/permissionApi'

const PAGE_SIZE = 10

const OPERATION_VARIANT = {
  GRANT_ALL: 'success',
  REVOKE_ALL: 'danger',
  APPLY_DEFAULTS: 'primary',
  SEED_DEFAULTS: 'info',
  UNDO: 'secondary',
}

const formatWhen = (value) =>
  value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—'

/**
 * Restore points left by bulk access changes, newest first, each undoable.
 *
 * An undo that would also discard a later change to the same people or roles
 * is refused by the server; the confirmation then lists those changes and a
 * second confirmation forces it.
 *
 * @param {'bulk'|'defaults'} source - which operations endpoint to read
 * @param {'USER'|'ROLE'} [targetType]
 */
const BulkOperationsLog = ({
  source = 'bulk',
  targetType,
  refreshKey = 0,
  canUndo = false,
  onUndone,
  title = 'Bulk access operations',
  collapsible = true,
}) => {
  const api = source === 'defaults' ? defaultPermissionApi : bulkPermissionApi

  const [rows, setRows] = useState([])
  const [count, setCount] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [undoTarget, setUndoTarget] = useState(null)
  const [conflicts, setConflicts] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await api.getOperations({ target_type: targetType, page, page_size: PAGE_SIZE })
      setRows(data?.results ?? [])
      setCount(data?.count ?? 0)
    } catch (err) {
      showToast(err.message || 'Failed to load operations.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [api, targetType, page])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  const openUndo = useCallback((row) => {
    setConflicts(null)
    setUndoTarget(row)
  }, [])

  const closeUndo = () => {
    setUndoTarget(null)
    setConflicts(null)
  }

  const confirmUndo = async () => {
    if (!undoTarget) return
    setSubmitting(true)
    try {
      await api.undo(undoTarget.id, conflicts ? { force: true } : {})
      showToast(`Operation #${undoTarget.id} undone.`, 'success')
      closeUndo()
      await load()
      onUndone?.()
    } catch (err) {
      if (err.status === 409 && err.data?.conflicts) {
        setConflicts(err.data.conflicts)
      } else {
        showToast(err.message || 'Undo failed.', 'danger')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const columns = useMemo(
    () => [
      {
        key: 'created_at',
        label: 'When',
        width: '15%',
        render: (value, record) => (
          <div>
            <div className="fs-12 text-dark">{formatWhen(value)}</div>
            <div className="text-muted fs-11">#{record.id}</div>
          </div>
        ),
      },
      {
        key: 'operation_label',
        label: 'Operation',
        width: '17%',
        render: (value, record) => {
          const variant = OPERATION_VARIANT[record.operation] || 'secondary'
          return (
            <div className="d-flex flex-column align-items-start gap-1">
              <Badge bg={variant} className={`bg-opacity-10 text-${variant} fw-normal fs-11`}>
                {value}
              </Badge>
              {record.undo_of && <span className="text-muted fs-11">of #{record.undo_of}</span>}
            </div>
          )
        },
      },
      {
        key: 'summary',
        label: 'Applied to',
        width: '26%',
        render: (summary, record) => {
          const subjects = summary?.subjects ?? 0
          const names = summary?.subject_names ?? []
          const noun = record.target_type === 'USER' ? 'employee' : 'role'
          return (
            <div className="overflow-hidden">
              <div className="fs-12 fw-semibold text-dark">
                {record.target_all
                  ? `${record.target_type === 'USER' ? 'All employees' : 'All roles'} (${subjects})`
                  : `${subjects} ${noun}${subjects === 1 ? '' : 's'}`}
              </div>
              <div className="text-muted fs-11 text-truncate" title={names.join(', ')}>
                {names.slice(0, 3).join(', ')}
                {subjects > 3 ? ` +${subjects - 3}` : ''}
              </div>
            </div>
          )
        },
      },
      {
        key: 'performed_by',
        label: 'By',
        width: '14%',
        render: (value) => <span className="fs-12">{value || 'System'}</span>,
      },
      {
        key: 'reason',
        label: 'Reason',
        width: '16%',
        render: (value) => (
          <span className="fs-12 text-muted d-inline-block text-truncate" style={{ maxWidth: 220 }} title={value || ''}>
            {value || '—'}
          </span>
        ),
      },
      {
        key: 'can_undo',
        label: 'Status',
        width: '12%',
        align: 'center',
        render: (value, record) => {
          if (!value) {
            return (
              <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-11">
                Undone
              </Badge>
            )
          }
          if (!canUndo) {
            return (
              <Badge bg="success" className="bg-opacity-10 text-success fw-normal fs-11">
                In effect
              </Badge>
            )
          }
          return (
            <AppButton
              variant="soft-warning"
              size="sm"
              icon="solar:undo-left-round-broken"
              onClick={(event) => {
                event?.stopPropagation?.()
                openUndo(record)
              }}>
              Undo
            </AppButton>
          )
        },
      },
    ],
    [canUndo, openUndo],
  )

  const pagination = useMemo(() => {
    const totalPage = Math.max(1, Math.ceil(count / PAGE_SIZE))
    return {
      currentPage: page,
      totalPage,
      totalRecords: count,
      previousPage: page > 1 ? page - 1 : null,
      nextPage: page < totalPage ? page + 1 : null,
    }
  }, [page, count])

  return (
    <>
      <SmartTableSection
        title={title}
        titleIcon="solar:history-broken"
        data={rows}
        columns={columns}
        company="all"
        showSerial={false}
        tableLoading={loading}
        pagination={pagination}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
        collapsible={collapsible}
        defaultCollapsed={collapsible}
        emptyText="No bulk operations yet."
        className="mt-3"
      />

      <ActionConfirmModal
        show={Boolean(undoTarget)}
        onHide={closeUndo}
        onConfirm={confirmUndo}
        actionName={conflicts ? 'Force undo' : 'Undo'}
        variant={conflicts ? 'danger' : 'warning'}
        icon="solar:undo-left-round-broken"
        submitting={submitting}
        irreversible={false}
        message={`Restore everything operation #${undoTarget?.id} changed to how it was before it ran?`}
        itemName={undoTarget ? `${undoTarget.operation_label} — ${undoTarget.summary?.subjects ?? 0} subject(s)` : ''}>
        {conflicts ? (
          <div className="alert alert-danger fs-12 py-2 mt-2 mb-0">
            <div className="fw-semibold mb-1">Later changes touched the same subjects:</div>
            <ul className="mb-1 ps-3">
              {conflicts.map((conflict) => (
                <li key={conflict.id}>
                  #{conflict.id} {conflict.operation.replace('_', ' ').toLowerCase()} — {formatWhen(conflict.created_at)}
                </li>
              ))}
            </ul>
            Forcing the undo discards those changes for the overlapping subjects as well.
          </div>
        ) : (
          <div className="text-muted fs-12 mt-2">
            The undo is itself recorded as an operation, so it can be reversed too.
          </div>
        )}
      </ActionConfirmModal>
    </>
  )
}

export default BulkOperationsLog
