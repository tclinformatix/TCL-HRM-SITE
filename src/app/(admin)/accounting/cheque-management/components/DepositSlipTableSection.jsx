import { useState, useEffect, useCallback } from 'react'
import { Card, CardHeader, CardBody, Row, Col } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import useUrlFilter from '@/hooks/useUrlFilter'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/table/TableView'
import PaginationBar from '@/components/table/PaginationBar'
import TableSearch from '@/components/table/TableSearch'
import { useDepositSlipTableConfig } from '../hooks/useDepositSlipTableConfig'
import DepositSlipModal from '../modals/DepositSlipModal'
import DepositSlipChequesModal from '../modals/DepositSlipChequesModal'
import AppButton from '@/components/ui/AppButton'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import FilterContainer from '@/components/ui/FilterContainer'
import { chequeApi } from '../utils/chequeApi'
import { toArray, parsePagination, EMPTY_PAGINATION } from '../utils/helper'

/** Deposit slips: bundle received cheques for a single bank deposit. */
const DepositSlipTableSection = ({ companyId, bankAccount, bankAccounts, uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const page = Number(searchParams.get('page') || '1')
  const pageSize = Number(searchParams.get('page_size') || '20')
  const searchParam = searchParams.get('search') || ''

  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [searchText, setSearchText] = useState(searchParam)
  const [showModal, setShowModal] = useState(false)
  const [chequesSlip, setChequesSlip] = useState(null)
  const [showModelHistory, setShowModelHistory] = useState(false)
  const [selectedSlipForHistory, setSelectedSlipForHistory] = useState(null)
  const [showRecordHistory, setShowRecordHistory] = useState(false)

  const handleShowRecordHistory = useCallback((slip) => {
    setSelectedSlipForHistory(slip)
    setShowRecordHistory(true)
  }, [])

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

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  const fetchData = useCallback(async () => {
    if (!companyId || companyId === 'undefined' || companyId === 'null') return
    try {
      setLoading(true)
      const res = await chequeApi.slips.fetch({
        company: companyId,
        page,
        page_size: pageSize,
        search: searchParam || undefined,
      })
      setItems(toArray(res?.results ?? res?.data ?? res))
      setPagination(parsePagination(res))
    } catch (e) {
      showAlert(`Failed to load deposit slips: ${e.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, page, pageSize, searchParam]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (uiPermissions.canView) fetchData() }, [fetchData, uiPermissions.canView])

  const filtered = items

  const { columns, actions } = useDepositSlipTableConfig({
    uiPermissions,
    setChequesSlip,
    handleShowRecordHistory,
  })

  return (
    <>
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
        <Card className="border mb-2">
          <CardHeader className="py-2 border-bottom">
            <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
              <small className="text-muted">
                {companyId && !loading && (
                  <>
                    Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                    <span className="fw-semibold text-dark">{pagination.totalPage}</span>
                    {pagination.totalRecords > 0 && (
                      <>
                        {' '}-{' '}
                        <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record
                        {pagination.totalRecords !== 1 ? 's' : ''}
                      </>
                    )}
                  </>
                )}
              </small>

              <TableSearch
                value={searchText}
                onChange={setSearchText}
                placeholder="Search by Slip Number…"
              />
            </div>
          </CardHeader>

          <CardBody className="p-0">
            <TableView
              data={filtered}
              columns={columns}
              actions={actions}
              loading={loading}
              emptyText="No deposit slips found."
              onRowClick={(r) => uiPermissions.canUpdate && setChequesSlip(r)}
              rowClassName={() => uiPermissions.canUpdate ? 'cursor-pointer' : ''}
              srStartsFrom={Number((pagination.currentPage - 1) * pageSize)}
            />

            {!loading && pagination.totalPage > 0 && (
              <div className="p-3 border-top">
                <PaginationBar
                  info={pagination}
                  onPage={(p) => patchUrl({ page: String(p) })}
                  pageSize={pageSize}
                  onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
                  disabled={loading}
                />
              </div>
            )}
          </CardBody>
        </Card>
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
    </>
  )
}

export default DepositSlipTableSection
