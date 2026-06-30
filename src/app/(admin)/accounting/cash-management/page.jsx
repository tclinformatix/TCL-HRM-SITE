'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row, Card } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'

import { useModulePermissions } from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'

import { cashApi } from './utils/cashApi'
import CashFilterSection from './components/CashFilterSection'
import { useTableConfig } from './hooks/useTableConfig'
import SmartTableSection from '@/components/table/SmartTableSection'
import RestrictCashModal from './modals/RestrictCashModal'

const FEATURE_NAME = 'cash-management'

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
        className="mb-3 shadow-sm border-0 animate__animated animate__fadeIn"
        style={{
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

const CashManagementPage = () => {
  // 1. Permissions
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // 2. Utils Loader
  const [company, setCompany] = useState('')

  const fetchCashUtils = useCallback(async (companyId) => {
    const data = await cashApi.utils()
    if (data && Array.isArray(data.companies)) {
      data.companies = data.companies.flat()
    }
    
    let bankAccountsList = []
    if (companyId) {
      try {
        const detailData = await cashApi.utils(companyId)
        bankAccountsList = Array.isArray(detailData.bank_accounts) ? detailData.bank_accounts : []
      } catch (err) {
        // ignore
      }
    }
    
    return {
      companies: data.companies || [],
      bank_accounts: bankAccountsList,
    }
  }, [])

  const {
    initLoading,
    companies = [],
    bank_accounts: bankAccounts = [],
  } = useModuleUtils(
    fetchCashUtils,
    {
      companies: [],
      bank_accounts: { default: [], deps: [company] },
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company',
      errorMessage: 'Failed to load Cash options',
    }
  )

  // Options mapping
  const companyOptions = useOpt(companies, 'id', 'company_name')

  // 3. Filters setup
  const {
    pageNo,
    pageSize,
    patchUrl,
    activeFilters,
    handleClearFilters,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: [],
    defaultPageSize: 20,
    urlCompanyKey: 'company',
  })

  // 4. Fetch Paginated List
  const [totals, setTotals] = useState({})

  const fetchCashPosition = useCallback(async (companyId, size, pageNum) => {
    const res = await cashApi.companyPosition({
      company_id: companyId,
      page: pageNum,
      page_size: size,
    })
    setTotals(res.totals || {})
    return res
  }, [])

  const {
    dataList: itemsList,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchItems,
  } = useFetchList(fetchCashPosition, {
    errorMessage: 'Failed to fetch cash position.',
    mapPagination: (data) => ({
      currentPage: data?.pagination?.current_page || 1,
      totalPage: data?.pagination?.total_pages || 1,
      previousPage: data?.pagination?.previous_page || null,
      nextPage: data?.pagination?.next_page || null,
      totalRecords: data?.pagination?.total_count || 0,
    })
  })

  useEffect(() => {
    if (company && !initLoading) {
      fetchItems(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchItems, initLoading])

  // Modals & Record Actions Setup
  const [showRestrict, setShowRestrict] = useState(false)

  const recordActions = useRecordActions({
    modelName: 'Cash Management',
    selectedCompany: company,
    urlCompanyKey: 'company',
    historyApiFn: cashApi.getHistory,
    modelHistoryApiFn: cashApi.getModelHistory,
    recordLabel: (row) => row?.bank_name || 'Cash Account',
  })

  const { columns, actions } = useTableConfig({
    can,
    onHistory: (r) => {
      const recordWithBankAccountId = { ...r, id: r.bank_account }
      recordActions.setSelectedRecord(recordWithBankAccountId)
      recordActions.recordHistoryModal.show()
    },
  })

  // Enrich items with bank names fetched from the utils endpoint
  const enrichedItems = useMemo(() => {
    return itemsList.map((item) => {
      const details = bankAccounts.find((b) => String(b.id) === String(item.bank_account)) || {}
      return {
        ...item,
        bank_name: details.bank_name || '',
        branch_name: details.branch_name || '',
        account_name: details.account_name || '',
      }
    })
  }, [itemsList, bankAccounts])

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Accounting"
        title="Cash Management"
      >
        <PageTitle title="Cash Management" />

        <Row>
          <Col xl={12}>
            <CashFilterSection
              companyId={company}
              onCompanyChange={handleCompanyChange}
              companyOptions={companyOptions}
              can={can}
              onRestrictClick={() => setShowRestrict(true)}
              onClearClick={handleClearFilters}
              onHistoryClick={recordActions.modelHistoryModal.show}
            />

            {!tableLoading && company && (
              <Row className="mt-3">
                <StatCard icon="solar:wallet-money-broken" label="GL Balance" value={totals.gl_balance} variant="primary" />
                <StatCard icon="solar:lock-keyhole-broken" label="Restricted" value={totals.restricted} variant="warning" />
                <StatCard icon="solar:bill-list-broken" label="Outstanding Cheques" value={totals.outstanding_cheques} variant="info" />
                <StatCard icon="solar:hand-money-broken" label="Available" value={totals.available} variant="success" />
              </Row>
            )}

            <SmartTableSection
              title="Cash Position"
              titleIcon="solar:wallet-money-broken"
              titleBadge={pagination.totalRecords}
              company={company}
              data={enrichedItems}
              columns={columns}
              actions={actions}
              pagination={pagination}
              tableLoading={tableLoading}
              pageSize={pageSize}
              onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              emptyText="No Cash Positions Found."
              selectCompanyText="Select A Company To Load Cash Positions."
            />
          </Col>
        </Row>

        <RestrictCashModal
          show={showRestrict}
          bankAccounts={bankAccounts}
          onHide={() => setShowRestrict(false)}
          onSaved={() => {
            setShowRestrict(false)
            fetchItems(company, pageNo, pageSize, activeFilters)
          }}
          showAlert={(msg, type) => showToast(msg, type)}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default CashManagementPage
