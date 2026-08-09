'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { Suspense, useCallback, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardBody, CardHeader, Col, Row, Nav, Form, Table, Spinner, Alert, Badge } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { usePagePermissions } from '@/hooks/usePermissions'
import { reportApi, payablesReportApi } from '../accounting-reports/utils/reportApi'
import { formatAmount } from '@/utils/numberFormatter'

const fmt = (v) => formatAmount(Number(v || 0))

const BUCKET_LABELS = {
  current: 'Current',
  '1_30': '1–30',
  '31_60': '31–60',
  '61_90': '61–90',
  '90_plus': '90+',
}

const TABS = [
  { key: 'ap-aging', label: 'AP Aging', icon: 'solar:calendar-broken' },
  { key: 'gr-ir', label: 'GR-IR (Uninvoiced)', icon: 'solar:box-broken' },
  { key: 'vat', label: 'Input VAT', icon: 'solar:bill-list-broken' },
  { key: 'ait', label: 'AIT Withheld', icon: 'solar:hand-money-broken' },
]

// ── AP Aging table ────────────────────────────────────────────────────────────
const ApAgingTable = ({ data }) => {
  if (!data) return null
  const buckets = data.buckets || []
  return (
    <div className="table-responsive">
      <Table className="align-middle mb-0 table-hover table-bordered" size="sm">
        <thead className="bg-light-subtle">
          <tr>
            <th rowSpan={2} className="align-middle">Supplier</th>
            <th colSpan={buckets.length + 1} className="text-center">Invoiced AP (bill unpaid)</th>
            <th colSpan={buckets.length + 1} className="text-center">GR-IR (received not invoiced)</th>
          </tr>
          <tr>
            {buckets.map((b) => <th key={`ap-${b}`} className="text-end">{BUCKET_LABELS[b] || b}</th>)}
            <th className="text-end">Total</th>
            {buckets.map((b) => <th key={`gr-${b}`} className="text-end">{BUCKET_LABELS[b] || b}</th>)}
            <th className="text-end">Total</th>
          </tr>
        </thead>
        <tbody>
          {(data.rows || []).map((r) => (
            <tr key={r.supplier_id || r.supplier_name}>
              <td className="fw-medium">{r.supplier_name || '—'}</td>
              {buckets.map((b) => <td key={`ap-${r.supplier_id}-${b}`} className="text-end">{fmt(r.invoiced_ap[b])}</td>)}
              <td className="text-end fw-semibold text-danger">{fmt(r.invoiced_ap_total)}</td>
              {buckets.map((b) => <td key={`gr-${r.supplier_id}-${b}`} className="text-end">{fmt(r.gr_ir[b])}</td>)}
              <td className="text-end fw-semibold text-warning">{fmt(r.gr_ir_total)}</td>
            </tr>
          ))}
          {(data.rows || []).length === 0 && (
            <tr><td colSpan={2 * buckets.length + 3} className="text-center text-muted py-3">No open payables.</td></tr>
          )}
        </tbody>
        {data.totals && (
          <tfoot className="table-light fw-bold">
            <tr>
              <td>Totals</td>
              {buckets.map((b) => <td key={`tap-${b}`} className="text-end">{fmt(data.totals.invoiced_ap[b])}</td>)}
              <td className="text-end">{fmt(data.totals.invoiced_ap_total)}</td>
              {buckets.map((b) => <td key={`tgr-${b}`} className="text-end">{fmt(data.totals.gr_ir[b])}</td>)}
              <td className="text-end">{fmt(data.totals.gr_ir_total)}</td>
            </tr>
          </tfoot>
        )}
      </Table>
      {data.totals && (
        <div className="p-2 text-end small">
          <span className="me-3">Grand total payable: <strong>{fmt(data.totals.grand_total)}</strong></span>
        </div>
      )}
    </div>
  )
}

