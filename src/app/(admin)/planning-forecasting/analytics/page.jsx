'use client'

import { useEffect, useMemo } from 'react'
import { Card, CardBody } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import CardTabs from '@/components/ui/CardTabs'
import CompanySelector from '@/components/ui/CompanySelector'
import useModulePermissions from '@/hooks/useModulePermissions'
import useUrlFilter from '@/hooks/useUrlFilter'
import useTabState from '@/hooks/useTabState'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

import { planningCommonApi } from '../_shared/planningApi'
import CockpitsView from './components/CockpitsView'
import ReportsView from './components/ReportsView'
import AiView from './components/AiView'

const TABS = [
  { eventKey: 'cockpits', label: 'Cockpits', icon: 'solar:chart-square-broken' },
  { eventKey: 'reports', label: 'Reports', icon: 'solar:document-text-broken' },
  { eventKey: 'ai', label: 'AI Insights', icon: 'solar:magic-stick-3-broken' },
]

// Derived, not repeated: an unknown tab in the URL falls back to the
// default instead of rendering an empty card with nothing selected.
const TABS_KEYS = TABS.map((t) => t.eventKey)

const AnalyticsPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const { loading: permissionsLoading } = useModulePermissions('pf-reports', ['view'])

  const [activeTab, setActiveTab] = useTabState('tab', 'cockpits', { validTabs: TABS_KEYS })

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

  if (permissionsLoading || (dropdownsLoading && companyOptions.length === 0)) {
    return <LoadingComponent message={permissionsLoading ? 'Checking permissions…' : 'Loading…'} />
  }

  return (
    <PageAccessGuard featureName="pf-reports" requiredAction="view">
      <PageTitle title="Dashboards & Reports" />

      <CompanySelector options={companyOptions} value={company} onChange={(e) => handleCompanyChange(e.target.value)} />

      <Card className="border">
        <CardTabs tabs={TABS} activeKey={activeTab} onSelect={setActiveTab} />
        <CardBody>
          {activeTab === 'cockpits' && <CockpitsView companyId={company} />}
          {activeTab === 'reports' && <ReportsView companyId={company} />}
          {activeTab === 'ai' && <AiView />}
        </CardBody>
      </Card>
    </PageAccessGuard>
  )
}

export default AnalyticsPage
