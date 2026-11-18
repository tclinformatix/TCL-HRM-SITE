'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Card, CardBody, Col, Form, Row } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import CardTabs from '@/components/ui/CardTabs'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import CustomerPicker from '@/components/form/CustomerPicker'
import AgeingTab from '@/components/sales/receivables/AgeingTab'
import StatementTab from '@/components/sales/receivables/StatementTab'
import DunningTab from '@/components/sales/receivables/DunningTab'
import { isoToday, monthStart } from '@/components/sales/salesHelpers'
import useModulePermissions from '@/hooks/useModulePermissions'
import useUrlFilter from '@/hooks/useUrlFilter'
import { fetchCompanies } from '@/utils/erpHttp'
import { showToast } from '@/utils/toast'

/** AR ageing, customer statements and payment reminders, read off the same open items as Collections. */
const ReceivablesPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const { loading: permissionsLoading, can } = useModulePermissions('receivables', ['view', 'create', 'audit-view', 'audit-view-model', 'export'])
  const [companies, setCompanies] = useState([])
  const company = searchParams.get('company') || ''
  const tab = searchParams.get('tab') || 'ageing'
  const customer = searchParams.get('customer') || ''
  const asOf = searchParams.get('as_of') || ''
  const dateTo = searchParams.get('date_to') || isoToday()
  const dateFrom = searchParams.get('date_from') || monthStart(dateTo)

  useEffect(() => {
    fetchCompanies().then((list) => {
      setCompanies(list)
      if (!list.some((c) => String(c.id) === String(company)) && list[0]?.id) patchUrl({ company: String(list[0].id) })
    }).catch((err) => showToast(err.message, 'danger'))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (permissionsLoading) return <LoadingComponent subName="Sales Management" title="Receivables" message="Loading..." />

  return (
    <PageAccessGuard featureName="receivables" requiredAction="view">
      <PageTitle title="Receivables" subName="Sales Management" />
      <FilterContainer collapsible={false} defaultCollapsed={false}>
        <Row className="g-2 align-items-end">
          <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
            <CompanyFilter options={companies.map((c) => ({ value: String(c.id), label: c.company_name }))} value={company}
              onChange={(e) => patchUrl({ company: e.target.value, customer: '' })} />
          </Col>
          {tab === 'statement' ? (
            <Col xs={12} sm={6} md={5} lg={4}>
              {company && <CustomerPicker companyId={company} value={customer} onChange={(value) => patchUrl({ customer: value || '' })} />}
            </Col>
          ) : (
            <Col xs={6} md={3} lg={2}>
              <Form.Label className="fs-12 mb-1">As of</Form.Label>
              <Form.Control size="sm" type="date" value={asOf} max={isoToday()} onChange={(e) => patchUrl({ as_of: e.target.value })} />
            </Col>
          )}
        </Row>
      </FilterContainer>
      <Card className="border-0 shadow-sm mt-3">
        <CardTabs activeKey={tab} onSelect={(key) => patchUrl({ tab: key })} tabs={[
          { eventKey: 'ageing', label: 'Ageing', icon: 'solar:hourglass-broken' },
          { eventKey: 'statement', label: 'Statement', icon: 'solar:document-text-broken' },
          { eventKey: 'dunning', label: 'Dunning', icon: 'solar:letter-broken' },
        ]} />
        <CardBody className="p-3">
          {tab === 'ageing' && <AgeingTab company={company} asOf={asOf} onCustomer={(id) => patchUrl({ tab: 'statement', customer: id })} />}
          {tab === 'statement' && <StatementTab customer={customer} dateFrom={dateFrom} dateTo={dateTo} onDates={patchUrl} canExport={can.export} />}
          {tab === 'dunning' && <DunningTab company={company} asOf={asOf} canLog={can.create} canHistory={can.auditView} canExport={can.export}
            canModelHistory={can.auditViewModel} />}
        </CardBody>
      </Card>
    </PageAccessGuard>
  )
}

export default ReceivablesPage
