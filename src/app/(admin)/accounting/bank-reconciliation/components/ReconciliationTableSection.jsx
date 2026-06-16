import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import Button from '@/components/AppButton'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import ReconciliationFilters from './ReconciliationFilters'
import ReconciliationTable from './ReconciliationTable'
import { reconciliationApi } from '../utils/reconciliationApi'
import { useReconciliationTableConfig } from '../hooks/useReconciliationTableConfig'
import { toArray } from '../../accounting-configuration/shared/normalize'
import { showToast } from '@/utils/toast'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'

/** Reconciliations: GL vs statement balance, close when matched. */
const ReconciliationTableSection = ({ companyId, bankAccount, bankStatementStatuses, uiPermissions }) => {
  const can = uiPermissions.reconciliations
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const pageNo = Number(searchParams.get('page') || '1')
  const pageSize = Number(searchParams.get('page_size') || '10')
  const searchParam = searchParams.get('search') || ''

  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [page, setPage] = useState({ currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalData: 0 })
  const status = searchParams.get('status') || ''
  const [searchText, setSearchText] = useState(searchParam)
  const [busy, setBusy] = useState(false)
  const [confirmReopen, setConfirmReopen] = useState(null)
  const [openRecon, setOpenRecon] = useState(null)
  const [showCloseConfirm, setShowCloseConfirm] = useState(false)

  const statusOptions = useOpt(bankStatementStatuses)

  const fetchData = useCallback(async (pNum = 1, pSize = 10) => {
    try {
      setLoading(true)
      const res = await reconciliationApi.recons.fetch({
        companyId: companyId || undefined,
        bankAccount: bankAccount || undefined,
        status: status || undefined,
        page: pNum,
        pageSize: pSize,
      })
      const itemsList = toArray(res?.results ?? res?.data ?? res)
      setItems(itemsList)
      
      const open = res?.open_reconciliation || itemsList.find((item) => item.status !== 'CLOSED') || null
      setOpenRecon(open)

      const p = res?.pagination || {}
      setPage({
        currentPage: p.current_page ?? 1,
        totalPage: p.total_pages ?? 1,
        previousPage: p.previous_page ?? null,
        nextPage: p.next_page ?? null,
        totalData: p.total_count ?? 0,
      })
    } catch (e) {
      showToast(`Failed to load reconciliations: ${e.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, bankAccount, status])

  useEffect(() => {
    if (can.view) {
      fetchData(pageNo, pageSize)
    }
  }, [fetchData, pageNo, pageSize, can])

  // Sync search input with URL search param
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  const close = async (r) => {
    try {
      setBusy(true)
      await reconciliationApi.recons.close(r.id)
      showToast('Reconciliation closed', 'success')
      await fetchData(pageNo, pageSize)
    } catch (e) {
      showToast(e.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const reopen = async (r) => {
    try {
      setBusy(true)
      await reconciliationApi.recons.reopen(r.id)
      showToast('Reconciliation re-opened', 'success')
      await fetchData(pageNo, pageSize)
    } catch (e) {
      showToast(e.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const filtered = searchParam.trim()
    ? items.filter((item) =>
        [item.status].some((v) => v?.toLowerCase?.().includes(searchParam.trim().toLowerCase()))
      )
    : items

  const { columns, actions } = useReconciliationTableConfig({
    onReopen: (r) => setConfirmReopen(r),
    onClose: close,
    busy,
    canUpdate: can.update,
  })

  const closeReconciliation = async () => {
    if (!openRecon?.id) return
    try {
      setBusy(true)
      await reconciliationApi.recons.close(openRecon.id)
      showToast('Reconciliation closed.', 'success')
      await fetchData(pageNo, pageSize)
      setShowCloseConfirm(false)
    } catch (e) {
      showToast(`Close failed: ${e.message}`, 'danger')
    } finally {
      setBusy(false)
    }
  }

  if (!companyId) {
    return (
      <div className="p-3">
        <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
          <span>Select a company to view reconciliations.</span>
        </div>
      </div>
    )
  }

  return (
    <div className="p-3">
      <ReconciliationFilters
        status={status}
        onStatusChange={(val) => patchUrl({ status: val, page: '1' })}
        statusOptions={statusOptions}
        activeFilterCount={status ? 1 : 0}
      />

      {can.update && openRecon && (
        <div className="d-flex justify-content-end mb-2">
          <Button variant="outline-primary" size="sm" onClick={() => setShowCloseConfirm(true)} disabled={busy}>
            <IconifyIcon icon="solar:lock-keyhole-minimalistic-broken" className="me-1" />
            Close Reconciliation {openRecon.cleared_count !== undefined && openRecon.cleared_count > 0 ? `(${openRecon.cleared_count})` : ''}
          </Button>
        </div>
      )}

      <ReconciliationTable
        data={filtered}
        columns={columns}
        actions={actions}
        pagination={page}
        tableLoading={loading}
        searchText={searchText}
        onSearchChange={setSearchText}
        onClearSearch={() => setSearchText('')}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        pageSize={pageSize}
        onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
      />

      <ActionConfirmModal
        show={!!confirmReopen}
        onHide={() => setConfirmReopen(null)}
        onConfirm={async () => {
          const r = confirmReopen
          setConfirmReopen(null)
          await reopen(r)
        }}
        actionName="Re-open"
        variant="warning"
        icon="solar:lock-keyhole-unlocked-broken"
        message="Are you sure you want to re-open this reconciliation? It will become editable again and matching can resume."
      />

      <ActionConfirmModal
        show={showCloseConfirm}
        onHide={() => setShowCloseConfirm(false)}
        onConfirm={closeReconciliation}
        actionName="Close"
        actionTimeName="Closing"
        variant="danger"
        icon="solar:lock-keyhole-broken"
        message={`Close this reconciliation? ${openRecon?.cleared_count !== undefined ? `${openRecon.cleared_count} reconciled voucher(s) ` : 'Reconciliation '} will be finalized and locked.`}
        submitting={busy}
      />
    </div>
  )
}

export default ReconciliationTableSection


