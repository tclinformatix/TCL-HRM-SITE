'use client'

import { useEffect, useState, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { Badge, Card, CardBody, Col, Row, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import InfoAlert from '@/components/ui/InfoAlert'
import { formatAmount } from '@/utils/numberFormatter'
import { riskApi, riskAnalyticsApi } from '../../utils/riskApi'

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false })

const scoreVariant = (s) => (s >= 15 ? 'danger' : s >= 8 ? 'warning' : s > 0 ? 'success' : 'secondary')

export default function MatrixTab({ projectCode, companyId }) {
  const [risks, setRisks] = useState([])
  const [exposure, setExposure] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    Promise.all([
      riskApi.list(companyId, projectCode).then((d) => d?.results || []).catch(() => []),
      riskAnalyticsApi.exposure(companyId, projectCode).then((d) => d?.data || d).catch(() => null),
    ])
      .then(([r, e]) => {
        setRisks(r)
        setExposure(e)
      })
      .finally(() => setLoading(false))
  }, [companyId, projectCode])

  const series = useMemo(() => {
    const grid = {}
    for (let p = 1; p <= 5; p++) {
      grid[p] = {}
      for (let i = 1; i <= 5; i++) grid[p][i] = 0
    }
    risks.forEach((r) => {
      const p = r.probability_level
      const i = r.impact_level
      if (grid[p] && grid[p][i] !== undefined) grid[p][i] += 1
    })
    return [5, 4, 3, 2, 1].map((p) => ({
      name: `P${p}`,
      data: [1, 2, 3, 4, 5].map((i) => ({ x: `I${i}`, y: grid[p][i] })),
    }))
  }, [risks])

  const options = useMemo(
    () => ({
      chart: { type: 'heatmap', toolbar: { show: false }, fontFamily: 'inherit' },
      dataLabels: { enabled: true },
      plotOptions: {
        heatmap: {
          radius: 4,
          colorScale: {
            ranges: [
              { from: 0, to: 0, color: '#eef0f3' },
              { from: 1, to: 1, color: '#5cc184' },
              { from: 2, to: 3, color: '#f0934e' },
              { from: 4, to: 999, color: '#e96767' },
            ],
          },
        },
      },
      legend: { show: false },
    }),
    []
  )

  return (
    <>
      {loading ? (
        <div className="text-center py-4 text-muted">
          <Spinner animation="border" size="sm" />
        </div>
      ) : (
        <Row className="g-3">
          <Col lg={7}>
            <h6 className="fw-semibold d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:fire-broken" className="text-danger" />
              Probability × Impact
            </h6>
            {risks.length === 0 ? (
              <InfoAlert variant="info" className="mb-0">No risks to plot.</InfoAlert>
            ) : (
              <ReactApexChart options={options} series={series} type="heatmap" height={320} />
            )}
          </Col>
          <Col lg={5}>
            <h6 className="fw-semibold d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:bolt-broken" className="text-warning" />
              Exposure
            </h6>
            <Card className="border">
              <CardBody className="py-2">
                <div className="d-flex justify-content-between">
                  <span className="text-muted small">Total schedule exposure</span>
                  <span className="fw-semibold">
                    {exposure?.total_schedule_days ?? exposure?.total_exposure_days ?? '—'} d
                  </span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted small">Total cost exposure</span>
                  <span className="fw-semibold">
                    {exposure?.total_cost != null
                      ? formatAmount(exposure.total_cost)
                      : exposure?.total_cost_exposure != null
                      ? formatAmount(exposure.total_cost_exposure)
                      : '—'}
                  </span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted small">Open risks</span>
                  <span className="fw-semibold">
                    {exposure?.open_count ?? risks.filter((r) => r.status !== 'closed').length}
                  </span>
                </div>
              </CardBody>
            </Card>
            {Array.isArray(exposure?.top_risks) && exposure.top_risks.length > 0 && (
              <div className="mt-2">
                <div className="text-muted small mb-1">Top risks</div>
                {exposure.top_risks.slice(0, 5).map((t, idx) => (
                  <div key={t.id || idx} className="d-flex justify-content-between border rounded px-2 py-1 mb-1">
                    <span className="fs-13">{t.title || t.risk_ref}</span>
                    <Badge bg={scoreVariant(Number(t.inherent_score) || 0)}>
                      {t.inherent_score ?? '—'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Col>
        </Row>
      )}
    </>
  )
}
