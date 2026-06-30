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
import useUrlFilter from '@/hooks/useUrlFilter'
import useTabState from '@/hooks/useTabState'
import { showToast } from '@/utils/toast'

import { planningCommonApi } from '../_shared/planningApi'
import ResourcesTab from './components/ResourcesTab'
import TeamsTab from './components/TeamsTab'
import SkillsTab from './components/SkillsTab'
import AllocationTab from './components/AllocationTab'
import OptimiserTab from './components/OptimiserTab'

const SUB_TABS = [
  { eventKey: 'resources', label: 'Resources', icon: 'solar:users-group-rounded-broken' },
  { eventKey: 'teams', label: 'Teams', icon: 'solar:users-group-two-rounded-broken' },
  { eventKey: 'skills', label: 'Skills', icon: 'solar:medal-star-broken' },
  { eventKey: 'allocation', label: 'Allocation', icon: 'solar:fire-broken' },
  { eventKey: 'optimiser', label: 'Optimiser', icon: 'solar:magic-stick-3-broken' },
]

const ResourcePoolPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const [activeTab, setActiveTab] = useTabState('tab', 'resources')
  const can = { view: true, create: true, update: true, delete: true } // TEMP (design review)

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [initLoading, setInitLoading] = useState(true)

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
          if (!urlCompany) patchUrl('company_id', target)
        }
      } catch (err) { showToast(err.message || 'Failed to initialize.', 'danger') } finally { setInitLoading(false) }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleCompanyChange = useCallback((id) => { setCompany(id); patchUrl('company_id', id) }, [patchUrl])
  const companyOptions = useMemo(() => companies.map((c) => ({ value: String(c.id), label: c.company_name })), [companies])

  if (initLoading) return <LoadingComponent message="Loading resource pool…" />

  return (
    /* TEMP: PageAccessGuard disabled for design review */
    <>
      <PageTitle title="Resource Pool" />
      <FilterContainer activeFilterCount={0}>
        <Row className="g-2">
          <Col xs={12} sm={6} md={4} lg={3}>
            <UniversalSearchableDropdown options={companyOptions} value={company} label="Company" onChange={(e) => handleCompanyChange(e.target.value)} placeholder="Select Company" showIcon={false} required />
          </Col>
        </Row>
      </FilterContainer>

      <Card className="border">
        <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
        <CardBody>
          {activeTab === 'resources' && <ResourcesTab companyId={company} can={can} />}
          {activeTab === 'teams' && <TeamsTab companyId={company} can={can} />}
          {activeTab === 'skills' && <SkillsTab companyId={company} can={can} />}
          {activeTab === 'allocation' && <AllocationTab companyId={company} can={can} />}
          {activeTab === 'optimiser' && <OptimiserTab companyId={company} can={can} />}
        </CardBody>
      </Card>
    </>
  )
}

export default ResourcePoolPage
