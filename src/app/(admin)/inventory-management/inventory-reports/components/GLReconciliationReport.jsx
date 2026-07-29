'use client'

import { useCallback, useEffect, useState } from 'react'
import { Row, Col, Card, CardBody, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import { showToast } from '@/utils/toast'
import { formatNumber } from '@/utils/numberFormatter'
import { inventoryReportApi } from '../utils/inventoryReportApi'
import { useChartTheme } from '../../warehouse-management/components/dashboard/dashboardHelpers'

const fmt = (v) => formatNumber(v, { minimumFractionDigits: 3, maximumFractionDigits: 3 })

/**
 * GLReconciliationReport — the subledger-vs-GL reconciliation bridge. Compares
 * Σ WarehouseStockBalance.total_value against the GL inventory-account balance and
 * flags any variance, so finance can trust the stock valuation.
 */
const GLReconciliationReport = ({ companyId, companyOptions, onCompanyChange }) => {
  const { isDark, cardBg, borderColor } = useChartTheme()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    if (!companyId) { setData(null); return }
    setLoading(true)
    try {
      const res = await inventoryReportApi.fetchGLRecon(companyId)
      setData(res)
    } catch (e) {
      showToast(e.message || 'Failed to load GL reconciliation.', 'danger')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [companyId])

  useEffect(() => { load() }, [load])

  const reconciled = data?.reconciled
  const total = Number(data?.subledger_value || 0) + Number(data?.gl_inventory_value || 0)
  const subPct = total > 0 ? (Number(data?.subledger_value || 0) / total) * 100 : 50
  const glPct = total > 0 ? (Number(data?.gl_inventory_value || 0) / total) * 100 : 50

  return (
    <div className="p-3">
      <FilterContainer activeFilterCount={0} appliedFilters={[]} onRemoveFilter={() => {}}>
        <Row className="g-2 align-items-end">
          <Col xs={12} sm={6} md={4}>
            <UniversalSearchableDropdown className="w-100" options={companyOptions} value={companyId} label="Company" required onChange={(e) => onCompanyChange(e.target.value)} placeholder="Select company…" showIcon={false} />
          </Col>
        </Row>
      </FilterContainer>

      {!companyId ? (
        <div className="text-center py-5 text-muted">Select a company to load GL reconciliation.</div>
      ) : loading && !data ? (
        <div className="text-center py-5 text-muted"><div className="spinner-border spinner-border-sm me-2" /> Loading reconciliation…</div>
      ) : data ? (
        <Card className="border shadow-none rounded-4" style={{ background: cardBg, borderColor }}>
          <CardBody className="p-4">
            <div className="d-flex align-items-center justify-content-between mb-4">
              <h5 className="fw-bold text-dark mb-0" style={{ fontFamily: 'Outfit, sans-serif' }}>Valuation Reconciliation Bridge</h5>
              <Badge bg={reconciled ? 'success' : 'danger'} className="fw-bold px-3 py-2">{reconciled ? 'FULLY RECONCILED' : 'OUT OF BALANCE'}</Badge>
            </div>

            <div className="d-flex flex-column flex-md-row align-items-stretch justify-content-between gap-4 py-2">
              <div className="d-flex flex-column justify-content-center p-3 rounded-4 border text-center flex-fill" style={{ background: isDark ? 'rgba(79,70,229,0.05)' : 'rgba(79,70,229,0.03)', minWidth: 220 }}>
                <div className="d-flex align-items-center justify-content-center gap-2 mb-2">
                  <div className="bg-soft-primary p-2 rounded-3 text-primary"><IconifyIcon icon="solar:box-bold" className="fs-20" /></div>
                  <span className="text-dark fw-bold fs-12 text-uppercase">Stock Subledger</span>
                </div>
                <h4 className="mb-0 fw-bold text-primary font-monospace" style={{ fontFamily: 'Outfit, sans-serif' }}>{fmt(data.subledger_value)}</h4>
                <span className="text-secondary fs-11 mt-1">Physical & system stock balance</span>
              </div>

              <div className="d-flex flex-column align-items-center justify-content-center flex-fill px-2" style={{ minWidth: 180 }}>
                <div className={`rounded-circle p-2 border d-flex align-items-center justify-content-center ${reconciled ? 'border-success text-success bg-soft-success' : 'border-danger text-danger bg-soft-danger'}`}>
                  <IconifyIcon icon={reconciled ? 'solar:check-circle-bold' : 'solar:danger-bold'} className="fs-20" />
                </div>
                {Number(data.difference) !== 0 && (
                  <div className="text-center mt-2">
                    <span className="text-secondary fw-semibold fs-11">Reconciliation Gap</span>
                    <div className="font-monospace fw-bold text-danger fs-13">{fmt(data.difference)}</div>
                  </div>
                )}
              </div>

              <div className="d-flex flex-column justify-content-center p-3 rounded-4 border text-center flex-fill" style={{ background: isDark ? 'rgba(16,185,129,0.05)' : 'rgba(16,185,129,0.03)', minWidth: 220 }}>
                <div className="d-flex align-items-center justify-content-center gap-2 mb-2">
                  <div className="bg-soft-success p-2 rounded-3 text-success"><IconifyIcon icon="solar:wallet-bold" className="fs-20" /></div>
                  <span className="text-dark fw-bold fs-12 text-uppercase">General Ledger</span>
                </div>
                <h4 className="mb-0 fw-bold text-success font-monospace" style={{ fontFamily: 'Outfit, sans-serif' }}>{fmt(data.gl_inventory_value)}</h4>
                <span className="text-secondary fs-11 mt-1">{data.inventory_account_count} inventory accounts</span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-top">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="text-secondary fw-bold fs-11 text-uppercase">Valuation Weight Ratio</span>
                <span className="text-secondary fs-11">Subledger vs GL</span>
              </div>
              <div className="progress rounded-pill overflow-hidden" style={{ height: 8, background: isDark ? '#374151' : '#f3f4f6' }}>
                <div className="progress-bar bg-primary" style={{ width: `${subPct}%` }} />
                <div className="progress-bar bg-success" style={{ width: `${glPct}%` }} />
              </div>
              <div className="d-flex justify-content-between mt-1 fs-11 text-secondary fw-semibold">
                <span>Subledger: {subPct.toFixed(1)}%</span>
                <span>GL: {glPct.toFixed(1)}%</span>
              </div>
            </div>

            {data.note && (
              <div className="mt-4 p-3 bg-light rounded-4 text-muted fs-12 lh-base border border-dashed">
                <div className="d-flex align-items-start gap-2">
                  <IconifyIcon icon="solar:info-square-bold" className="mt-0.5 fs-16 text-primary flex-shrink-0" />
                  <span>{data.note}</span>
                </div>
              </div>
            )}
          </CardBody>
        </Card>
      ) : (
        <div className="text-center py-5 text-muted">No reconciliation data.</div>
      )}
    </div>
  )
}

export default GLReconciliationReport
