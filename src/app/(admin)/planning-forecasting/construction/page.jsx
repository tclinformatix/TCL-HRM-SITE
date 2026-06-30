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
import ContractsTab from './components/ContractsTab'
import MeasurementsTab from './components/MeasurementsTab'
import BillingTab from './components/BillingTab'
import VariationOrdersTab from './components/VariationOrdersTab'
import SubcontractsTab from './components/SubcontractsTab'
import SiteTab from './components/SiteTab'
import WipTab from './components/WipTab'

const TABS = [
  { eventKey: 'contracts', label: 'Contracts', icon: 'solar:document-broken' },
  { eventKey: 'measurements', label: 'Measurement', icon: 'solar:ruler-pen-broken' },
  { eventKey: 'billing', label: 'Billing (IPC / RA)', icon: 'solar:bill-list-broken' },
  { eventKey: 'vo', label: 'Variations', icon: 'solar:diagram-up-broken' },
  { eventKey: 'subcontracts', label: 'Subcontracts', icon: 'solar:users-group-rounded-broken' },
  { eventKey: 'site', label: 'Site Execution', icon: 'solar:buildings-2-broken' },
  { eventKey: 'wip', label: 'WIP', icon: 'solar:wallet-money-broken' },
]
const CAN = { view: true, create: true, update: true, delete: true, certify: true, post: true }

const ConstructionPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  // TEMP (design review): permission gating bypassed.
  const permissionsLoading = false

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

  const companyOptions = useMemo(() => companies.map((c) => ({ value: String(c.id), label: c.company_name })), [companies])
  const projectOptions = useMemo(() => projects.map((p) => ({ value: p.project_code, label: `${p.project_name} (${p.project_code})` })), [projects])

  if (permissionsLoading || initLoading) return <LoadingComponent message="Loading…" />

  const tabProps = { companyId: company, projectOptions, can: CAN }

  return (
    /* TEMP: <PageAccessGuard featureName="construction-contract" requiredAction="view"> disabled for design review */
    <>
      <PageTitle title="Construction & WIP" />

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
    </>
  )
}

export default ConstructionPage
