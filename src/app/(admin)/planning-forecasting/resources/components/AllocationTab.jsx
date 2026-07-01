'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { Badge, Card, CardBody, Col, Form, Row, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { showToast } from '@/utils/toast'
import { capacityApi } from '../utils/resourceApi'

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false })

const isoOffset = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10) }

/** Allocation heatmap (resource × day utilisation %) + the resource conflict register. */
const AllocationTab = ({ companyId, can }) => {
  const [from, setFrom] = useState(isoOffset(0))
  const [to, setTo] = useState(isoOffset(13))
  const [heatmap, setHeatmap] = useState(null)
  const [loading, setLoading] = useState(false)
  const [conflicts, setConflicts] = useState([])
  const [confLoading, setConfLoading] = useState(false)

  const loadHeatmap = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try { const data = await capacityApi.heatmap(companyId, { from, to }); setHeatmap(data?.data || data) }
    catch (err) { showToast(err.message || 'Failed to load heatmap.', 'danger'); setHeatmap(null) } finally { setLoading(false) }
  }, [companyId, from, to])

  const loadConflicts = useCallback(async () => {
    if (!companyId) return
    setConfLoading(true)
    try { const data = await capacityApi.conflicts(companyId); setConflicts(data?.results || data || []) }
    catch (err) { showToast(err.message || 'Failed to load conflicts.', 'danger') } finally { setConfLoading(false) }
  }, [companyId])

  useEffect(() => { loadHeatmap() }, [loadHeatmap])
  useEffect(() => { loadConflicts() }, [loadConflicts])

  const series = useMemo(() => {
    const rows = heatmap?.rows || []
    return rows.map((r) => ({ name: r.resource_name, data: (r.cells || []).map((c) => ({ x: c.date?.slice(5) || c.date, y: Math.round(Number(c.utilisation_pct) || 0) })) }))
  }, [heatmap])

  const options = useMemo(() => ({
    chart: { type: 'heatmap', toolbar: { show: false }, fontFamily: 'inherit' },
    dataLabels: { enabled: false },
    colors: ['#604ae3'],
    plotOptions: {
      heatmap: {
        radius: 2,
        colorScale: {
          ranges: [
            { from: 0, to: 0, color: '#eef0f3', name: 'idle' },
            { from: 1, to: 80, color: '#5cc184', name: 'healthy' },
            { from: 81, to: 100, color: '#f0934e', name: 'high' },
            { from: 101, to: 1000, color: '#e96767', name: 'over' },
          ],
        },
      },
    },
    xaxis: { type: 'category' },
    legend: { position: 'top' },
  }), [])

  const resolveConflict = async (c) => {
    try { await capacityApi.resolveConflict(c.id, {}); showToast('Conflict resolved.', 'success'); loadConflicts() }
    catch (err) { showToast(err.message || 'Failed to resolve.', 'danger') }
  }

  if (!companyId) return <InfoAlert variant="info">Select a company to view allocation.</InfoAlert>

  return (
    <>
      <Card className="border mb-3">
        <CardBody>
          <Row className="g-2 align-items-end mb-3">
            <Col xs="auto"><span className="fw-semibold fs-13 d-flex align-items-center gap-1"><IconifyIcon icon="solar:fire-broken" className="text-primary" />Utilisation heatmap</span></Col>
            <Col xs={6} sm={3} md={2}><Form.Label className="mb-1 small">From</Form.Label><Form.Control size="sm" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Col>
            <Col xs={6} sm={3} md={2}><Form.Label className="mb-1 small">To</Form.Label><Form.Control size="sm" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Col>
            <Col xs="auto"><AppButton variant="soft-primary" size="sm" icon="solar:refresh-broken" loading={loading} onClick={loadHeatmap}>Refresh</AppButton></Col>
          </Row>
          {loading ? (
            <div className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />Loading…</div>
          ) : series.length === 0 ? (
            <InfoAlert variant="info" className="mb-0">No resources/utilisation in this window.</InfoAlert>
          ) : (
            <ReactApexChart options={options} series={series} type="heatmap" height={Math.min(120 + series.length * 36, 560)} />
          )}
        </CardBody>
      </Card>

      <Card className="border">
        <CardBody>
          <div className="d-flex justify-content-between align-items-center mb-2">
            <h6 className="mb-0 fw-semibold d-flex align-items-center gap-2"><IconifyIcon icon="solar:danger-triangle-broken" className="text-danger" />Conflicts</h6>
            <AppButton variant="soft-secondary" size="sm" icon="solar:refresh-broken" loading={confLoading} onClick={loadConflicts}>Refresh</AppButton>
          </div>
          {confLoading ? (
            <div className="text-muted small"><Spinner size="sm" animation="border" className="me-2" />Loading…</div>
          ) : conflicts.length === 0 ? (
            <span className="text-muted small">No conflicts detected.</span>
          ) : (
            <Table responsive bordered hover className="align-middle mb-0">
              <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Resource</th><th>Type</th><th>Severity</th><th>Status</th>{can.update && <th className="text-end">Actions</th>}</tr></thead>
              <tbody>
                {conflicts.map((c) => (
                  <tr key={c.id}>
                    <td>{c.resource_name || c.resource || '—'}</td>
                    <td className="text-capitalize">{(c.conflict_type || '').replace(/_/g, ' ') || '—'}</td>
                    <td><Badge bg={c.severity === 'high' || c.severity === 'critical' ? 'danger' : c.severity === 'medium' ? 'warning' : 'secondary'} className="text-capitalize">{c.severity || '—'}</Badge></td>
                    <td className="text-capitalize">{c.status || '—'}</td>
                    {can.update && <td className="text-end">{c.status !== 'resolved' && <AppButton variant="soft-success" size="sm" icon="solar:check-circle-broken" onClick={() => resolveConflict(c)}>Resolve</AppButton>}</td>}
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </CardBody>
      </Card>
    </>
  )
}

export default AllocationTab
