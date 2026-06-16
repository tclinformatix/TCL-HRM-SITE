import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import StatementFilters from './StatementFilters'
import StatementTable from './StatementTable'
import ImportStatementModal from '../modals/ImportStatementModal'
import StatementDetailModal from '../modals/StatementDetailModal'
import { reconciliationApi } from '../utils/reconciliationApi'
import { useStatementTableConfig } from '../hooks/useStatementTableConfig'
import { toArray } from '../../accounting-configuration/shared/normalize'
import { showToast } from '@/utils/toast'

/** Bank statements: import (file upload), list, and open the matching workbench. */
const StatementTableSection = ({ companyId, bankAccount, bankAccounts, bankStatementStatuses, uiPermissions }) => {
  const can = uiPermissions.bankStatements
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const pageNo = Number(searchParams.get('page') || '1')
  const pageSize = Number(searchParams.get('page_size') || '10')
  const searchParam = searchParams.get('search') || ''

  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [page, setPage] = useState({ currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalData: 0 })
  const [status, setStatus] = useState('')
  const [searchText, setSearchText] = useState(searchParam)
  const [showImport, setShowImport] = useState(false)
  const [detailId, setDetailId] = useState(null)

  const statusOptions = useOpt(bankStatementStatuses)

  const fetchData = useCallback(async (pNum = 1, pSize = 10) => {
    try {
      setLoading(true)
      const res = await reconciliationApi.statements.fetch({
        companyId: companyId || undefined,
        bankAccount: bankAccount || undefined,
        status: status || undefined,
        page: pNum,
        pageSize: pSize,
      })
      setItems(toArray(res?.results ?? res?.data ?? res))
      const p = res?.pagination || {}
      setPage({
        currentPage: p.current_page ?? 1,
        totalPage: p.total_pages ?? 1,
        previousPage: p.previous_page ?? null,
        nextPage: p.next_page ?? null,
        totalData: p.total_count ?? 0,
      })
    } catch (e) {
      showToast(`Failed to load statements: ${e.message}`, 'danger')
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

  const filtered = searchParam.trim()
    ? items.filter((s) => [s.bank_account_number, s.import_ref].some((v) => v?.toLowerCase?.().includes(searchParam.trim().toLowerCase())))
    : items

  const { columns, actions } = useStatementTableConfig({ setDetailId })

  if (!companyId) {
    return (
      <div className="p-3">
        <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
          <span>Select a company to view bank statements.</span>
        </div>
      </div>
    )
  }

  return (
    <div className="p-3">
      <StatementFilters
        status={status}
        onStatusChange={(val) => { setStatus(val); patchUrl({ page: '1' }) }}
        statusOptions={statusOptions}
        onCreate={() => setShowImport(true)}
        canCreate={can.create}
        activeFilterCount={status ? 1 : 0}
      />

      <StatementTable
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

      <ImportStatementModal
        show={showImport}
        bankAccounts={bankAccounts}
        defaultBankAccount={bankAccount}
        onHide={() => setShowImport(false)}
        onSaved={() => { setShowImport(false); fetchData() }}
        showAlert={showToast}
      />

      <StatementDetailModal
        statementId={detailId}
        onHide={() => setDetailId(null)}
        onChanged={fetchData}
        showAlert={showToast}
      />
    </div>
  )
}

export default StatementTableSection


