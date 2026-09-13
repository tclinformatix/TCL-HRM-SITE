'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import BankFilters from './BankFilters'
import BankModal from '../modals/BankModal'
import BranchesModal from '../modals/BranchesModal'
import { bankApi } from '../utils/bankApi'
import useOpt from '@/hooks/useOpt'
import { useBankTableConfig } from '../hooks/useBankTableConfig'
import HistoryViewModal from '@/components/modals/HistoryViewModal'

const BankTab = ({ companyId, companyOptions = [], onCompanyChange, uiPermissions, showAlert, onOpenAccounts = null }) => {
  // ── Utils Loader ──────────────────────────────────────────────────────────
  const fetchUtils = useCallback(async (companyUUID) => {
    const response = await bankApi.getBankUtils(companyUUID || '')
    return response
  }, [])

  const {
    initLoading: utilsLoading,
    status: assetStatus = {},
  } = useModuleUtils(
    fetchUtils,
    {
      // Declared as company-dependent so it is fetched with the company in
      // hand. As a plain mount field it was resolved by the hook's zero-arg
      // mount call, which `fetchUtils` short-circuits to `{}` — leaving the
      // Status dropdown permanently empty and the filter unusable.
      status: { default: {}, deps: [companyId] },
    },
    {
      companyId: companyId,
      setCompanyId: () => {},
      errorMessage: 'Failed to load bank options',
    }
  )

  const statusOptions = useOpt(assetStatus)

  // ── URL Filters sync ──────────────────────────────────────────────────────
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    handleFilterChange,
    handleClearFilters,
  } = useModuleFilters({
    selectedCompany: companyId,
    setSelectedCompany: () => {},
    filterKeys: ['status'],
    defaultPageSize: 10,
    urlCompanyKey: 'company',
  })

  // ── Fetch paginated list ──────────────────────────────────────────────────
  const fetchListFn = useCallback(async (companyUUID, size, pageNum, filters) => {
    const data = await bankApi.banks.fetch({
      company: companyUUID,
      status: filters.status || '',
      page: pageNum,
      pageSize: size,
      search: filters.search || '',
    })
    return data
  }, [])

  const {
    dataList: banks,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchBanksList,
  } = useFetchList(fetchListFn, {
    errorMessage: 'Failed to fetch banks.',
  })

  useEffect(() => {
    if (companyId) {
      fetchBanksList(companyId, pageNo, pageSize, activeFilters)
    }
  }, [companyId, pageNo, pageSize, activeFilters, fetchBanksList])

  // ── Modals & Actions ──────────────────────────────────────────────────────
  const [selected, setSelected] = useState(null)
  const [mode, setMode] = useState('create')
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useState('')
  const [showModelHistory, setShowModelHistory] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showBranchesModal, setShowBranchesModal] = useState(false)

  const openCreate = useCallback(() => {
    setSelected(null)
    setMode('create')
    setModalError('')
    setShowCreateModal(true)
  }, [])

  const openEdit = useCallback(
    (row) => {
      setSelected(row)
      setMode('edit')
      setModalError('')
      setShowCreateModal(true)
    },
    [],
  )

  const handleSave = async (payload) => {
    setSubmitting(true)
    setModalError('')
    try {
      if (mode === 'create') {
        await bankApi.banks.create(payload)
        showAlert('Bank created', 'success')
      } else {
        await bankApi.banks.update(selected.id, payload)
        showAlert('Bank updated', 'success')
      }
      setShowCreateModal(false)
      fetchBanksList(companyId, pageNo, pageSize, activeFilters)
    } catch (err) {
      setModalError(err.message || 'Failed to save bank')
    } finally {
      setSubmitting(false)
    }
  }

  const onManageBranches = useCallback(
    (row) => {
      setSelected(row)
      setShowBranchesModal(true)
    },
    [],
  )

  const openAccounts = useCallback(
    (row) => {
      if (onOpenAccounts) onOpenAccounts(row)
      else onManageBranches(row)   // no accounts permission: the row still opens something useful
    },
    [onOpenAccounts, onManageBranches],
  )

  const { columns, actions } = useBankTableConfig({
    openEdit,
    onOpenAccounts: onOpenAccounts ? openAccounts : null,
    onManageBranches,
    canManageBranches: uiPermissions.canView,
    canAddBranches: uiPermissions.canCreate,
  })

  // Branches are optional — a bank works fine without them, and the account
  // form falls back to a free-text branch name. So this counts them and says so
  // once, above the table, instead of blocking anything.
  const banksMissingBranches = useMemo(
    () => (uiPermissions.canCreate
      ? banks.filter((bank) => Number(bank?.branch_count ?? 0) === 0).length
      : 0),
    [banks, uiPermissions.canCreate],
  )

  const tablePermissions = {
    view: uiPermissions.canView,
    update: uiPermissions.canUpdate,
    delete: uiPermissions.canDelete,
    auditView: uiPermissions.canAuditView,
    auditViewModel: uiPermissions.canAuditViewModel,
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={utilsLoading}
      subName="Accounting"
      title="Banks"
    >
      <div className="p-3 pt-2">
        <BankFilters
          companyOptions={companyOptions}
          company={companyId}
          onCompanyChange={(id) => {
            onCompanyChange(id)
          }}
          statusOptions={statusOptions}
          status={activeFilters.status || ''}
          onStatusChange={(val) => {
            handleFilterChange('status', val)
          }}
          onResetFilters={handleClearFilters}
          createLabel="Add Bank"
          onCreate={openCreate}
          canCreate={uiPermissions.canCreate}
          canAuditViewModel={uiPermissions.canAuditViewModel}
          onOpenHistory={() => setShowModelHistory(true)}
        />

        {!companyId && (
          <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-start">
            <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
            <span>Select a company to view and manage its banks.</span>
          </div>
        )}

        {banksMissingBranches > 0 && (
          <div className="bg-warning bg-opacity-10 text-body p-2 rounded mb-3 small d-flex align-items-start">
            <IconifyIcon icon="solar:map-point-add-broken" className="me-2 mt-1 fs-16 flex-shrink-0 text-warning" />
            <span>
              <span className="fw-semibold">{banksMissingBranches}</span>
              {banksMissingBranches === 1 ? ' bank has ' : ' banks have '}
              no branches registered yet. Adding them is optional, but it lets bank accounts be tied
              to a real branch and routing number instead of a typed-in name.
            </span>
          </div>
        )}

        <SmartTableSection
          title="Banks"
          titleIcon="solar:buildings-2-broken"
          company={companyId}
          data={banks}
          columns={columns}
          actions={actions}
          can={tablePermissions}
          pagination={pagination}
          tableLoading={tableLoading}
          searchPlaceholder="Search by Name, Short Name, Country, Status…"
          searchText={searchText}
          onSearchChange={setSearchText}
          pageSize={pageSize}
          onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
          onPageChange={(p) => patchUrl({ page: String(p) })}
          onRowClick={openAccounts}
          rowClassName="entity-list-row cursor-pointer"
        />

        <BankModal
          show={showCreateModal}
          mode={mode}
          bank={selected}
          companyId={companyId}
          onHide={() => setShowCreateModal(false)}
          onSave={handleSave}
          submitting={submitting}
          error={modalError}
        />

        <BranchesModal
          show={showBranchesModal}
          bank={selected}
          onHide={() => setShowBranchesModal(false)}
          showAlert={showAlert}
          canCreate={uiPermissions.canCreate}
          onBranchAdded={() => fetchBanksList(companyId, pageNo, pageSize, activeFilters)}
        />

        <HistoryViewModal
          show={showModelHistory}
          fetchData={() => bankApi.banks.getModelHistory()}
          onHide={() => setShowModelHistory(false)}
          modelName="Bank"
        />
      </div>
    </ModuleStateGuard>
  )
}

export default BankTab