// ── GR-IR reconciliation table ─────────────────────────────────────────────────
const GrIrTable = ({ data }) => {
  if (!data) return null
  return (
    <div className="table-responsive">
      <Table className="align-middle mb-0 table-hover table-bordered" size="sm">
        <thead className="bg-light-subtle">
          <tr>
            <th>Supplier</th><th>PO No</th><th>GRN No</th>
            <th className="text-end">Received</th><th className="text-end">Billed</th>
            <th className="text-end">Outstanding GR-IR</th><th>Status</th>
          </tr>
        </thead>
        <tbody>
          {(data.rows || []).map((r) => (
            <tr key={r.payable_id}>
              <td className="fw-medium">{r.supplier_name}</td>
              <td className="font-monospace small">{r.po_no}</td>
              <td className="font-monospace small">{r.grn_no}</td>
              <td className="text-end">{fmt(r.received)}</td>
              <td className="text-end">{fmt(r.billed)}</td>
              <td className="text-end fw-semibold text-warning">{fmt(r.outstanding)}</td>
              <td><Badge bg="light" text="dark">{r.status}</Badge></td>
            </tr>
          ))}
          {(data.rows || []).length === 0 && (
            <tr><td colSpan={7} className="text-center text-muted py-3">Nothing uninvoiced — GR-IR fully cleared.</td></tr>
          )}
        </tbody>
        {data.totals && (
          <tfoot className="table-light fw-bold">
            <tr>
              <td colSpan={3}>Totals</td>
              <td className="text-end">{fmt(data.totals.received)}</td>
              <td className="text-end">{fmt(data.totals.billed)}</td>
              <td className="text-end">{fmt(data.totals.outstanding)}</td>
              <td />
            </tr>
          </tfoot>
        )}
      </Table>
    </div>
  )
}

// ── Tax (VAT / AIT) table ───────────────────────────────────────────────────────
const TaxTable = ({ data }) => {
  if (!data) return null
  return (
    <div className="table-responsive">
      <Table className="align-middle mb-0 table-hover table-bordered" size="sm">
        <thead className="bg-light-subtle">
          <tr>
            <th>Supplier</th><th className="text-end">Bills</th>
            <th className="text-end">{data.tax_type} Amount</th>
          </tr>
        </thead>
        <tbody>
          {(data.rows || []).map((r) => (
            <tr key={r.supplier_id}>
              <td className="fw-medium">{r.supplier_name}</td>
              <td className="text-end">{r.bill_count}</td>
              <td className="text-end fw-semibold">{fmt(r.amount)}</td>
            </tr>
          ))}
          {(data.rows || []).length === 0 && (
            <tr><td colSpan={3} className="text-center text-muted py-3">No {data.tax_type} in the selected period.</td></tr>
          )}
        </tbody>
        <tfoot className="table-light fw-bold">
          <tr>
            <td colSpan={2}>Total {data.tax_type}</td>
            <td className="text-end">{fmt(data.total)}</td>
          </tr>
          {data.payment_withheld_ait !== undefined && (
            <tr>
              <td colSpan={2}>+ AIT withheld at payment</td>
              <td className="text-end">{fmt(data.payment_withheld_ait)}</td>
            </tr>
          )}
        </tfoot>
      </Table>
    </div>
  )
}

