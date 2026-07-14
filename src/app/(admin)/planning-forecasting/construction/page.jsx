'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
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
import { showToast } from '@/utils/toast'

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

const ConstructionPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const { loading: permissionsLoading } = useModulePermissions('construction-and-wip')

  const [activeTab, setActiveTab] = useTabState('tab', 'contracts')
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [projects, setProjects] = useState([])
  const [initLoading, setInitLoading] = useState(true)

  const loadProjects = useCallback(async (compId) => {
    try {
      const data = await planningCommonApi.getUtils(compId)
      setProjects(data?.projects || [])
    } catch { setProjects([]) }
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
          await loadProjects(target)
          if (!urlCompany) patchUrl('company_id', target)
        }
      } catch (err) {
        showToast(err.message || 'Failed to initialize.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleCompanyChange = useCallback(async (id) => {
    setCompany(id)
    setProjects([])
    await loadProjects(id)
    patchUrl('company_id', id)
  }, [loadProjects, patchUrl])

  const companyOptions = useMemo(() => companies.map((c) => ({
    value: String(c.id),
    label: c.company_name
  })), [companies])
  const projectOptions = useMemo(() => projects.map((p) => ({
    value: p.project_code,
    label: `${p.project_name} (${p.project_code})`
  })), [projects])

  const tabProps = {
    companyId: company,
    projectOptions
  }

  return (
    <PageAccessGuard featureName="construction-and-wip" requiredAction="view">
      <ModuleStateGuard
        initLoading={permissionsLoading || initLoading}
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
