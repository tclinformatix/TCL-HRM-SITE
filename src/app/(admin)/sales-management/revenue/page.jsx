'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import CardTabs from '@/components/ui/CardTabs'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import LedgerTab from '@/components/sales/revenue/LedgerTab'
import RunsTab from '@/components/sales/revenue/RunsTab'
import { DeliveredNotInvoicedTab, ProfitCentersTab, SchedulesTab } from '@/components/sales/revenue/RevenueReports'
import { revenueApi } from '@/components/sales/salesApi'
import { isoToday, monthStart } from '@/components/sales/salesHelpers'
import useModulePermissions from '@/hooks/useModulePermissions'
import useUrlFilter from '@/hooks/useUrlFilter'
import { fetchCompanies } from '@/utils/erpHttp'
import { showToast } from '@/utils/toast'

/** Revenue: the ledger of every revenue line, deferred schedules, month-end runs, accrual base, profit centers. */
const RevenuePage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const { loading: permissionsLoading, can } = useModulePermissions('revenue', ['view', 'approve', 'reverse', 'audit-view', 'audit-view-model'])
  const [companies, setCompanies] = useState([])
  const [lookups, setLookups] = useState({ sources: [], deferred_ready: false, accrual_ready: false })
  const get = (key, fallback = '') => searchParams.get(key) || fallback
  const company = get('company')
  const tab = get('tab', 'ledger')
  const dateTo = get('date_to', isoToday())
  const filters = {
    date_from: get('date_from', monthStart(dateTo)),
date_to: dateTo,
group_by: get('group_by', 'source'),
    source: get('source'),
include_unposted: get('include_unposted'),
  }

  useEffect(() => {
    fetchCompanies().then((list) => {
      setCompanies(list)
      if (!list.some((c) => String(c.id) === String(company)) && list[0]?.id) patchUrl({ company: String(list[0].id) })
    }).catch((err) => showToast(err.message, 'danger'))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!company) return
    revenueApi.lookups(company).then((r) => setLookups(r?.data || lookups)).catch(() => null)
  }, [company]) // eslint-disable-line react-hooks/exhaustive-deps

  if (permissionsLoading) return <LoadingComponent subName="Sales Management" title="Revenue" message="Loading..." />

  return (
    <PageAccessGuard featureName="revenue" requiredAction="view">
      <PageTitle title="Revenue" subName="Sales Management" />
      <FilterContainer collapsible={false} defaultCollapsed={false}>
        <Row className="g-2">
          <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
            <CompanyFilter options={companies.map((c) => ({ value: String(c.id), label: c.company_name }))} value={company}
              onChange={(e) => patchUrl({ company: e.target.value })} />
          </Col>
        </Row>
      </FilterContainer>
      <Card className="border-0 shadow-sm mt-3">
        <CardTabs activeKey={tab} onSelect={(key) => patchUrl({ tab: key })} tabs={[
          { eventKey: 'ledger', label: 'Revenue Ledger', icon: 'solar:chart-2-broken' },
          { eventKey: 'schedules', label: 'Deferred Revenue', icon: 'solar:calendar-broken' },
          { eventKey: 'runs', label: 'Month-end Runs', icon: 'solar:calendar-mark-broken' },
          { eventKey: 'dni', label: 'Delivered, Not Invoiced', icon: 'solar:delivery-broken' },
          { eventKey: 'profit-centers', label: 'Profit Centers', icon: 'solar:pie-chart-2-broken' },
        ]} />
        <CardBody className="p-3">
          {tab === 'ledger' && <LedgerTab company={company} filters={filters} sources={lookups.sources} onFilters={patchUrl} />}
          {tab === 'schedules' && <SchedulesTab company={company} />}
          {tab === 'runs' && <RunsTab company={company} can={can} ready={lookups} />}
          {tab === 'dni' && <DeliveredNotInvoicedTab company={company} asOf={get('as_of')} onAsOf={(value) => patchUrl({ as_of: value })} />}
          {tab === 'profit-centers' && (
            <ProfitCentersTab company={company} dateFrom={filters.date_from} dateTo={filters.date_to} unposted={filters.include_unposted} onFilters={patchUrl} />
          )}
        </CardBody>
      </Card>
    </PageAccessGuard>
  )
}

export default RevenuePage
