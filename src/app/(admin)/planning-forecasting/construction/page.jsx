'use client'

import { useEffect, useMemo } from 'react'
import { Card, CardBody } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import PageTitle from '@/components/ui/PageTitle'
import CardTabs from '@/components/ui/CardTabs'
import CompanySelector from '@/components/ui/CompanySelector'
import useUrlFilter from '@/hooks/useUrlFilter'
import useTabState from '@/hooks/useTabState'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

import { planningCommonApi } from '../_shared/planningApi'
import ContractsTab from './_features/contracts/ContractsTab'
import MeasurementsTab from './_features/measurements/MeasurementsTab'
import BillingTab from './_features/billing/BillingTab'
import VariationOrdersTab from './_features/vo/VariationOrdersTab'
import SubcontractsTab from './_features/subcontracts/SubcontractsTab'
import SiteTab from './_features/site/SiteTab'
import WipTab from './_features/wip/WipTab'

const TABS = [
  {
    eventKey: 'contracts',
    label: 'Contracts',
    icon: 'solar:document-broken'
  },
  {
    eventKey: 'measurements',
    label: 'Measurement',
    icon: 'solar:ruler-pen-broken'
  },
  {
    eventKey: 'billing',
    label: 'Billing (IPC / RA)',
    icon: 'solar:bill-list-broken'
  },
  {
    eventKey: 'vo',
    label: 'Variations',
    icon: 'solar:diagram-up-broken'
  },
  {
    eventKey: 'subcontracts',
    label: 'Subcontracts',
    icon: 'solar:users-group-rounded-broken'
  },
  {
    eventKey: 'site',
    label: 'Site Execution',
    icon: 'solar:buildings-2-broken'
  },
  {
    eventKey: 'wip',
    label: 'WIP',
    icon: 'solar:wallet-money-broken'
  },
]

// Derived, not repeated: an unknown ?tab= falls back to the first tab rather
// than rendering an empty card with nothing selected.
const TAB_KEYS = TABS.map((t) => t.eventKey)

const ConstructionPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const { loading: permissionsLoading } = useModulePermissions('construction-contract')

  const [activeTab, setActiveTab] = useTabState('tab', 'contracts', { validTabs: TAB_KEYS })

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

  const tabProps = {
    companyId: company,
  }

  return (
    <PageAccessGuard featureName='construction-contract' requiredAction="view">
      <ModuleStateGuard
        initLoading={permissionsLoading || (dropdownsLoading && companyOptions.length === 0)}
        subName="Planning & Forecasting"
        title="Construction & WIP"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Construction & WIP" />

        <CompanySelector
          options={companyOptions}
          value={company}
          onChange={(e) => handleCompanyChange(e.target.value)}
          isClearable={false}
        />

        <Card className="border">
          <CardTabs tabs={TABS} activeKey={activeTab} onSelect={setActiveTab} />
          <CardBody>
            {!company ? (
              <div className="text-muted text-center py-5">Select a company to begin.</div>
            ) : activeTab === 'contracts' ? <ContractsTab {...tabProps} />
              : activeTab === 'measurements' ? <MeasurementsTab {...tabProps} />
              : activeTab === 'billing' ? <BillingTab {...tabProps} />
              : activeTab === 'vo' ? <VariationOrdersTab {...tabProps} />
              : activeTab === 'subcontracts' ? <SubcontractsTab {...tabProps} />
              : activeTab === 'site' ? <SiteTab {...tabProps} />
              : activeTab === 'wip' ? <WipTab {...tabProps} />
              : null}
          </CardBody>
        </Card>
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default ConstructionPage
