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
import CockpitsView from './components/CockpitsView'
import ReportsView from './components/ReportsView'
import AiView from './components/AiView'

const TABS = [
  { eventKey: 'cockpits', label: 'Cockpits', icon: 'solar:chart-square-broken' },
  { eventKey: 'reports', label: 'Reports', icon: 'solar:document-text-broken' },
  { eventKey: 'ai', label: 'AI Insights', icon: 'solar:magic-stick-3-broken' },
]

const AnalyticsPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  // TEMP (design review): permission gating bypassed.
  // const { loading: permissionsLoading } = usePagePermissions('pf-dashboard', ['view'])
  const permissionsLoading = false

  const [activeTab, setActiveTab] = useTabState('tab', 'cockpits')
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
      } catch (err) {
        showToast(err.message || 'Failed to initialize.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleCompanyChange = useCallback((id) => { setCompany(id); patchUrl('company_id', id) }, [patchUrl])

  const companyOptions = useMemo(() => companies.map((c) => ({ value: String(c.id), label: c.company_name })), [companies])

  if (permissionsLoading || initLoading) {
    return <LoadingComponent message={permissionsLoading ? 'Checking permissions…' : 'Loading…'} />
  }

  return (
    /* TEMP: <PageAccessGuard featureName="pf-dashboard" requiredAction="view"> disabled for design review */
    <>
      <PageTitle title="Dashboards & Reports" />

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
          {activeTab === 'cockpits' && <CockpitsView companyId={company} />}
          {activeTab === 'reports' && <ReportsView companyId={company} />}
          {activeTab === 'ai' && <AiView />}
        </CardBody>
      </Card>
    </>
  )
}

export default AnalyticsPage
