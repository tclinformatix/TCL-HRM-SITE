'use client'

import { useEffect, useMemo } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import PageTitle from '@/components/ui/PageTitle'
import CardTabs from '@/components/ui/CardTabs'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import CompanyFilter from '@/components/ui/CompanyFilter'
import useTabState from '@/hooks/useTabState'
import useModulePermissions from '@/hooks/useModulePermissions'
import useUrlFilter from '@/hooks/useUrlFilter'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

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

// Derived, not repeated: an unknown tab in the URL falls back to the
// default instead of rendering an empty card with nothing selected.
const SUB_TABS_KEYS = SUB_TABS.map((t) => t.eventKey)

const StructurePage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const [activeTab, setActiveTab] = useTabState('tab', 'hierarchy', { validTabs: SUB_TABS_KEYS })

  // Page permissions check
  const { loading: permissionsLoading } = useModulePermissions('planning-portfolio', ['view'])

  // Company selection state
  const dropdownConfig = useMemo(
    () => ({
      company: {
        apiKey: 'static',
        responseKey: 'companies',
        queryParamKey: 'company_id',
        label: 'Company',
        valueKey: 'id',
        labelKey: 'company_name',
      },
    }),
    []
  )

  const {
    options: dropdownOptions,
    loading: dropdownsLoading,
    handleFilterChange,
  } = useDependencyDropdowns(planningCommonApi.getUtils, dropdownConfig)

  const companyOptions = dropdownOptions.company || []
  const urlCompany = searchParams.get('company_id') || ''

  useEffect(() => {
    if (companyOptions.length > 0) {
      if (!urlCompany || !companyOptions.some((c) => String(c.value) === String(urlCompany))) {
        patchUrl({ company_id: String(companyOptions[0].value) })
      }
    }
  }, [companyOptions, urlCompany, patchUrl])

  const company = urlCompany || (companyOptions[0]?.value ? String(companyOptions[0].value) : '')

  const handleCompanyChange = (value) => {
    handleFilterChange('company_id', value)
  }

  return (
    <PageAccessGuard featureName="planning-portfolio" requiredAction="view">
      <ModuleStateGuard
        initLoading={permissionsLoading || (dropdownsLoading && companyOptions.length === 0)}
        subName="Planning & Forecasting"
        title="Structure"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Portfolios & Programs" />

        <FilterContainer collapsible={false}>
          <Row className="g-2 align-items-center">
            <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
              <CompanyFilter
                options={companyOptions}
                value={company}
                onChange={(e) => handleCompanyChange(e.target.value)}
                placeholder="Select Company"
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
