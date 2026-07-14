'use client'

import { useState } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import PageTitle from '@/components/ui/PageTitle'
import CardTabs from '@/components/ui/CardTabs'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useTabState from '@/hooks/useTabState'
import useModulePermissions from '@/hooks/useModulePermissions'
import useOpt from '@/hooks/useOpt'
import useModuleUtils from '@/hooks/useModuleUtils'
import useUrlFilter from '@/hooks/useUrlFilter'
import useUrlParamSync from '@/hooks/useUrlParamSync'

import { planningCommonApi } from '../_shared/planningApi'
import HierarchyTab from './_features/hierarchy/HierarchyTab'
import GoalsTab from './_features/goals/GoalsTab'
import BusinessUnitsTab from './_features/business-units/BusinessUnitsTab'
import CategoriesTab from './_features/categories/CategoriesTab'
import TemplatesTab from './_features/templates/TemplatesTab'

const SUB_TABS = [
  {
 eventKey: 'hierarchy',
label: 'Hierarchy',
icon: 'solar:siderbar-broken' 
},
  {
 eventKey: 'goals',
label: 'Strategic Goals',
icon: 'solar:target-broken' 
},
  {
 eventKey: 'business-units',
label: 'Business Units',
icon: 'solar:buildings-3-broken' 
},
  {
 eventKey: 'categories',
label: 'Categories',
icon: 'solar:widget-broken' 
},
  {
 eventKey: 'templates',
label: 'Templates',
icon: 'solar:copy-broken' 
},
]

const StructurePage = () => {
  const [activeTab, setActiveTab] = useTabState('tab', 'hierarchy')

  // Page permissions check
  const { loading: permissionsLoading } = useModulePermissions('planning-portfolio', ['view'])

  // Company selection state
  const [company, setCompany] = useState('')

  // Company utilities using hook
  const {
    initLoading,
    companies = [],
  } = useModuleUtils(
    planningCommonApi.getUtils,
    {
      companies: [],
    },
    {
      urlKey: 'company_id',
      companyId: company,
      setCompanyId: setCompany,
    }
  )

  const patchUrl = useUrlFilter()

  // Sync state with URL and get change handler
  useUrlParamSync(company, setCompany, patchUrl, 'company_id')

  const handleCompanyChange = (value) => {
    setCompany(value)
    patchUrl({ company_id: value }, ['search', 'page'])
  }

  const companyOptions = useOpt(companies, 'id', 'company_name')

  return (
    <PageAccessGuard featureName="planning-portfolio" requiredAction="view">
      <ModuleStateGuard
        initLoading={permissionsLoading || initLoading}
        subName="Planning & Forecasting"
        title="Structure"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Portfolios & Programs" />

        <FilterContainer collapsible={false}>
          <Row className="g-2 align-items-center">
            <Col xs={12} sm={6} md={4} lg={3}>
              <UniversalSearchableDropdown
                options={companyOptions}
                value={company}
                onChange={(e) => handleCompanyChange(e.target.value)}
                placeholder="Select Company"
                label="Company"
                showIcon={false}
                required
                isClearable={false}
                compact
              />
            </Col>
          </Row>
        </FilterContainer>

        <Card className="border">
          <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
          <CardBody>
            {activeTab === 'hierarchy' && <HierarchyTab companyId={company} />}
            {activeTab === 'goals' && <GoalsTab companyId={company} />}
            {activeTab === 'business-units' && <BusinessUnitsTab companyId={company} />}
            {activeTab === 'categories' && <CategoriesTab companyId={company} />}
            {activeTab === 'templates' && <TemplatesTab companyId={company} />}
          </CardBody>
        </Card>
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default StructurePage
