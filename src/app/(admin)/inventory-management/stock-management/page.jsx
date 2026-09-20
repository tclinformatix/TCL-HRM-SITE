'use client'

import { Suspense, useMemo, useState, useEffect, useCallback, useRef } from 'react'
import { Card, CardBody, Col, Row, Tab, Nav } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useModulePermissions from '@/hooks/useModulePermissions'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import useTabState from '@/hooks/useTabState'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import BackButton from '@/components/ui/BackButton'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { showToast } from '@/utils/toast'

import { stockManagementApi } from './utils/stock-managementApi'
import StockBalanceTab from './components/StockBalanceTab'
import StockLedgerTab from './components/StockLedgerTab'
import StockAnalyticsTab from './components/StockAnalyticsTab'

const StockManagementPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const [companies, setCompanies] = useState([])
  const [selectedCompany, setSelectedCompany] = useState(() => searchParams.get('company') || '')
  const [initLoading, setInitLoading] = useState(true)

  // Permissions guard for each tab
  const { loading: balancePermLoading, can: canBalance } = useModulePermissions('warehouse-stock-balance', ['view'])
  const { loading: ledgerPermLoading, can: canLedger } = useModulePermissions('inventory-stock-ledger', ['view'])
  const { loading: analyticsPermLoading, can: canAnalytics } = useModulePermissions('stock-analytics', ['view'])

  const permissionsLoading = balancePermLoading || ledgerPermLoading || analyticsPermLoading

  const uiPermissions = useMemo(() => {
    return {
      balance: {
        canView: canBalance.view,
      },
      ledger: {
        canView: canLedger.view,
      },
      analytics: {
        canView: canAnalytics.view,
      },
    }
  }, [canBalance, canLedger, canAnalytics])

  const firstAuthorizedTab = useMemo(() => {
    if (uiPermissions.balance.canView) return 'balance'
    if (uiPermissions.ledger.canView) return 'ledger'
    if (uiPermissions.analytics.canView) return 'analytics'
    return 'balance'
  }, [uiPermissions])

  // Tab State
  const [activeTab, setActiveTab] = useTabState('tab', firstAuthorizedTab)
  const [lastValidTab, setLastValidTab] = useState('')

  useEffect(() => {
    if (activeTab && uiPermissions[activeTab]?.canView) {
      setLastValidTab(activeTab)
    }
  }, [activeTab, uiPermissions])

  // Sync searchParams -> state (company)
  useEffect(() => {
    const urlCompanyId = searchParams.get('company')
    if (urlCompanyId && urlCompanyId !== selectedCompany) {
      setSelectedCompany(urlCompanyId)
    }
  }, [searchParams, selectedCompany])

  // Sync state -> searchParams (company)
  useEffect(() => {
    const urlCompanyId = searchParams.get('company')
    if (urlCompanyId !== selectedCompany) {
      if (selectedCompany) {
        patchUrl('company', selectedCompany)
      } else {
        patchUrl({}, ['company'])
      }
    }
  }, [selectedCompany, searchParams, patchUrl])

  // Fetch initial company list using generic utils endpoint
  useEffect(() => {
    ; (async () => {
      try {
        // Fetch analytics utils as a fallback for generic companies lookup
        const data = await stockManagementApi.getAnalyticsUtils()
        const list = data.comapanies || data.companies || []
        setCompanies(list)

        // Auto select first company if no company is selected
        const current = searchParams.get('company')
        if (current && list.some((c) => String(c.id) === String(current))) {
          setSelectedCompany(current)
        } else if (list.length > 0) {
          setSelectedCompany(String(list[0].id))
        }
      } catch (err) {
        showToast(err.message || 'Failed to load companies', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const companyOptions = useOpt(companies, 'id', 'company_name')

  const handleCompanyChange = (value) => {
    setSelectedCompany(value)
    patchUrl({ company: value }, ['page', 'page_size', 'item', 'warehouse', 'stock_status', 'has_stock', 'movement_type', 'date_from', 'date_to', 'grn', 'is_reversal', 'search'])
  }

  const handleItemSelectFromBalance = (selected) => {
    const updates = { tab: 'ledger', page: '1' }

    if (typeof selected === 'object' && selected !== null) {
      const itemId = selected.item || selected.item_id
      const warehouseId = selected.warehouse || selected.warehouse_id
      const stockStatus = selected.stock_status

      if (itemId) updates.item = String(itemId)
      if (warehouseId) updates.warehouse = String(warehouseId)
      if (stockStatus) updates.stock_status = String(stockStatus)
    } else if (selected) {
      updates.item = String(selected)
    }

    patchUrl(updates, ['search', 'movement_type', 'grn', 'date_from', 'date_to', 'is_reversal'])
  }

  const handleInvestigateFromAnalytics = () => {
    patchUrl({ tab: 'ledger', page: '1' }, ['item', 'warehouse', 'stock_status', 'movement_type', 'grn', 'date_from', 'date_to', 'is_reversal', 'search'])
  }

  const showAlert = useCallback((message, type = 'success') => {
    showToast(message, type)
  }, [])

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Inventory Management"
        title="Stock Management"
        message="Checking permissions…"
      />
    )
  }

  const hasAnyView = uiPermissions.balance.canView || uiPermissions.ledger.canView || uiPermissions.analytics.canView

  if (!hasAnyView) {
    return <AccessDeniedView featureName="Stock Management" card />
  }

  return (
    <>
      <PageTitle title="Stock Management" />

      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <Tab.Container activeKey={activeTab} onSelect={(k) => setActiveTab(k || firstAuthorizedTab)}>
                {activeTab !== 'balance' && uiPermissions.balance.canView && (
                  <div className="px-3 pt-3">
                    <BackButton onClick={() => setActiveTab('balance')} text="Back to Stock Balance" />
                  </div>
                )}

                <div className="border-bottom px-3 pt-2">
                  <Nav variant="tabs" className="border-bottom-0">
                    {uiPermissions.balance.canView && (
                      <Nav.Item>
                        <Nav.Link eventKey="balance" className="d-inline-flex align-items-center gap-1">
                          <IconifyIcon icon="solar:box-broken" /> Warehouse Stock Balance
                        </Nav.Link>
                      </Nav.Item>
                    )}
                    {uiPermissions.ledger.canView && (
                      <Nav.Item>
                        <Nav.Link eventKey="ledger" className="d-inline-flex align-items-center gap-1">
                          <IconifyIcon icon="solar:bill-list-broken" /> Inventory Stock Ledger
                        </Nav.Link>
                      </Nav.Item>
                    )}
                    {uiPermissions.analytics.canView && (
                      <Nav.Item>
                        <Nav.Link eventKey="analytics" className="d-inline-flex align-items-center gap-1">
                          <IconifyIcon icon="solar:chart-square-broken" /> Stock Analytics
                        </Nav.Link>
                      </Nav.Item>
                    )}
                  </Nav>
                </div>

                <Tab.Content>
                  <Tab.Pane eventKey="balance" mountOnEnter unmountOnExit>
                    {uiPermissions.balance.canView ? (
                      <Suspense fallback={<LoadingComponent subName="Inventory" title="Stock Balance" message="Loading..." />}>
                        <StockBalanceTab
                          companyId={selectedCompany}
                          companyOptions={companyOptions}
                          onCompanyChange={handleCompanyChange}
                          showAlert={showAlert}
                          onItemSelect={handleItemSelectFromBalance}
                        />
                      </Suspense>
                    ) : (
                      <AccessDeniedView tabName="Warehouse Stock Balance" onBack={() => setActiveTab(lastValidTab || firstAuthorizedTab)} />
                    )}
                  </Tab.Pane>

                  <Tab.Pane eventKey="ledger" mountOnEnter unmountOnExit>
                    {uiPermissions.ledger.canView ? (
                      <Suspense fallback={<LoadingComponent subName="Inventory" title="Stock Ledger" message="Loading..." />}>
                        <StockLedgerTab
                          companyId={selectedCompany}
                          companyOptions={companyOptions}
                          onCompanyChange={handleCompanyChange}
                          showAlert={showAlert}
                        />
                      </Suspense>
                    ) : (
                      <AccessDeniedView tabName="Inventory Stock Ledger" onBack={() => setActiveTab(lastValidTab || firstAuthorizedTab)} />
                    )}
                  </Tab.Pane>

                  <Tab.Pane eventKey="analytics" mountOnEnter unmountOnExit>
                    {uiPermissions.analytics.canView ? (
                      <Suspense fallback={<LoadingComponent subName="Inventory" title="Stock Analytics" message="Loading..." />}>
                        <StockAnalyticsTab
                          companyId={selectedCompany}
                          companyOptions={companyOptions}
                          onCompanyChange={handleCompanyChange}
                          showAlert={showAlert}
                          onInvestigate={handleInvestigateFromAnalytics}
                        />
                      </Suspense>
                    ) : (
                      <AccessDeniedView tabName="Stock Analytics" onBack={() => setActiveTab(lastValidTab || firstAuthorizedTab)} />
                    )}
                  </Tab.Pane>
                </Tab.Content>
              </Tab.Container>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
  )
}

export default StockManagementPage
