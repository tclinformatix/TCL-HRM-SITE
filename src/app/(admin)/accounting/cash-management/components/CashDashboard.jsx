'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { Row, Col, Card } from 'react-bootstrap'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import { EMPTY_PAGINATION, DEFAULT_PAGE_SIZE } from '@/utils/pagination'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'
import CashFilterSection from './CashFilterSection'
import CashTableSection from './CashTableSection'
import { useTableConfig } from '../hooks/useTableConfig'
import RestrictCashModal from '../modals/RestrictCashModal'
import { cashApi } from '../utils/cashApi'

const StatCard = ({ icon, label, value, variant = 'primary' }) => {
  const borderStyles = {
    primary: 'var(--bs-primary)',
    warning: 'var(--bs-warning)',
    info: 'var(--bs-info)',
    success: 'var(--bs-success)',
  }
  const color = borderStyles[variant] || borderStyles.primary

  return (
    <Col md={3} sm={6}>
      <Card
        className="mb-3 shadow-sm"
        style={{
          border: 'none',
          borderLeft: `4px solid ${color}`,
          borderRadius: '8px',
          transition: 'all 0.3s ease-in-out',
          cursor: 'default',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'translateY(-3px)'
          e.currentTarget.style.boxShadow = '0 8px 16px rgba(0, 0, 0, 0.08)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'translateY(0)'
          e.currentTarget.style.boxShadow = '0 2px 4px rgba(0, 0, 0, 0.04)'
        }}
      >
        <Card.Body className="d-flex align-items-center justify-content-between p-3">
          <div className="d-flex align-items-center gap-3">
            <div
              className={`d-flex align-items-center justify-content-center rounded-circle bg-${variant}-subtle text-${variant}`}
              style={{
                width: '46px',
                height: '46px',
              }}
            >
              <IconifyIcon icon={icon} className="fs-22" />
            </div>
            <div>
              <div className="text-uppercase text-muted" style={{ fontSize: '10px', letterSpacing: '1px', fontWeight: '600' }}>
                {label}
              </div>
              <h4 className="mb-0 mt-1 fw-bold text-dark" style={{ letterSpacing: '-0.5px' }}>
                {formatAmount(value)}
              </h4>
            </div>
          </div>
        </Card.Body>
      </Card>
    </Col>
  )
}

