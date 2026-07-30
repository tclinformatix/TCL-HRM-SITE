'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Row, Col, Card, CardBody, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SmartTableSection from '@/components/table/SmartTableSection'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import { showToast } from '@/utils/toast'
import { formatNumber } from '@/utils/numberFormatter'
import { inventoryReportApi } from '../utils/inventoryReportApi'
import CompanyFilter from '@/components/ui/CompanyFilter'
import StockStatusDonut from '../../warehouse-management/components/dashboard/StockStatusDonut'
import RankedBarChart from '../../warehouse-management/components/dashboard/RankedBarChart'

const fmt = (v) => formatNumber(v, { minimumFractionDigits: 3, maximumFractionDigits: 3 })

/**
 * ValuationReport — report-grade view over stock/analytics/valuation: total value
 * hero, status donut + category ranking, warehouse breakdown and an item-level
 * valuation table. Reuses the Phase-1 chart components.
 */
const ValuationReport = ({ companyId, companyOptions, onCompanyChange }) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    if (!companyId) { setData(null); return }
    setLoading(true)
    try {
      const res = await inventoryReportApi.fetchValuation(companyId, { has_stock: 'true' })
      setData(res)
    } catch (e) {
      showToast(e.message || 'Failed to load valuation report.', 'danger')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [companyId])

  useEffect(() => { load() }, [load])

  const categoryData = useMemo(() => (data?.by_category || []).map((c) => ({ label: c.category, value: c.value })), [data])

  const warehouseColumns = useMemo(() => [
    {
      key: 'warehouse_name',
      label: 'Warehouse',
      render: (v) => <span className="fw-semibold text-dark">{v || '—'}</span>,
    },
    {
      key: 'value',
      label: 'Value',
      align: 'end',
      render: (v) => <span className="font-monospace fw-bold text-dark">{fmt(v)}</span>,
    },
  ], [])

  const itemColumns = useMemo(() => [
    {
      key: 'item_name',
      label: 'Item',
      render: (v, r) => (
        <div>
          <div className="fw-semibold text-dark">{v}</div>
          <div className="text-muted font-monospace fs-12">{r.item_sku}</div>
        </div>
      ),
    },
    {
      key: 'warehouse_name',
      label: 'Warehouse',
      render: (v) => <span className="text-muted">{v || '—'}</span>,
    },
    {
      key: 'stock_status_val',
      label: 'Status',
      align: 'center',
      render: (v) => <Badge bg={v === 'AVAILABLE' ? 'success' : v === 'QUARANTINE' ? 'warning' : 'danger'}>{v}</Badge>,
    },
    {
      key: 'quantity',
      label: 'Qty',
      align: 'end',
      render: (v) => <span className="font-monospace">{fmt(v)}</span>,
    },
    {
      key: 'value',
      label: 'Value',
      align: 'end',
      render: (v) => <span className="font-monospace fw-bold text-dark">{fmt(v)}</span>,
    },
  ], [])

  return (
    <div className="p-3">
      <FilterContainer activeFilterCount={0} appliedFilters={[]} onRemoveFilter={() => {}}>
        <Row className="g-2 align-items-end">
          <Col xs={12} sm={6} md={4} className="d-flex">
            <CompanyFilter className="w-100" options={companyOptions} value={companyId} onChange={(e) => onCompanyChange(e.target.value)} placeholder="Select company…" />
          </Col>
        </Row>
      </FilterContainer>

      {!companyId ? (
        <div className="text-center py-5 text-muted">Select a company to load the valuation report.</div>
      ) : loading && !data ? (
        <div className="text-center py-5 text-muted"><div className="spinner-border spinner-border-sm me-2" /> Loading valuation…</div>
      ) : data ? (
        <>
          <Row className="mb-3"><Col md={12}>
            <Card className="border shadow-none rounded-4" style={{ background: 'linear-gradient(135deg, rgba(79,70,229,0.10) 0%, rgba(99,102,241,0.04) 100%)' }}>
              <CardBody className="p-4 d-flex align-items-center justify-content-between">
                <div>
                  <span className="text-muted fs-11 text-uppercase fw-bold" style={{ letterSpacing: '0.06em' }}>Total Inventory Value</span>
                  <h2 className="mb-0 mt-1 fw-bold text-primary font-monospace" style={{ fontSize: 30, fontFamily: 'Outfit, sans-serif' }}>{fmt(data.total_value)}</h2>
                </div>
                <div className="bg-soft-primary p-3 rounded-4 d-flex align-items-center justify-content-center" style={{ width: 60, height: 60 }}>
                  <IconifyIcon icon="solar:wallet-money-bold" className="fs-32 text-primary" />
                </div>
              </CardBody>
            </Card>
          </Col></Row>

          <Row className="g-3 mb-3">
            <Col lg={5}><StockStatusDonut byStatus={data.by_status} title="Value by Status" /></Col>
            <Col lg={7}><RankedBarChart title="Value by Category" icon="solar:widget-4-broken" data={categoryData} color="#8b5cf6" /></Col>
          </Row>

          <Row className="g-3 mb-3"><Col lg={12}>
            <SmartTableSection title="Valuation by Warehouse" data={data.by_warehouse || []} columns={warehouseColumns} tableLoading={loading} company={companyId} showSerial={false} bordered emptyText="No warehouse data." selectCompanyText="Select a company." />
          </Col></Row>

          <SmartTableSection title="Item-Level Valuation" data={data.items || []} columns={itemColumns} tableLoading={loading} company={companyId} showSerial bordered emptyText="No items in stock." selectCompanyText="Select a company." />
        </>
      ) : (
        <div className="text-center py-5 text-muted">No valuation data.</div>
      )}
    </div>
  )
}

export default ValuationReport
