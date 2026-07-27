'use client'

import { useEffect, useMemo, useState } from 'react'
import { Card, CardBody, Nav, Tab } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import PageTitle from '@/components/ui/PageTitle'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useModulePermissions from '@/hooks/useModulePermissions'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { inventoryReportApi } from './utils/inventoryReportApi'
import StockLedgerReport from './components/StockLedgerReport'
import ValuationReport from './components/ValuationReport'
import GLReconciliationReport from './components/GLReconciliationReport'

const InventoryReportsPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const { loading: permissionsLoading } = useModulePermissions('inventory-reports', ['view', 'export'])

  const [apiError, setApiError] = useState(null)
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState(searchParams.get('company') || '')
  const [initLoading, setInitLoading] = useState(true)
  const [tab, setTab] = useState('ledger')

  useEffect(() => {
    ;(async () => {
      try {
        const list = await inventoryReportApi.getCompanies()
        setCompanies(list)
        const urlCompany = searchParams.get('company')
        let target = urlCompany
        if (!target || !list.some((c) => String(c.id) === String(target))) {
          target = list[0]?.id != null ? String(list[0].id) : ''
        }
        if (target) {
          setCompany(target)
          if (!urlCompany) patchUrl({ company: target })
        }
      } catch (err) {
        if (err.status === 404 || err.status === 500) setApiError(err)
        else showToast(err.message || 'Failed to load companies.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleCompanyChange = (id) => {
    setCompany(id)
    patchUrl({ company: id })
  }

  const companyOptions = useOpt(companies, 'id', 'company_name')

  const tabs = useMemo(() => [
    { key: 'ledger', label: 'Stock Ledger', icon: 'solar:clipboard-list-broken', Comp: StockLedgerReport },
    { key: 'valuation', label: 'Valuation', icon: 'solar:chart-square-broken', Comp: ValuationReport },
    { key: 'gl-recon', label: 'GL Reconciliation', icon: 'solar:wallet-money-broken', Comp: GLReconciliationReport },
  ], [])

  return (
    <PageAccessGuard featureName="inventory-reports" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Inventory Management"
        title="Inventory Reports"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Inventory Reports" />
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet" />

        <Card>
          <CardBody className="p-0">
            <Tab.Container activeKey={tab} onSelect={(k) => setTab(k || 'ledger')}>
              <div className="border-bottom px-3 pt-3">
                <Nav variant="tabs" className="border-0">
                  {tabs.map((t) => (
                    <Nav.Item key={t.key}>
                      <Nav.Link eventKey={t.key} className="d-flex align-items-center gap-1 fw-semibold">
                        <IconifyIcon icon={t.icon} className="fs-16" /> {t.label}
                      </Nav.Link>
                    </Nav.Item>
                  ))}
                </Nav>
              </div>
              <Tab.Content>
                {tabs.map((t) => (
                  <Tab.Pane key={t.key} eventKey={t.key}>
                    <t.Comp companyId={company} companyOptions={companyOptions} onCompanyChange={handleCompanyChange} />
                  </Tab.Pane>
                ))}
              </Tab.Content>
            </Tab.Container>
          </CardBody>
        </Card>
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default InventoryReportsPage
