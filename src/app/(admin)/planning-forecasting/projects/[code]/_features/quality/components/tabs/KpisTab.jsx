import { useCallback, useEffect, useState } from 'react'
import { Col, Row, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import KpiStat from '@/components/planning/KpiStat'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import { qualityKpiApi } from '../../qualityApi'

const KpisTab = ({ companyId, projectCode, can }) => {
  const [kpis, setKpis] = useState(null)
  const [conc, setConc] = useState(null)
  const [loading, setLoading] = useState(false)
  const [computing, setComputing] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [k, c] = await Promise.all([
        qualityKpiApi.fetch(companyId, projectCode).then((d) => d?.data || d).catch(() => null),
        qualityKpiApi.costOfNonconformance(companyId, projectCode).then((d) => d?.data || d).catch(() => null),
      ])
      setKpis(k)
      setConc(c)
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, projectCode])

  useEffect(() => {
    load()
  }, [load])

  const compute = async () => {
    setComputing(true)
    try {
      await qualityKpiApi.compute({ company_id: companyId, project: projectCode })
      showToast('KPIs computed.', 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Compute failed.', 'danger')
    } finally {
      setComputing(false)
    }
  }

  const rows = Array.isArray(kpis) ? kpis : Array.isArray(kpis?.results) ? kpis.results : Array.isArray(kpis?.kpis) ? kpis.kpis : []
  const concTotal = conc?.total ?? conc?.total_cost ?? conc?.cost_of_nonconformance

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
          {concTotal != null && (
            <Row className="g-3 mb-3">
              <Col md={4}>
                <KpiStat label="Cost of Non-conformance" value={formatAmount(concTotal)} icon="solar:bill-cross-broken" variant="danger" />
              </Col>
            </Row>
          )}
          {rows.length === 0 ? (
            <InfoAlert variant="info" className="mb-0">
              No KPIs yet. Click Compute to generate the current snapshot.
            </InfoAlert>
          ) : (
            <Table responsive bordered hover className="align-middle mb-0">
              <thead className="bg-light-subtle">
                <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                  <th>KPI</th>
                  <th className="text-end">Value</th>
                  <th>As of</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((k, i) => (
                  <tr key={k.id || i}>
                    <td className="fw-medium text-capitalize">
                      {(k.kpi_type || k.name || k.metric || 'KPI').replace(/_/g, ' ')}
                    </td>
                    <td className="text-end">
                      {k.value ?? k.kpi_value ?? '—'}
                      {k.unit ? ` ${k.unit}` : ''}
                    </td>
                    <td className="small">
                      {k.as_of_date || k.computed_at ? formatDate(k.as_of_date || k.computed_at) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </>
      )}
    </>
  )
}

export default KpisTab
