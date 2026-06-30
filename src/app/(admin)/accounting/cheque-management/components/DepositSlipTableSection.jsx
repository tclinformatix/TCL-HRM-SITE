'use client'

import { useState, useEffect, useCallback } from 'react'
import { Row, Col } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useDepositSlipTableConfig } from '../hooks/useDepositSlipTableConfig'
import DepositSlipModal from '../modals/DepositSlipModal'
import DepositSlipChequesModal from '../modals/DepositSlipChequesModal'
import AppButton from '@/components/ui/AppButton'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import FilterContainer from '@/components/ui/FilterContainer'
import { chequeApi } from '../utils/chequeApi'

const DepositSlipTableSection = ({ companyId, bankAccount, bankAccounts, uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()

  const [showModal, setShowModal] = useState(false)
  const [chequesSlip, setChequesSlip] = useState(null)
  const [showModelHistory, setShowModelHistory] = useState(false)
  const [selectedSlipForHistory, setSelectedSlipForHistory] = useState(null)
  const [showRecordHistory, setShowRecordHistory] = useState(false)

  const handleShowRecordHistory = useCallback((slip) => {
    setSelectedSlipForHistory(slip)
    setShowRecordHistory(true)
  }, [])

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

  const { columns, actions } = useDepositSlipTableConfig({
    uiPermissions,
    setChequesSlip,
    handleShowRecordHistory,
  })

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={false}
      subName="Accounting"
      title="Deposit Slips"
    >
      <div className="px-3 pt-3">
        <FilterContainer activeFilterCount={0}>
          <Row className="mt-2">
            <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
              {uiPermissions.canCreate && (
                <AppButton
                  variant="primary"
                  size="sm"
                  style={{ height: 38 }}
                  onClick={() => setShowModal(true)}
                  className="d-inline-flex align-items-center gap-1"
                >
                  <IconifyIcon icon="solar:plus-broken" /> New Deposit Slip
                </AppButton>
              )}
              <ModelHistoryButton
                show={uiPermissions.canAuditViewModel}
                onClick={() => setShowModelHistory(true)}
              />
            </Col>
          </Row>
        </FilterContainer>
      </div>

      <div className="px-3 pb-3">
        <SmartTableSection
          title="Deposit Slips"
          titleIcon="solar:bill-check-broken"
          titleBadge={pagination.totalRecords}
          company={companyId}
          data={items}
          columns={columns}
          actions={actions}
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

      <HistoryViewModal
        show={showModelHistory}
        fetchData={() => chequeApi.slips.getModelHistory()}
        onHide={() => setShowModelHistory(false)}
        modelName="Deposit Slip"
      />

      <RecordHistoryModal
        show={showRecordHistory}
        fetchData={() => chequeApi.slips.getHistory(selectedSlipForHistory?.id)}
        onHide={() => {
          setShowRecordHistory(false)
          setSelectedSlipForHistory(null)
        }}
        modelName="Deposit Slip"
      />
    </ModuleStateGuard>
  )
}

export default DepositSlipTableSection
