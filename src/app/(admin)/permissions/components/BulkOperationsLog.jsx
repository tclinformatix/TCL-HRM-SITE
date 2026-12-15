'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import SmartTableSection from '@/components/table/SmartTableSection'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { showToast } from '@/utils/toast'

import { bulkPermissionApi, defaultPermissionApi } from '../utils/permissionApi'
import {
  formatOperationWhen,
  useBulkOperationsLogTableConfig,
} from '../hooks/useBulkOperationsLogTableConfig'

const PAGE_SIZE = 10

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

  const { columns } = useBulkOperationsLogTableConfig({
    canUndo,
    onOpenUndo: openUndo,
  })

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
                  #{conflict.id} {conflict.operation.replace('_', ' ').toLowerCase()} — {formatOperationWhen(conflict.created_at)}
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
