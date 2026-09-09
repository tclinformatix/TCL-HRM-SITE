'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Row, Col } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import Button from '@/components/ui/AppButton'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import CompanyFilter from '@/components/ui/CompanyFilter'
import ResetButton from '@/components/ui/buttons/ResetButton'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import useOpt from '@/hooks/useOpt'
import { reconciliationApi } from '../utils/reconciliationApi'
import { useReconciliationTableConfig } from '../hooks/useReconciliationTableConfig'
import { toArray } from '../../accounting-configuration/shared/normalize'
import { showToast } from '@/utils/toast'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'

/** Reconciliations: GL vs statement balance, close when matched. */
const ReconciliationTableSection = ({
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
  const can = uiPermissions.reconciliations

  const [busy, setBusy] = useState(false)
  const [confirmReopen, setConfirmReopen] = useState(null)
  const [openRecon, setOpenRecon] = useState(null)
  const [showCloseConfirm, setShowCloseConfirm] = useState(false)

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
    const res = await reconciliationApi.recons.fetch({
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
    fetchList: fetchReconciliations,
  } = useFetchList(fetchListFn, {
    errorMessage: 'Failed to load reconciliations.',
    mapData: (res) => {
      const itemsList = toArray(res?.results ?? res?.data ?? res)
      const open = res?.open_reconciliation || itemsList.find((item) => item.status !== 'CLOSED') || null
      setOpenRecon(open)
      return itemsList
    }
  })

  useEffect(() => {
    if (companyId && can.view) {
      fetchReconciliations(companyId, pageNo, pageSize, activeFilters)
    }
  }, [companyId, pageNo, pageSize, activeFilters, fetchReconciliations, can.view])

  const fetchData = useCallback(() => {
    if (companyId) {
      fetchReconciliations(companyId, pageNo, pageSize, activeFilters)
    }
  }, [companyId, pageNo, pageSize, activeFilters, fetchReconciliations])

  const close = async (r) => {
    try {
      setBusy(true)
      await reconciliationApi.recons.close(r.id)
      showToast('Reconciliation closed', 'success')
      fetchData()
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
      fetchData()
    } catch (e) {
      showToast(e.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const filtered = searchText.trim()
    ? items.filter((item) =>
        [item.status].some((v) => v?.toLowerCase?.().includes(searchText.trim().toLowerCase()))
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
      fetchData()
      setShowCloseConfirm(false)
    } catch (e) {
      showToast(`Close failed: ${e.message}`, 'danger')
    } finally {
      setBusy(false)
    }
  }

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
          <span>Select a company to view reconciliations.</span>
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
      title="Reconciliations"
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
              {can.update && openRecon && (
                <Button
                  pill
                  variant="primary"
                  size="sm"
                  onClick={() => setShowCloseConfirm(true)}
                  disabled={busy}
                  icon="solar:lock-keyhole-minimalistic-broken"
                >
                  Close Reconciliation {openRecon.cleared_count !== undefined && openRecon.cleared_count > 0 ? `(${openRecon.cleared_count})` : ''}
                </Button>
              )}
            </Col>
          </Row>
        </FilterContainer>
      </div>

      <div className="px-3 pb-3">

        <SmartTableSection
          title="Reconciliations"
          titleIcon="solar:checklist-minimalistic-broken"
          company={companyId}
          data={filtered}
          columns={columns}
          actions={actions}
          can={can}
          pagination={pagination}
          tableLoading={loading}
          searchText={searchText}
          onSearchChange={setSearchText}
          pageSize={pageSize}
          onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
          onPageChange={(p) => patchUrl({ page: String(p) })}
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
    </ModuleStateGuard>
  )
}

export default ReconciliationTableSection
