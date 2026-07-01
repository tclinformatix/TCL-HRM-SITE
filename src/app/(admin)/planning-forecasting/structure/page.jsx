'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
// import PageAccessGuard from '@/components/guards/PageAccessGuard' // TEMP: permission gating disabled for design review
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import FilterContainer from '@/components/ui/FilterContainer'
import CardTabs from '@/components/ui/CardTabs'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
// import { usePagePermissions } from '@/hooks/usePermissions' // TEMP: permission gating disabled for design review
import useUrlFilter from '@/hooks/useUrlFilter'
import useTabState from '@/hooks/useTabState'
import { showToast } from '@/utils/toast'

import { planningCommonApi } from '../_shared/planningApi'
import { portfolioApi } from './utils/structureApi'
import HierarchyTab from './components/HierarchyTab'
import ReferenceTab from './components/ReferenceTab'
import TemplatesTab from './components/TemplatesTab'

const SUB_TABS = [
  { eventKey: 'hierarchy', label: 'Hierarchy', icon: 'solar:siderbar-broken' },
  { eventKey: 'goals', label: 'Strategic Goals', icon: 'solar:target-broken' },
  { eventKey: 'business-units', label: 'Business Units', icon: 'solar:buildings-3-broken' },
  { eventKey: 'categories', label: 'Categories', icon: 'solar:widget-broken' },
  { eventKey: 'templates', label: 'Templates', icon: 'solar:copy-broken' },
]

const StructurePage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const [activeTab, setActiveTab] = useTabState('tab', 'hierarchy')

  // TEMP (design review): permission gating bypassed. Re-enable by restoring the usePagePermissions
  // calls below and gating `can*` on real permissions (+ isSuperUser).
  // const { loading: pLoading, hasPermission, isSuperUser } = usePagePermissions('planning-portfolio', ['view','create','update','delete'])
  // const prog = usePagePermissions('planning-program', ['view','create','update','delete'])
  // const sched = usePagePermissions('planning-schedule', ['view','create','update','delete'])
  const pLoading = false
  const allowAll = { view: true, create: true, update: true, delete: true }
  const canRef = allowAll
  const canHierarchy = allowAll

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [portfolioOptions, setPortfolioOptions] = useState([])
  const [initLoading, setInitLoading] = useState(true)

  const loadPortfolioOptions = useCallback(async (compId) => {
    try {
      const data = await portfolioApi.list(compId)
      setPortfolioOptions((data?.results || []).map((p) => ({ value: String(p.id), label: p.name })))
    } catch {
      setPortfolioOptions([])
    }
  }, [])

  useEffect(() => {
    ;(async () => {
      try {
        const data = await planningCommonApi.getUtils()
        const list = data?.companies || []
        setCompanies(list)
        if (list.length) {
          const urlCompany = searchParams.get('company_id')
          const target = urlCompany && list.some((c) => String(c.id) === String(urlCompany)) ? urlCompany : String(list[0].id)
          setCompany(target)
          await loadPortfolioOptions(target)
          if (!urlCompany) patchUrl('company_id', target)
        }
      } catch (err) {
        showToast(err.message || 'Failed to initialize.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      await loadPortfolioOptions(id)
      patchUrl('company_id', id)
    },
    [loadPortfolioOptions, patchUrl],
  )

  const companyOptions = useMemo(() => companies.map((c) => ({ value: String(c.id), label: c.company_name })), [companies])

  if (pLoading || initLoading) return <LoadingComponent message={pLoading ? 'Checking permissions…' : 'Loading…'} />

  return (
    /* TEMP: <PageAccessGuard featureName="planning-portfolio" requiredAction="view"> disabled for design review */
    <>
      <>
        <PageTitle title="Portfolios & Programs" />

        <FilterContainer activeFilterCount={0}>
          <Row className="g-2">
            <Col xs={12} sm={6} md={4} lg={3}>
              <UniversalSearchableDropdown
                options={companyOptions}
                value={company}
                label="Company"
                onChange={(e) => handleCompanyChange(e.target.value)}
                placeholder="Select Company"
                showIcon={false}
                required
              />
            </Col>
          </Row>
        </FilterContainer>

        <Card className="border">
          <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
          <CardBody>
            {activeTab === 'hierarchy' && <HierarchyTab companyId={company} can={canHierarchy} />}
            {activeTab === 'goals' && <ReferenceTab kind="strategic-goal" companyId={company} can={canRef} portfolioOptions={portfolioOptions} />}
            {activeTab === 'business-units' && <ReferenceTab kind="business-unit" companyId={company} can={canRef} />}
            {activeTab === 'categories' && <ReferenceTab kind="category" companyId={company} can={canRef} />}
            {activeTab === 'templates' && <TemplatesTab companyId={company} can={canRef} />}
          </CardBody>
        </Card>
      </>
    </>
  )
}

export default StructurePage
