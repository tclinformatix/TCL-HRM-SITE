'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { Row, Col, Dropdown } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import ResetButton from '@/components/ui/buttons/ResetButton'
import { useChequeTableConfig } from '../hooks/useChequeTableConfig'
import ChequeModal from '../modals/ChequeModal'
import LifecycleActionModal from '@/components/modals/LifecycleActionModal'
import ChequeDetailModal from '../modals/ChequeDetailModal'
import ChequePrintModal from '../modals/ChequePrintModal'
import ChequeReprintModal from '../modals/ChequeReprintModal'
import DepositChoiceModal from '../modals/DepositChoiceModal'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import RichActionDropdown from '@/components/ui/RichActionDropdown'
import { chequeApi } from '../utils/chequeApi'
import { DIRECTIONS, CHEQUE_STATUSES, getChequeLifecycleModalProps } from '../utils/helper'

const CHEQUE_LIFECYCLE_MODAL_PROPS = getChequeLifecycleModalProps(chequeApi)

const ChequeTableSection = ({
  mode = 'register',
  companyId,
  companyOptions,
  onCompany,
  bankAccount,
  bankAccounts,
  bankAccountOptions,
  onBank,
  uiPermissions,
  showAlert,
}) => {
  const isPdc = mode === 'pdc'
  const searchParams = useSearchParams()

  const [showModal, setShowModal] = useState(false)
  const [createDirection, setCreateDirection] = useState('ISSUED')
  const [editCheque, setEditCheque] = useState(null)

  const [action, setAction] = useState(null)
  const [detailId, setDetailId] = useState(null)
  const [printCheque, setPrintCheque] = useState(null)
  const [reprintCheque, setReprintCheque] = useState(null)
  const [actionLoading, setActionLoading] = useState(null)
  const [depositChoiceCheque, setDepositChoiceCheque] = useState(null)

  // ── URL Filters sync ──────────────────────────────────────────────────────
  const filterKeys = useMemo(() => {
    return isPdc ? ['direction'] : ['direction', 'status']
  }, [isPdc])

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
    filterKeys: filterKeys,
    defaultPageSize: 20,
    urlCompanyKey: 'company',
  })

  // ── Fetch paginated list ──────────────────────────────────────────────────
  const fetchListFn = useCallback(async (companyUUID, size, pageNum, filters) => {
    if (isPdc) {
      const res = await chequeApi.cheques.pdcRegister({
        company_id: companyUUID,
        direction: filters.direction || '',
        search: filters.search || '',
        page: pageNum,
        pageSize: size
      })
      return res
    } else {
      const res = await chequeApi.cheques.fetch({
        company_id: companyUUID,
        direction: filters.direction || '',
        status: filters.status || '',
        bank_account: bankAccount,
        search: filters.search || '',
        page: pageNum,
        pageSize: size
      })
      return res
    }
  }, [isPdc, bankAccount])

  const {
    dataList: items,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchCheques,
  } = useFetchList(fetchListFn, {
    errorMessage: 'Failed to fetch cheques.',
  })

  useEffect(() => {
    if (companyId) {
      fetchCheques(companyId, pageNo, pageSize, activeFilters)
    }
  }, [companyId, pageNo, pageSize, activeFilters, fetchCheques])

  const fetchData = useCallback(() => {
    if (companyId) {
      fetchCheques(companyId, pageNo, pageSize, activeFilters)
    }
  }, [companyId, pageNo, pageSize, activeFilters, fetchCheques])

  // Deep link from a voucher's Related Documents chip: open the cheque's detail modal
  // (mirrors `openDepositSlipId` on the deposit-slip tab).
  useEffect(() => {
    const chequeId = searchParams.get('openChequeId')
    if (chequeId) {
      setDetailId(chequeId)
      patchUrl({ openChequeId: '' })
    }
  }, [searchParams, patchUrl])

  // ── Record actions setup ──────────────────────────────────────────────────
  const recordActions = useRecordActions({
    modelName: isPdc ? 'PDC Register' : 'Cheque Register',
    selectedCompany: companyId,
    urlCompanyKey: 'company',
    historyApiFn: chequeApi.cheques.getHistory,
    modelHistoryApiFn: chequeApi.cheques.getModelHistory,
  })

  const openPrint = (cheque) => {
    if ((cheque.print_count || 0) > 0) setReprintCheque(cheque)
    else setPrintCheque(cheque)
  }

  const isEditable = (r) => (r.direction === 'ISSUED' && r.status === 'DRAFT') || (r.direction === 'RECEIVED' && r.status === 'RECEIVED')

  const openEdit = async (r) => {
    if (!uiPermissions.canUpdate) return showAlert('You do not have permission to edit cheques', 'warning')
    try {
      setActionLoading({ id: r.id, key: 'edit' })
      const detail = await chequeApi.cheques.get(r.id)
      setEditCheque(detail?.data ?? detail)
    } catch (e) {
      showAlert(e.message, 'danger')
    } finally {
      setActionLoading(null)
    }
  }

  const openCreate = (dir) => {
    if (!uiPermissions.canCreate) return showAlert('You do not have permission to create cheques', 'warning')
    setCreateDirection(dir)
    setShowModal(true)
  }

  const runSimpleAction = async (cheque, key) => {
    try {
      setActionLoading({ id: cheque.id, key })
      await chequeApi.cheques[key](cheque.id)
      showAlert('Done', 'success')
      fetchData()
    } catch (e) {
      showAlert(e.message, 'danger')
    } finally {
      setActionLoading(null)
    }
  }

  const handleAction = (cheque, act) => {
    if (act.key === 'deposit') {
      setDepositChoiceCheque(cheque)
    } else if (act.needs) {
      setAction({ cheque, ...act })
    } else {
      runSimpleAction(cheque, act.key)
    }
  }

  const { columns, actions } = useChequeTableConfig({
    canUpdate: uiPermissions.canUpdate,
    canPrint: uiPermissions.canPrint,
    canAuditView: uiPermissions.canAuditView,
    actionLoading,
    setDetailId,
    openPrint,
    openEdit,
    isEditable,
    handleAction,
    handleShowRecordHistory: recordActions.recordHistoryModal.show,
  })

  const tablePermissions = {
    view: uiPermissions.canView,
    update: uiPermissions.canUpdate,
    delete: uiPermissions.canDelete,
    auditView: uiPermissions.canAuditView,
    auditViewModel: uiPermissions.canAuditViewModel,
  }

  const filterFieldMeta = useMemo(() => {
    return isPdc
      ? [{ key: 'direction', label: 'Direction', options: DIRECTIONS }]
      : [
          { key: 'direction', label: 'Direction', options: DIRECTIONS },
          { key: 'status', label: 'Status', options: CHEQUE_STATUSES },
        ]
  }, [isPdc])

  const appliedFilters = useMemo(() => {
    const list = []
    if (bankAccount) {
      list.push({
        key: 'bank',
        label: 'Bank Account',
        value: bankAccountOptions?.find((o) => String(o.value) === String(bankAccount))?.label ?? bankAccount,
      })
    }
    filterFieldMeta
      .filter(({ key }) => activeFilters[key] !== '' && activeFilters[key] !== null && activeFilters[key] !== undefined)
      .forEach(({ key, label, options }) => {
        list.push({
          key,
          label,
          value: options.find((o) => String(o.value) === String(activeFilters[key]))?.label ?? activeFilters[key],
        })
      })
    return list
  }, [activeFilters, filterFieldMeta, bankAccount, bankAccountOptions])

  const activeFilterCount = appliedFilters.length

  const handleRemoveFilter = (key) => {
    if (key === 'bank') {
      onBank?.('')
    } else {
      handleFilterChange(key, '')
    }
  }

  const handleClearFilters = useCallback(() => {
    setSearchText('')
    patchUrl({ bank: '', direction: '', status: '', search: '', page: '1' })
  }, [patchUrl, setSearchText])

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={false}
      subName="Accounting"
      title={isPdc ? 'PDC Register' : 'Cheque Register'}
    >
      <div className="px-3 pt-2">
        <FilterContainer
          sticky={false}
          activeFilterCount={activeFilterCount}
          appliedFilters={appliedFilters}
          onRemoveFilter={handleRemoveFilter}
          onClearFilters={handleClearFilters}
        >
          <Row className="g-2 align-items-end">
            <Col md={isPdc ? 4 : 3}>
              <CompanyFilter
                options={companyOptions}
                value={companyId}
                onChange={(e) => onCompany?.(e.target.value)}
                placeholder="Select company..."
              />
            </Col>
            <Col md={isPdc ? 4 : 3}>
              <UniversalSearchableDropdown
                label="Bank Account"
                options={bankAccountOptions}
                value={bankAccount}
                onChange={(e) => onBank?.(e.target.value)}
                placeholder="All bank accounts"
                showIcon={false}
              />
            </Col>
            <Col md={isPdc ? 4 : 3}>
              <UniversalSearchableDropdown
                label="Direction"
                options={DIRECTIONS}
                value={activeFilters.direction || ''}
                onChange={(e) => handleFilterChange('direction', e.target.value)}
                placeholder="All Directions"
                showIcon={false}
              />
            </Col>
            {!isPdc && (
              <Col md={3}>
                <UniversalSearchableDropdown
                  label="Status"
                  options={CHEQUE_STATUSES}
                  value={activeFilters.status || ''}
                  onChange={(e) => handleFilterChange('status', e.target.value)}
                  placeholder="All statuses"
                  showIcon={false}
                />
              </Col>
            )}
          </Row>
          <Row className="mt-2" data-filter-actions="true">
            <Col xs={12} className="d-flex justify-content-end align-items-center gap-2 pb-1">
              <ResetButton
                onClick={handleClearFilters}
                disabled={activeFilterCount === 0}
              />
              <ModelHistoryButton
                show={uiPermissions.canAuditViewModel}
                onClick={recordActions.modelHistoryModal.show}
              />
              {!isPdc && uiPermissions.canCreate && (
                <RichActionDropdown
                  id="new-cheque-dropdown"
                  label="New Cheque"
                  icon="solar:add-circle-broken"
                  variant="primary"
                  toggleAs={AppButton}
                  className="arrow-none"
                  items={[
                    {
                      label: 'Issued (outgoing)',
                      icon: 'solar:arrow-right-down-broken',
                      onClick: () => openCreate('ISSUED'),
                    },
                    {
                      label: 'Received (incoming)',
                      icon: 'solar:arrow-left-down-broken',
                      onClick: () => openCreate('RECEIVED'),
                    }
                  ]}
                />
              )}
            </Col>
          </Row>
        </FilterContainer>
      </div>

      <div className="px-3 pb-3">
        <SmartTableSection
          title={isPdc ? 'PDC Register' : 'Cheques'}
          titleIcon={isPdc ? 'solar:calendar-mark-broken' : 'solar:bill-list-broken'}
          company={companyId}
          data={items}
          columns={columns}
          actions={actions}
          can={tablePermissions}
          pagination={pagination}
          tableLoading={loading}
          searchText={searchText}
          onSearchChange={setSearchText}
          pageSize={pageSize}
          onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
          onPageChange={(p) => patchUrl({ page: String(p) })}
          onRowClick={(r) => setDetailId(r.id)}
          rowClassName="entity-list-row cursor-pointer"
          emptyText={isPdc ? 'No post-dated cheques' : 'No cheques'}
        />
      </div>

      <ChequeModal
        show={showModal || !!editCheque}
        direction={editCheque ? editCheque.direction : createDirection}
        cheque={editCheque}
        companyId={companyId}
        bankAccounts={bankAccounts}
        defaultBankAccount={bankAccount}
        onHide={() => { setShowModal(false); setEditCheque(null) }}
        onSaved={() => { setShowModal(false); setEditCheque(null); fetchData() }}
        showAlert={showAlert}
      />

      <LifecycleActionModal
        action={action}
        onHide={() => setAction(null)}
        onDone={() => { setAction(null); fetchData() }}
        showAlert={showAlert}
        {...CHEQUE_LIFECYCLE_MODAL_PROPS}
      />

      <ChequeDetailModal
        chequeId={detailId}
        onHide={() => setDetailId(null)}
        showAlert={showAlert}
        canPrint={uiPermissions.canPrint}
        onPrint={(cheque) => { setDetailId(null); openPrint(cheque) }}
      />

      <ChequePrintModal
        cheque={printCheque}
        companyId={companyId}
        onHide={() => setPrintCheque(null)}
        onPrinted={() => { setPrintCheque(null); fetchData() }}
        showAlert={showAlert}
      />

      <ChequeReprintModal
        cheque={reprintCheque}
        companyId={companyId}
        onHide={() => setReprintCheque(null)}
        onReprinted={() => { setReprintCheque(null); fetchData() }}
        showAlert={showAlert}
      />

      <DepositChoiceModal
        show={!!depositChoiceCheque}
        cheque={depositChoiceCheque}
        companyId={companyId}
        onHide={() => setDepositChoiceCheque(null)}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}

export default ChequeTableSection