// ── Main content ────────────────────────────────────────────────────────────────
const PayablesReportsContent = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const company = searchParams.get('company') || ''
  const activeTab = searchParams.get('tab') || 'ap-aging'

  const [companies, setCompanies] = useState([])
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const today = new Date().toISOString().slice(0, 10)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [asOf, setAsOf] = useState(today)

  const setParam = useCallback((patch) => {
    const sp = new URLSearchParams(searchParams.toString())
    Object.entries(patch).forEach(([k, v]) => (v ? sp.set(k, v) : sp.delete(k)))
    router.replace(`?${sp.toString()}`)
  }, [router, searchParams])

  // Load companies once
  useEffect(() => {
    (async () => {
      try {
        const res = await reportApi.getCompanies()
        const list = res?.companies || res?.data || []
        setCompanies(list)
        if (!company && list.length) setParam({ company: list[0].id })
      } catch (e) {
        setError(e.message || 'Failed to load companies')
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const loadReport = useCallback(async () => {
    if (!company) return
    setLoading(true)
    setError('')
    setData(null)
    try {
      let res
      if (activeTab === 'ap-aging') res = await payablesReportApi.apAging({ company, asOf })
      else if (activeTab === 'gr-ir') res = await payablesReportApi.grIr({ company })
      else if (activeTab === 'vat') res = await payablesReportApi.vat({ company, dateFrom, dateTo })
      else if (activeTab === 'ait') res = await payablesReportApi.ait({ company, dateFrom, dateTo })
      setData(res)
    } catch (e) {
      setError(e.message || 'Failed to load report')
    } finally {
      setLoading(false)
    }
  }, [company, activeTab, asOf, dateFrom, dateTo])

  useEffect(() => { loadReport() }, [loadReport])

  const showDateRange = activeTab === 'vat' || activeTab === 'ait'
  const showAsOf = activeTab === 'ap-aging'

  return (
    <Card>
      <CardHeader className="border-bottom">
        <Row className="g-2 align-items-end">
          <Col md={3}>
            <Form.Label className="small mb-1">Company</Form.Label>
            <Form.Select size="sm" value={company} onChange={(e) => setParam({ company: e.target.value })}>
              <option value="">Select company…</option>
              {companies.map((c) => <option key={c.id} value={c.id}>{c.company_name}</option>)}
            </Form.Select>
          </Col>
          {showAsOf && (
            <Col md={3}>
              <Form.Label className="small mb-1">As of</Form.Label>
              <UniversalDatePicker size="sm" type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} />
            </Col>
          )}
          {showDateRange && (
            <>
              <Col md={3}>
                <Form.Label className="small mb-1">From</Form.Label>
                <UniversalDatePicker size="sm" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
              </Col>
              <Col md={3}>
                <Form.Label className="small mb-1">To</Form.Label>
                <UniversalDatePicker size="sm" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
              </Col>
            </>
          )}
        </Row>
      </CardHeader>

      <Nav variant="tabs" className="px-3 pt-2" activeKey={activeTab} onSelect={(k) => setParam({ tab: k })}>
        {TABS.map((t) => (
          <Nav.Item key={t.key}>
            <Nav.Link eventKey={t.key} className="d-flex align-items-center gap-1">
              <IconifyIcon icon={t.icon} className="fs-14" /> {t.label}
            </Nav.Link>
          </Nav.Item>
        ))}
      </Nav>

      <CardBody>
        {error && <Alert variant="danger" className="py-2">{error}</Alert>}
        {loading ? (
          <div className="text-center py-5"><Spinner animation="border" /></div>
        ) : (
          <>
            {activeTab === 'ap-aging' && <ApAgingTable data={data} />}
            {activeTab === 'gr-ir' && <GrIrTable data={data} />}
            {(activeTab === 'vat' || activeTab === 'ait') && <TaxTable data={data} />}
          </>
        )}
      </CardBody>
    </Card>
  )
}

const PayablesReportsPage = () => {
  const { loading: permissionsLoading } = usePagePermissions('accounting-reports', ['view', 'export'])

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Payables Reports" message="Checking permissions..." />
  }

  return (
    <PageAccessGuard featureName="accounting-reports" requiredAction="view">
      <>
        <PageTitle title="Payables Reports (AP / VAT / AIT / GR-IR)" />
        <Row>
          <Col xl={12}>
            <Suspense fallback={<LoadingComponent subName="Accounting" title="Payables Reports" message="Loading…" />}>
              <PayablesReportsContent />
            </Suspense>
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}

export default PayablesReportsPage
