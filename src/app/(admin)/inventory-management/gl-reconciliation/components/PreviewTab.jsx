'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useCallback, useEffect, useState } from 'react'
import { Row, Col, Button, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import CompanyFilter from '@/components/ui/CompanyFilter'
import { glReconciliationApi } from '../utils/glReconciliationApi'
import ThreeWayBridge from './ThreeWayBridge'
import VarianceWaterfall from './VarianceWaterfall'

/**
 * PreviewTab — the live decomposition with no document behind it.
 *
 * This is the "why don't these match?" screen. It answers the question before anyone
 * commits to opening a period reconciliation, which is what makes the dashboard
 * banner actionable rather than merely alarming.
 */
const PreviewTab = ({ companyId, companyOptions = [], onCompanyChange, warehouses = [], warehouseDropdown = {}, onStartReconciliation, canCreate }) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [asOf, setAsOf] = useState('')
  const [warehouse, setWarehouse] = useState('')

  const warehouseOptions = useOpt(warehouses, 'id', (w) => (w.code ? `${w.code} - ${w.name}` : w.name))

  const load = useCallback(async () => {
    if (!companyId) {
      setData(null)
      return
    }
    setLoading(true)
    try {
      setData(await glReconciliationApi.preview(companyId, { asOf: asOf || undefined, warehouse: warehouse || undefined }))
    } catch (e) {
      showToast(e.message || 'Failed to load the reconciliation preview.', 'danger')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [companyId, asOf, warehouse])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="px-3 pb-3">
      <FilterContainer activeFilterCount={0} appliedFilters={[]} onRemoveFilter={() => {}}>
        <Row className="g-2 align-items-end">
          <Col xs={12} sm={6} md={4} className="d-flex">
            <CompanyFilter
              className="w-100"
              options={companyOptions}
              value={companyId}
              onChange={(e) => onCompanyChange(e.target.value)}
              placeholder="Select company…"
            />
          </Col>
          <Col xs={12} sm={6} md={3}>
            <Form.Label className="fs-13 fw-semibold">Cut-off date</Form.Label>
            <UniversalDatePicker type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} />
          </Col>
          <Col xs={12} sm={6} md={3}>
            <UniversalSearchableDropdown
              className="w-100"
              {...warehouseDropdown}
              options={warehouseOptions}
              value={warehouse}
              label="Warehouse"
              onChange={(e) => setWarehouse(e.target.value)}
              placeholder="All warehouses"
              showIcon={false}
            />
          </Col>
          <Col xs={12} sm={6} md={2} className="d-flex gap-2">
            <Button variant="soft-secondary" className="rounded-3 w-100" onClick={load} disabled={loading}>
              <IconifyIcon icon="solar:refresh-broken" className="fs-16 me-1" />
              Refresh
            </Button>
          </Col>
        </Row>
      </FilterContainer>

      {!companyId ? (
        <div className="text-center py-5 text-muted">Select a company to run the reconciliation preview.</div>
      ) : loading && !data ? (
        <div className="text-center py-5 text-muted">
          <div className="spinner-border spinner-border-sm me-2" /> Rebuilding both sides…
        </div>
      ) : data ? (
        <div className="d-flex flex-column gap-3">
          <ThreeWayBridge figures={data.figures} />

          {canCreate && (
            <div className="d-flex justify-content-end">
              <Button variant="primary" className="rounded-3" onClick={onStartReconciliation}>
                <IconifyIcon icon="solar:scale-broken" className="fs-16 me-1" />
                Open a period reconciliation
              </Button>
            </div>
          )}

          <VarianceWaterfall buckets={data.buckets} figures={data.figures} companyId={companyId} />
        </div>
      ) : (
        <div className="text-center py-5 text-muted">No data.</div>
      )}
    </div>
  )
}

export default PreviewTab
