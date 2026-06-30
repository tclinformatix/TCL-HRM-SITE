'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import useOpt from '@/hooks/useOpt'
import StatementFilters from './StatementFilters'
import ImportStatementModal from '../modals/ImportStatementModal'
import StatementDetailModal from '../modals/StatementDetailModal'
import { reconciliationApi } from '../utils/reconciliationApi'
import { useStatementTableConfig } from '../hooks/useStatementTableConfig'
import { showToast } from '@/utils/toast'

/** Bank statements: import (file upload), list, and open the matching workbench. */
const StatementTableSection = ({ companyId, bankAccount, bankAccounts, bankStatementStatuses, uiPermissions }) => {
  const can = uiPermissions.bankStatements
  const searchParams = useSearchParams()

  const [showImport, setShowImport] = useState(false)
  const [detailId, setDetailId] = useState(null)

  const statusOptions = useOpt(bankStatementStatuses)

  // ── URL Filters sync ──────────────────────────────────────────────────────
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    handleFilterChange,
  } = useModuleFilters({
    selectedCompany: companyId,
    setSelectedCompany: () => {},
    filterKeys: ['status'],
    defaultPageSize: 10,
    urlCompanyKey: 'company',
  })

  // ── Fetch paginated list ──────────────────────────────────────────────────
  const fetchListFn = useCallback(async (companyUUID, size, pageNum, filters) => {
    const res = await reconciliationApi.statements.fetch({
      companyId: companyUUID || undefined,
      bankAccount: bankAccount || undefined,
      status: filters.status || undefined,
      page: pageNum,
      pageSize: size,
    })
    return res
  }, [bankAccount])

  const {
    dataList: items,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchStatements,
  } = useFetchList(fetchListFn, {
    errorMessage: 'Failed to load bank statements.',
  })

  useEffect(() => {
    if (companyId && can.view) {
      fetchStatements(companyId, pageNo, pageSize, activeFilters)
    }
  }, [companyId, pageNo, pageSize, activeFilters, fetchStatements, can.view])

  const fetchData = useCallback(() => {
    if (companyId) {
      fetchStatements(companyId, pageNo, pageSize, activeFilters)
    }
  }, [companyId, pageNo, pageSize, activeFilters, fetchStatements])

  const filtered = searchText.trim()
    ? items.filter((s) => [s.bank_account_number, s.import_ref].some((v) => v?.toLowerCase?.().includes(searchText.trim().toLowerCase())))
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

  const activeFilterCount = activeFilters.status ? 1 : 0

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={false}
      subName="Accounting"
      title="Bank Statements"
    >
      <div className="p-3">
        <StatementFilters
          status={activeFilters.status || ''}
          onStatusChange={(val) => handleFilterChange('status', val)}
          statusOptions={statusOptions}
          onCreate={() => setShowImport(true)}
          canCreate={can.create}
          activeFilterCount={activeFilterCount}
        />

        <SmartTableSection
          title="Bank Statements"
          titleIcon="solar:document-text-broken"
          titleBadge={pagination.totalRecords}
          company={companyId}
          data={filtered}
          columns={columns}
          actions={actions}
          pagination={pagination}
          tableLoading={loading}
          searchText={searchText}
          onSearchChange={setSearchText}
          searchPlaceholder="Search by Bank A/C or Import Ref..."
          pageSize={pageSize}
          onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
          onPageChange={(p) => patchUrl({ page: String(p) })}
          emptyText="No bank statements found for the selected filters."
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
    </ModuleStateGuard>
  )
}

export default StatementTableSection
