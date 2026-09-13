'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { Row, Col } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import CompanyFilter from '@/components/ui/CompanyFilter'
import ResetButton from '@/components/ui/buttons/ResetButton'
import AppButton from '@/components/ui/AppButton'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import useOpt from '@/hooks/useOpt'
import ImportStatementModal from '../modals/ImportStatementModal'
import StatementDetailModal from '../modals/StatementDetailModal'
import { reconciliationApi } from '../utils/reconciliationApi'
import { useStatementTableConfig } from '../hooks/useStatementTableConfig'
import { showToast } from '@/utils/toast'

/** Bank statements: import (file upload), list, and open the matching workbench. */
const StatementTableSection = ({
  companyId,
  companyOptions,
  onCompany,
  bankAccount,
  bankAccounts,
  bankAccountOptions,
  onBank,
  bankStatementStatuses,
  uiPermissions,
}) => {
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

  const appliedFilters = useMemo(() => {
    const list = []
    if (bankAccount) {
      list.push({
        key: 'bank',
        label: 'Bank Account',
        value: bankAccountOptions?.find((o) => String(o.value) === String(bankAccount))?.label ?? bankAccount,
      })
    }
    if (activeFilters.status) {
      list.push({
        key: 'status',
        label: 'Status',
        value: statusOptions.find((o) => String(o.value) === String(activeFilters.status))?.label ?? activeFilters.status,
      })
    }
    return list
  }, [bankAccount, bankAccountOptions, activeFilters.status, statusOptions])

  const handleRemoveFilter = (key) => {
    if (key === 'bank') {
      onBank?.('')
    } else {
      handleFilterChange(key, '')
    }
  }

  const handleClearFilters = useCallback(() => {
    setSearchText('')
    patchUrl({ bank: '', status: '', search: '', page: '1' })
  }, [patchUrl, setSearchText])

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
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={false}
      subName="Accounting"
      title="Bank Statements"
    >
      <div className="px-3 pt-2">
        <FilterContainer
          sticky={false}
          activeFilterCount={appliedFilters.length}
          appliedFilters={appliedFilters}
          onRemoveFilter={handleRemoveFilter}
          onClearFilters={handleClearFilters}
        >
          <Row className="g-2 align-items-end">
            <Col md={4}>
              <CompanyFilter
                options={companyOptions}
                value={companyId}
                onChange={(e) => onCompany?.(e.target.value)}
                placeholder="Select company..."
              />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Bank Account"
                options={bankAccountOptions}
                value={bankAccount}
                onChange={(e) => onBank?.(e.target.value)}
                placeholder="All bank accounts"
                showIcon={false}
              />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Status"
                options={statusOptions}
                value={activeFilters.status || ''}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                placeholder="All statuses"
                showIcon={false}
              />
            </Col>
          </Row>
          <Row className="mt-2" data-filter-actions="true">
            <Col xs={12} className="d-flex justify-content-end align-items-center gap-2 pb-1">
              <ResetButton
                onClick={handleClearFilters}
                disabled={appliedFilters.length === 0}
              />
              {can.create && (
                <AppButton
                  pill
                  variant="primary"
                  size="sm"
                  onClick={() => setShowImport(true)}
                  icon="solar:upload-broken"
                >
                  Import Statement
                </AppButton>
              )}
            </Col>
          </Row>
        </FilterContainer>
      </div>

      <div className="px-3 pb-3">
        <SmartTableSection
          title="Bank Statements"
          titleIcon="solar:document-text-broken"
          data={filtered}
          columns={columns}
          actions={actions}
          can={can}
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