/** Cash position dashboard: totals, per-account breakdown, restricted-cash control. */
const CashDashboard = ({ uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const page = Number(searchParams.get('page') || '1')
  const pageSize = Number(searchParams.get('page_size') || String(DEFAULT_PAGE_SIZE))
  const companyId = searchParams.get('company_id') || searchParams.get('company') || ''

  const [companies, setCompanies] = useState([])
  const [initLoading, setInitLoading] = useState(true)
  const [items, setItems] = useState([])
  const [totals, setTotals] = useState({})
  const [loading, setLoading] = useState(true)
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)

  const [showRestrict, setShowRestrict] = useState(false)
  const [bankAccounts, setBankAccounts] = useState([])

  // Audit history states
  const [showModelHistory, setShowModelHistory] = useState(false)
  const [showRecordHistory, setShowRecordHistory] = useState(false)
  const [selectedRecordForHistory, setSelectedRecordForHistory] = useState(null)

  const toArray = (v) => (Array.isArray(v) ? v : [])

  const handleShowRecordHistory = useCallback((r) => {
    setSelectedRecordForHistory(r)
    setShowRecordHistory(true)
  }, [])

  const fetchData = useCallback(async () => {
    if (!companyId) return
    try {
      setLoading(true)
      const res = await cashApi.companyPosition({
        company_id: companyId,
        page,
        page_size: pageSize,
      })
      setItems(toArray(res.results))
      setTotals(res.totals || {})
      setPagination({
        currentPage: res.pagination?.current_page || 1,
        totalPage: res.pagination?.total_pages || 1,
        previousPage: res.pagination?.previous_page || null,
        nextPage: res.pagination?.next_page || null,
        totalRecords: res.pagination?.total_count || 0,
      })
    } catch (e) {
      showAlert(`Failed to load cash position: ${e.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, page, pageSize, showAlert])

  useEffect(() => {
    if (uiPermissions.canView && companyId) {
      fetchData()
    }
  }, [fetchData, uiPermissions.canView, companyId])

  // Initial load: fetch companies list
  useEffect(() => {
    ;(async () => {
      try {
        setInitLoading(true)
        const data = await cashApi.utils()
        const list = toArray(data?.companies)
        setCompanies(list)

        const current = searchParams.get('company_id') || searchParams.get('company')
        if (!current || !list.some((c) => String(c.id) === String(current))) {
          if (list[0]?.id) {
            patchUrl({ company_id: String(list[0].id) })
          }
        }
      } catch (e) {
        showAlert(e.message, 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch bank accounts when companyId changes for the Restrict Cash modal
  useEffect(() => {
    if (!companyId) return
    ;(async () => {
      try {
        const data = await cashApi.utils(companyId)
        setBankAccounts(toArray(data?.bank_accounts))
      } catch (e) {
        showAlert(`Failed to load bank accounts: ${e.message}`, 'danger')
      }
    })()
  }, [companyId]) // eslint-disable-line react-hooks/exhaustive-deps

  const companyOptions = useOpt(companies, 'id', 'company_name')

  const handleCompanyChange = useCallback(
    (id) => {
      patchUrl({ company_id: id, page: '1' })
    },
    [patchUrl],
  )

  const handleClearFilters = useCallback(() => {
    patchUrl({ page: '1' })
  }, [patchUrl])

  const { columns, actions } = useTableConfig({
    uiPermissions,
    onHistory: handleShowRecordHistory,
  })

  // Enrich items with bank names fetched from the utils endpoint
  const enrichedItems = useMemo(() => {
    return items.map((item) => {
      const details = bankAccounts.find((b) => String(b.id) === String(item.bank_account)) || {}
      return {
        ...item,
        bank_name: details.bank_name || '',
        branch_name: details.branch_name || '',
        account_name: details.account_name || '',
      }
    })
  }, [items, bankAccounts])

  if (initLoading) return <LoadingComponent subName="Accounting" title="Cash Management" message="Loading companies…" />

  return (
    <div className="p-3">
      <CashFilterSection
        companyId={companyId}
        onCompanyChange={handleCompanyChange}
        companyOptions={companyOptions}
        uiPermissions={uiPermissions}
        onRestrictClick={() => setShowRestrict(true)}
        onClearClick={handleClearFilters}
        onHistoryClick={() => setShowModelHistory(true)}
      />

      {!loading && companyId && (
        <Row className="mt-3">
          <StatCard icon="solar:wallet-money-broken" label="GL Balance" value={totals.gl_balance} variant="primary" />
          <StatCard icon="solar:lock-keyhole-broken" label="Restricted" value={totals.restricted} variant="warning" />
          <StatCard icon="solar:bill-list-broken" label="Outstanding Cheques" value={totals.outstanding_cheques} variant="info" />
          <StatCard icon="solar:hand-money-broken" label="Available" value={totals.available} variant="success" />
        </Row>
      )}

      <CashTableSection
        data={enrichedItems}
        columns={columns}
        actions={actions}
        loading={loading}
        pagination={pagination}
        pageSize={pageSize}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
        companyId={companyId}
      />

      <RestrictCashModal
        show={showRestrict}
        bankAccounts={bankAccounts}
        onHide={() => setShowRestrict(false)}
        onSaved={() => {
          setShowRestrict(false)
          fetchData()
        }}
        showAlert={showAlert}
      />

      <RecordHistoryModal
        show={showRecordHistory}
        fetchData={() => cashApi.getHistory(selectedRecordForHistory?.bank_account)}
        onHide={() => {
          setShowRecordHistory(false)
          setSelectedRecordForHistory(null)
        }}
        modelName="Cash Management"
      />

      <HistoryViewModal
        show={showModelHistory}
        fetchData={() => cashApi.getModelHistory()}
        onHide={() => setShowModelHistory(false)}
        modelName="Cash Management"
      />
    </div>
  )
}

export default CashDashboard
