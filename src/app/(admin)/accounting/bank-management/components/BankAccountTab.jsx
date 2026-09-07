'use client'

import { useState, useEffect, useCallback } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import BankFilters from './BankFilters'
import BankAccountModal from '../modals/BankAccountModal'
import ChangeStatusModal from '../modals/ChangeStatusModal'
import AccountDetailsModal from '../modals/AccountDetailsModal'
import { bankApi } from '../utils/bankApi'
import useOpt from '@/hooks/useOpt'
import { useBankAccountTableConfig } from '../hooks/useBankAccountTableConfig'

const BankAccountTab = ({ companyId, companyOptions = [], onCompanyChange, uiPermissions, showAlert }) => {
  // ── Utils Loader ──────────────────────────────────────────────────────────
  const fetchUtils = useCallback(async (companyUUID) => {
    const response = await bankApi.getBankAccountUtils(companyUUID || '')
    return response
  }, [])

  const {
    initLoading: utilsLoading,
    banks: utilsBanks = [],
    status: assetStatus = {},
  } = useModuleUtils(
    fetchUtils,
    {
      banks: { default: [], deps: [companyId] },
      // Same dependency array as `banks`, so the hook groups them into one
      // request. As a plain mount field it resolved against the hook's zero-arg
      // mount call — which `fetchUtils` short-circuits to `{}` — and the Status
      // dropdown came up empty.
      status: { default: {}, deps: [companyId] },
    },
    {
      companyId: companyId,
      setCompanyId: () => {},
      errorMessage: 'Failed to load bank account options',
    }
  )

  const bankOptions = useOpt(utilsBanks, 'id', 'name')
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
    filterKeys: ['bank', 'status'],
    defaultPageSize: 10,
    urlCompanyKey: 'company',
  })

  // ── Fetch paginated list ──────────────────────────────────────────────────
  const fetchListFn = useCallback(async (companyUUID, size, pageNum, filters) => {
    const data = await bankApi.accounts.fetch({
      company: companyUUID,
      bank: filters.bank || '',
      status: filters.status || '',
      page: pageNum,
      pageSize: size,
      search: filters.search || '',
    })
    return data
  }, [])

  const {
    dataList: accounts,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchAccountsList,
  } = useFetchList(fetchListFn, {
    errorMessage: 'Failed to fetch bank accounts.',
  })

  useEffect(() => {
    if (companyId) {
      fetchAccountsList(companyId, pageNo, pageSize, activeFilters)
    }
  }, [companyId, pageNo, pageSize, activeFilters, fetchAccountsList])

  // ── Modals & Actions ──────────────────────────────────────────────────────
  const [selected, setSelected] = useState(null)
  const [mode, setMode] = useState('create')
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useState('')
  const [showAccountModal, setShowAccountModal] = useState(false)
  const [showStatusModal, setShowStatusModal] = useState(false)
  const [showDetailsModal, setShowDetailsModal] = useState(false)

  const openCreate = useCallback(() => {
    setSelected(null)
    setMode('create')
    setModalError('')
    setShowAccountModal(true)
  }, [])

  const openEdit = useCallback(
    async (row) => {
      setModalError('')
      setMode('edit')
      try {
        const detail = await bankApi.accounts.get(row.id)
        setSelected(detail)
        setShowAccountModal(true)
      } catch (err) {
        showAlert(err.message || 'Failed to load account', 'danger')
      }
    },
    [showAlert],
  )

  const handleSave = async (payload) => {
    setSubmitting(true)
    setModalError('')
    try {
      if (mode === 'create') {
        await bankApi.accounts.create(payload)
        showAlert('Bank account created', 'success')
      } else {
        await bankApi.accounts.update(selected.id, payload)
        showAlert('Bank account updated', 'success')
      }
      setShowAccountModal(false)
      fetchAccountsList(companyId, pageNo, pageSize, activeFilters)
    } catch (err) {
      setModalError(err.message || 'Failed to save bank account')
    } finally {
      setSubmitting(false)
    }
  }

  const handleStatusChange = async ({ status: to, note }) => {
    setSubmitting(true)
    setModalError('')
    try {
      await bankApi.accounts.changeStatus(selected.id, { status: to, note })
      showAlert('Status updated', 'success')
      setShowStatusModal(false)
      fetchAccountsList(companyId, pageNo, pageSize, activeFilters)
    } catch (err) {
      setModalError(err.message || 'Failed to change status')
    } finally {
      setSubmitting(false)
    }
  }

  const onViewDetails = useCallback(
    (row) => {
      setSelected(row)
      setShowDetailsModal(true)
    },
    [],
  )

  const onChangeStatus = useCallback(
    (row) => {
      setSelected(row)
      setModalError('')
      setShowStatusModal(true)
    },
    [],
  )

  const { columns, actions } = useBankAccountTableConfig({
    openEdit,
    onViewDetails,
    onChangeStatus,
    canUpdate: uiPermissions.canUpdate,
  })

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
      title="Bank Accounts"
    >
      <div className="p-3 pt-2">
        <BankFilters
          companyOptions={companyOptions}
          company={companyId}
          onCompanyChange={(id) => {
            onCompanyChange(id)
          }}
          bankOptions={bankOptions}
          bank={activeFilters.bank || ''}
          onBankChange={(val) => {
            handleFilterChange('bank', val)
          }}
          statusOptions={statusOptions}
          status={activeFilters.status || ''}
          onStatusChange={(val) => {
            handleFilterChange('status', val)
          }}
          onResetFilters={handleClearFilters}
          createLabel="Add Bank Account"
          onCreate={openCreate}
          canCreate={uiPermissions.canCreate}
        />

        {!companyId && (
          <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-start">
            <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
            <span>Select a company to view and manage its bank accounts.</span>
          </div>
        )}

        <SmartTableSection
          title="Bank Accounts"
          titleIcon="solar:card-2-broken"
          company={companyId}
          data={accounts}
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
          onRowClick={onViewDetails}
          rowClassName="entity-list-row cursor-pointer"
        />

        <BankAccountModal
          show={showAccountModal}
          mode={mode}
          account={selected}
          companyId={companyId}
          onHide={() => setShowAccountModal(false)}
          onSave={handleSave}
          submitting={submitting}
          error={modalError}
          showAlert={showAlert}
        />

        <ChangeStatusModal
          show={showStatusModal}
          account={selected}
          onHide={() => setShowStatusModal(false)}
          onConfirm={handleStatusChange}
          submitting={submitting}
          error={modalError}
        />

        <AccountDetailsModal
          show={showDetailsModal}
          account={selected}
          onHide={() => setShowDetailsModal(false)}
          showAlert={showAlert}
        />
      </div>
    </ModuleStateGuard>
  )
}

export default BankAccountTab
