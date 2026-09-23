'use client'

import { useEffect, useMemo } from 'react'
import { Card, CardBody } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
// import PageAccessGuard from '@/components/guards/PageAccessGuard' // TEMP: permission gating disabled for design review
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import CardTabs from '@/components/ui/CardTabs'
import CompanySelector from '@/components/ui/CompanySelector'
import useUrlFilter from '@/hooks/useUrlFilter'
import useTabState from '@/hooks/useTabState'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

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

// Derived, not repeated: an unknown tab in the URL falls back to the
// default instead of rendering an empty card with nothing selected.
const SUB_TABS_KEYS = SUB_TABS.map((t) => t.eventKey)

const ResourcePoolPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const [activeTab, setActiveTab] = useTabState('tab', 'resources', { validTabs: SUB_TABS_KEYS })
  const can = { view: true, create: true, update: true, delete: true } // TEMP (design review)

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

  const handleCompanyChange = (id) => {
    handleFilterChange('company_id', id)
  }

  if (dropdownsLoading && companyOptions.length === 0) return <LoadingComponent message="Loading resource pool…" />

  return (
    /* TEMP: PageAccessGuard disabled for design review */
    <>
      <PageTitle title="Resource Pool" />
      <CompanySelector options={companyOptions} value={company} onChange={(e) => handleCompanyChange(e.target.value)} />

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
