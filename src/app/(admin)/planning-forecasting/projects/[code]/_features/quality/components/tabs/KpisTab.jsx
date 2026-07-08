import { useCallback, useEffect, useState } from 'react'
import { Col, Row, Spinner, Table, Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import KpiStat from '@/components/planning/KpiStat'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import { qualityKpiApi } from '../../qualityApi'

const KpisTab = ({ projectCode, can }) => {
  const [kpis, setKpis] = useState(null)
  const [loading, setLoading] = useState(false)
  const [computing, setComputing] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const k = await qualityKpiApi.fetch(projectCode).then((d) => d?.data || d).catch(() => null)
      setKpis(k)
    } catch (err) {
      showToast(err.message || 'Failed to fetch KPIs.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [projectCode])

  useEffect(() => {
    load()
  }, [load])

  const compute = async () => {
    setComputing(true)
    try {
      await qualityKpiApi.compute({ project: projectCode })
      showToast('KPIs computed successfully.', 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Compute failed.', 'danger')
    } finally {
      setComputing(false)
    }
  }

  const rows = Array.isArray(kpis?.results) ? kpis.results : []
  const latest = rows[0] || null

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="text-muted small">Quality KPIs (defect density, first-pass yield, cost of non-conformance).</span>
        {can.update && (
          <AppButton variant="soft-primary" size="sm" icon="solar:refresh-broken" loading={computing} onClick={compute}>
            Compute
          </AppButton>
        )}
      </div>
      {loading ? (
        <div className="text-center py-4 text-muted">
          <Spinner animation="border" size="sm" />
        </div>
      ) : (
        <>
          {rows.length === 0 ? (
            <InfoAlert variant="info" className="mb-0">
              No KPIs yet. Click Compute to generate the current snapshot.
            </InfoAlert>
          ) : (
            <>
              {latest && (
                <Row className="g-3 mb-4">
                  <Col xl={2} lg={4} sm={6}>
                    <KpiStat
                      label="Non-conformance Cost"
                      value={formatAmount(latest.cost_of_nonconformance)}
                      icon="solar:bill-cross-broken"
                      variant="danger"
                    />
                  </Col>
                  <Col xl={2} lg={4} sm={6}>
                    <KpiStat
                      label="Defect Density"
                      value={latest.defect_density}
                      sub="per KLOC"
                      icon="solar:bug-minimalistic-broken"
                      variant="warning"
                    />
                  </Col>
                  <Col xl={2} lg={4} sm={6}>
                    <KpiStat
                      label="First Pass Yield"
                      value={`${latest.first_pass_yield}%`}
                      icon="solar:verified-check-broken"
                      variant="success"
                    />
                  </Col>
                  <Col xl={2} lg={4} sm={6}>
                    <KpiStat
                      label="Inspection Pass Rate"
                      value={`${latest.inspection_pass_rate}%`}
                      icon="solar:checklist-minimalistic-broken"
                      variant="info"
                    />
                  </Col>
                  <Col xl={2} lg={4} sm={6}>
                    <KpiStat
                      label="NCR / CAPA Closure"
                      value={`${latest.ncr_closure_rate}% / ${latest.capa_closure_rate}%`}
                      icon="solar:clipboard-check-broken"
                      variant="primary"
                    />
                  </Col>
                  <Col xl={2} lg={4} sm={6}>
                    <KpiStat
                      label="Defects / NCRs"
                      value={`${latest.open_defects} / ${latest.ncr_count}`}
                      sub={`${latest.critical_defects} critical, ${latest.rework_pct}% rework`}
                      icon="solar:shield-warning-broken"
                      variant="secondary"
                    />
                  </Col>
                </Row>
              )}

              <h5 className="mt-4 mb-3 text-dark fw-bold">KPI Snapshots History</h5>
              
              <Table responsive bordered hover className="align-middle mb-0">
                <thead className="bg-light-subtle">
                  <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                    <th className="text-center">As of Date</th>
                    <th className="text-center">Defect Density</th>
                    <th className="text-center">First Pass Yield</th>
                    <th className="text-center">Rework Rate</th>
                    <th className="text-center">Inspection Pass Rate</th>
                    <th className="text-center">NCR Closure Rate</th>
                    <th className="text-center">CAPA Closure Rate</th>
                    <th className="text-center">Defects (Critical)</th>
                    <th className="text-center">NCR Count</th>
                    <th className="text-end">Cost of Non-conformance</th>
                    <th className="text-center">Computed At</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((k, i) => (
                    <tr key={k.id || i}>
                      <td className="text-center font-monospace small">
                        {k.as_of_date ? formatDate(k.as_of_date) : '—'}
                      </td>
                      <td className="text-center font-monospace">
                        {k.defect_density ? `${k.defect_density} / KLOC` : '—'}
                      </td>
                      <td className="text-center font-monospace">
                        {k.first_pass_yield ? `${k.first_pass_yield}%` : '—'}
                      </td>
                      <td className="text-center font-monospace">
                        {k.rework_pct ? `${k.rework_pct}%` : '—'}
                      </td>
                      <td className="text-center font-monospace">
                        {k.inspection_pass_rate ? `${k.inspection_pass_rate}%` : '—'}
                      </td>
                      <td className="text-center font-monospace">
                        {k.ncr_closure_rate ? `${k.ncr_closure_rate}%` : '—'}
                      </td>
                      <td className="text-center font-monospace">
                        {k.capa_closure_rate ? `${k.capa_closure_rate}%` : '—'}
                      </td>
                      <td className="text-center">
                        <Badge bg="light" className="text-dark border-light-subtle rounded-pill font-monospace">
                          {k.open_defects ?? 0} ({k.critical_defects ?? 0})
                        </Badge>
                      </td>
                      <td className="text-center">
                        <Badge bg="light" className="text-dark border-light-subtle rounded-pill font-monospace">
                          {k.ncr_count ?? 0}
                        </Badge>
                      </td>
                      <td className="text-end font-monospace text-danger fw-semibold">
                        {k.cost_of_nonconformance != null ? formatAmount(k.cost_of_nonconformance) : '—'}
                      </td>
                      <td className="text-center text-muted small">
                        {k.computed_at ? new Date(k.computed_at).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </>
          )}
        </>
      )}
    </>
  )
}

export default KpisTab
