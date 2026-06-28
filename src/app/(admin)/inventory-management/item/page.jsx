'use client'

import { Suspense, useState, useEffect, useRef } from 'react'
import { Card, CardBody, Col, Row, Tab, Nav } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import ModuleStateGuard from '@/components/ModuleStateGuard'
import LoadingComponent from '@/components/LoadingComponent'
import useModulePermissions from '@/hooks/useModulePermissions'
import useUrlFilter from '@/hooks/useUrlFilter'
import useTabState from '@/hooks/useTabState'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { itemApi } from './utils/itemApi'
import ItemListTab from './components/ItemListTab'
import ItemAnalyticsTab from './components/ItemAnalyticsTab'

const ItemsPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, can } = useModulePermissions('item', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // Selected company state
  const [selectedCompany, setSelectedCompany] = useState(() => searchParams.get('company') || '')

  // Utils fetch for initial mount and companies list
  const {
    initLoading,
    companies = [],
  } = useModuleUtils(
    itemApi.getUtils,
    {
      companies: [],
    },
    { companyId: selectedCompany, setCompanyId: setSelectedCompany }
  )

  // Tab State (list, analytics)
  const [activeTab, setActiveTab] = useTabState('tab', 'list')

  // Clear tab-specific filters when the active tab changes (except company/tab)
  const lastTabRef = useRef(activeTab)
  useEffect(() => {
    if (lastTabRef.current !== activeTab) {
      lastTabRef.current = activeTab
      patchUrl({}, ['category_id', 'sub_category_id', 'is_active', 'is_stock_item', 'is_service', 'is_producible', 'is_tool', 'search', 'page', 'page_size'])
    }
  }, [activeTab, patchUrl])

  // Sync selectedCompany state back to URL query parameter if not in sync
  useEffect(() => {
    const urlCompanyId = searchParams.get('company')
    if (urlCompanyId !== selectedCompany && selectedCompany) {
      patchUrl('company', selectedCompany)
    }
  }, [selectedCompany, searchParams, patchUrl])

  const companyOptions = useOpt(companies, 'id', 'company_name')

  const handleCompanyChange = (value) => {
    setSelectedCompany(value)
    patchUrl({ company: value }, ['page', 'page_size', 'category_id', 'sub_category_id', 'is_active', 'is_stock_item', 'is_service', 'is_producible', 'is_tool', 'search'])
  }

  return (
    <PageAccessGuard featureName="item" requiredAction="view">
      <ModuleStateGuard
        initLoading={permissionsLoading || initLoading}
        subName="Inventory Management"
        title="Items"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Items" />
        <Row>
          <Col xl={12}>
            <Card>
              <CardBody className="p-0">
                <Tab.Container activeKey={activeTab} onSelect={(k) => setActiveTab(k || 'list')}>
                  <div className="border-bottom px-3 pt-2">
                    <Nav variant="tabs" className="border-bottom-0">
                      <Nav.Item>
                        <Nav.Link eventKey="list" className="d-inline-flex align-items-center gap-1">
                          <IconifyIcon icon="solar:bill-list-broken" /> Items List
                        </Nav.Link>
                      </Nav.Item>
                      <Nav.Item>
                        <Nav.Link eventKey="analytics" className="d-inline-flex align-items-center gap-1">
                          <IconifyIcon icon="solar:chart-square-broken" /> Item Analytics
                        </Nav.Link>
                      </Nav.Item>
                    </Nav>
                  </div>

                  <Tab.Content>
                    <Tab.Pane eventKey="list" mountOnEnter unmountOnExit>
                      <Suspense fallback={<LoadingComponent subName="Inventory" title="Items List" message="Loading..." />}>
                        <ItemListTab
                          companyId={selectedCompany}
                          companyOptions={companyOptions}
                          onCompanyChange={handleCompanyChange}
                          can={can}
                        />
                      </Suspense>
                    </Tab.Pane>

                    <Tab.Pane eventKey="analytics" mountOnEnter unmountOnExit>
                      <Suspense fallback={<LoadingComponent subName="Inventory" title="Item Analytics" message="Loading..." />}>
                        <ItemAnalyticsTab
                          companyId={selectedCompany}
                          companyOptions={companyOptions}
                          onCompanyChange={handleCompanyChange}
                        />
                      </Suspense>
                    </Tab.Pane>
                  </Tab.Content>
                </Tab.Container>
              </CardBody>
            </Card>
          </Col>
        </Row>
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default ItemsPage
