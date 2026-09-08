'use client'

import { useState, useEffect, useCallback } from 'react'
import { Row, Col } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import ResetButton from '@/components/ui/buttons/ResetButton'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { useDepositSlipTableConfig } from '../hooks/useDepositSlipTableConfig'
import DepositSlipModal from '../modals/DepositSlipModal'
import DepositSlipChequesModal from '../modals/DepositSlipChequesModal'
import { chequeApi } from '../utils/chequeApi'

const DepositSlipTableSection = ({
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
  const searchParams = useSearchParams()

  const [showModal, setShowModal] = useState(false)
  const [chequesSlip, setChequesSlip] = useState(null)

  // ── URL Filters sync ──────────────────────────────────────────────────────
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
  } = useModuleFilters({
    selectedCompany: companyId,
    setSelectedCompany: () => {},
    filterKeys: [],
    defaultPageSize: 20,
    urlCompanyKey: 'company',
  })

  // ── Fetch paginated list ──────────────────────────────────────────────────
  const fetchListFn = useCallback(async (companyUUID, size, pageNum, filters) => {
    const res = await chequeApi.slips.fetch({
      company: companyUUID,
      page: pageNum,
      page_size: size,
      search: filters.search || undefined,
    })
    return res
  }, [])

  const {
    dataList: items,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchDepositSlips,
  } = useFetchList(fetchListFn, {
    errorMessage: 'Failed to fetch deposit slips.',
  })

  useEffect(() => {
    if (companyId) {
      fetchDepositSlips(companyId, pageNo, pageSize, activeFilters)
    }
  }, [companyId, pageNo, pageSize, activeFilters, fetchDepositSlips])

  const fetchData = useCallback(() => {
    if (companyId) {
      fetchDepositSlips(companyId, pageNo, pageSize, activeFilters)
    }
  }, [companyId, pageNo, pageSize, activeFilters, fetchDepositSlips])

  useEffect(() => {
    if (searchParams.get('openDeposit') === 'true') {
      setShowModal(true)
      patchUrl({ openDeposit: '' })
    }
  }, [searchParams, patchUrl])

  useEffect(() => {
    const slipId = searchParams.get('openDepositSlipId')
    if (slipId) {
      ;(async () => {
        try {
          const res = await chequeApi.slips.get(slipId)
          const slipObj = res?.data ?? res
          setChequesSlip(slipObj)
        } catch (e) {
          showAlert?.(`Failed to fetch deposit slip: ${e.message}`, 'danger')
        } finally {
          patchUrl({ openDepositSlipId: '' })
        }
      })()
    }
  }, [searchParams, patchUrl, showAlert])

  // ── Record actions setup ──────────────────────────────────────────────────
  const recordActions = useRecordActions({
    modelName: 'Deposit Slip',
    selectedCompany: companyId,
    urlCompanyKey: 'company',
    historyApiFn: chequeApi.slips.getHistory,
    modelHistoryApiFn: chequeApi.slips.getModelHistory,
  })

  const { columns, actions } = useDepositSlipTableConfig({
    canUpdate: uiPermissions.canUpdate,
    canAuditView: uiPermissions.canAuditView,
    setChequesSlip,
    handleShowRecordHistory: recordActions.recordHistoryModal.show,
  })

  const tablePermissions = {
    view: uiPermissions.canView,
    update: uiPermissions.canUpdate,
    delete: uiPermissions.canDelete,
    auditView: uiPermissions.canAuditView,
    auditViewModel: uiPermissions.canAuditViewModel,
  }

  const handleClearFilters = useCallback(() => {
    setSearchText('')
    patchUrl({ bank: '', search: '', page: '1' })
  }, [patchUrl, setSearchText])

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={false}
      subName="Accounting"
      title="Deposit Slips"
    >
      <div className="px-3 pt-2">
        <FilterContainer
          sticky={false}
          activeFilterCount={bankAccount ? 1 : 0}
          appliedFilters={
            bankAccount
              ? [
                  {
                    key: 'bank',
                    label: 'Bank Account',
                    value: bankAccountOptions?.find((o) => String(o.value) === String(bankAccount))?.label ?? bankAccount,
                  },
                ]
              : []
          }
          onRemoveFilter={() => onBank?.('')}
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
          </Row>
          <Row className="mt-2" data-filter-actions="true">
            <Col xs={12} className="d-flex justify-content-end align-items-center gap-2 pb-1">
              <ResetButton
                onClick={handleClearFilters}
                disabled={!bankAccount}
              />
              <ModelHistoryButton
                show={uiPermissions.canAuditViewModel}
                onClick={recordActions.modelHistoryModal.show}
              />
              {uiPermissions.canCreate && (
                <AppButton
                  pill
                  variant="primary"
                  size="sm"
                  onClick={() => setShowModal(true)}
                  icon="solar:plus-broken"
                >
                  New Deposit Slip
                </AppButton>
              )}
            </Col>
          </Row>
        </FilterContainer>
      </div>

      <div className="px-3 pb-3">
        <SmartTableSection
          title="Deposit Slips"
          titleIcon="solar:bill-check-broken"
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
          onRowClick={(r) => uiPermissions.canUpdate && setChequesSlip(r)}
          rowClassName={uiPermissions.canUpdate ? 'cursor-pointer' : ''}
          emptyText="No deposit slips found."
        />
      </div>

      <DepositSlipModal
        show={showModal}
        companyId={companyId}
        bankAccounts={bankAccounts}
        defaultBankAccount={bankAccount}
        onHide={() => setShowModal(false)}
        onSaved={() => { setShowModal(false); fetchData() }}
        showAlert={showAlert}
      />

      <DepositSlipChequesModal
        slip={chequesSlip}
        companyId={companyId}
        autoSelectChequeId={searchParams.get('autoSelectChequeId')}
        onHide={() => {
          setChequesSlip(null)
          patchUrl({ autoSelectChequeId: '' })
        }}
        onSaved={() => {
          setChequesSlip(null)
          patchUrl({ autoSelectChequeId: '' })
          fetchData()
        }}
        showAlert={showAlert}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}

export default DepositSlipTableSection
