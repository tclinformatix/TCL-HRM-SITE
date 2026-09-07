'use client'

import { useEffect, useState, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { Badge, Card, CardBody, Col, Row, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import InfoAlert from '@/components/ui/InfoAlert'
import { formatAmount } from '@/utils/numberFormatter'
import { useChartTheme } from '@/components/dashboard/dashboardHelpers'
import { riskApi, riskAnalyticsApi } from '../../utils/riskApi'

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false })

const scoreVariant = (s) => (s >= 15 ? 'danger' : s >= 8 ? 'warning' : s > 0 ? 'success' : 'secondary')

export default function MatrixTab({ projectCode }) {
  const [risks, setRisks] = useState([])
  const [exposure, setExposure] = useState(null)
  const [loading, setLoading] = useState(false)
  const { isDark } = useChartTheme()

  useEffect(() => {
    setLoading(true)
    Promise.all([
      riskApi.list(projectCode).then((d) => d?.results || []).catch(() => []),
      riskAnalyticsApi.exposure(projectCode).then((d) => d?.data || d).catch(() => null),
    ])
      .then(([r, e]) => {
        setRisks(r)
        setExposure(e)
      })
      .finally(() => setLoading(false))
  }, [projectCode])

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
      chart: {
        type: 'heatmap',
        toolbar: { show: false },
        fontFamily: 'inherit',
        background: 'transparent',
      },
      dataLabels: {
        enabled: true,
        style: {
          fontSize: '13px',
          fontWeight: '600',
          colors: [isDark ? '#f8fafc' : '#1e293b'],
        },
        formatter: function (val) {
          return val > 0 ? val : ''
        },
      },
      theme: {
        mode: isDark ? 'dark' : 'light',
      },
      plotOptions: {
        heatmap: {
          radius: 6,
          enableShades: false,
          colorScale: {
            ranges: [
              { from: 0, to: 0, color: isDark ? '#1e293b' : '#f8f9fa', foreColor: isDark ? '#64748b' : '#a1a8b3' },
              { from: 1, to: 1, color: '#5cc184', foreColor: '#ffffff' },
              { from: 2, to: 3, color: '#f0934e', foreColor: '#ffffff' },
              { from: 4, to: 999, color: '#e96767', foreColor: '#ffffff' },
            ],
          },
        },
      },
      legend: { show: false },
      stroke: {
        width: 3,
        colors: [isDark ? '#1a2232' : '#ffffff'],
      },
      xaxis: {
        type: 'category',
        labels: {
          style: {
            fontSize: '11px',
            fontWeight: 600,
            colors: isDark ? '#94a3b8' : '#64748b',
          },
        },
      },
      yaxis: {
        labels: {
          style: {
            fontSize: '11px',
            fontWeight: 600,
            colors: isDark ? '#94a3b8' : '#64748b',
          },
        },
      },
      tooltip: {
        theme: isDark ? 'dark' : 'light',
      },
    }),
    [isDark]
  )

  return (
    <>
      {loading ? (
        <div className="text-center py-5 text-muted">
          <Spinner animation="border" size="sm" className="me-2" /> Loading matrix data...
        </div>
      ) : (
        <Row className="g-4">
          <Col lg={7}>
            <div className="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2">
              <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:fire-broken" className="text-danger fs-18" />
                Probability × Impact Heatmap
              </h6>
            </div>
            {risks.length === 0 ? (
              <InfoAlert variant="info" className="mb-0">No risks logged to plot.</InfoAlert>
            ) : (
              <div className="bg-light-subtle rounded border p-3">
                <ReactApexChart options={options} series={series} type="heatmap" height={340} />
              </div>
            )}
          </Col>
          <Col lg={5}>
            <div className="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2">
              <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:bolt-broken" className="text-warning fs-18" />
                Exposure Summary
              </h6>
            </div>

            <Row className="g-3 mb-3">
              <Col xs={12} sm={6}>
                <Card className="border shadow-none h-100 bg-light bg-opacity-25">
                  <CardBody className="p-3">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <span className="text-muted fw-semibold small">Score Exposure</span>
                      <div className="bg-soft-primary p-1.5 rounded">
                        <IconifyIcon icon="solar:chart-2-broken" className="text-primary fs-16" />
                      </div>
                    </div>
                    <h5 className="fw-bold mb-1 text-dark">
                      {exposure?.score_exposure != null
                        ? Number(exposure.score_exposure).toLocaleString(undefined, {
                            minimumFractionDigits: 3,
                            maximumFractionDigits: 3,
                          })
                        : '—'}
                    </h5>
                    <span className="text-muted fs-11">Total accumulated risk score</span>
                  </CardBody>
                </Card>
              </Col>
              
              <Col xs={12} sm={6}>
                <Card className="border shadow-none h-100 bg-light bg-opacity-25">
                  <CardBody className="p-3">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <span className="text-muted fw-semibold small">Cost Exposure</span>
                      <div className="bg-soft-success p-1.5 rounded">
                        <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-success fs-16" />
                      </div>
                    </div>
                    <h5 className="fw-bold mb-1 text-dark">
                      {exposure?.cost_impact_total != null
                        ? formatAmount(exposure.cost_impact_total)
                        : exposure?.total_cost != null
                        ? formatAmount(exposure.total_cost)
                        : '—'}
                    </h5>
                    <span className="text-muted fs-11">Estimated cost impact exposure</span>
                  </CardBody>
                </Card>
              </Col>

              <Col xs={12}>
                <Card className="border shadow-none bg-light bg-opacity-25">
                  <CardBody className="p-3">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <span className="text-muted fw-semibold small">Risk Count</span>
                      <div className="bg-soft-warning p-1.5 rounded">
                        <IconifyIcon icon="solar:shield-warning-broken" className="text-warning fs-16" />
                      </div>
                    </div>
                    <h5 className="fw-bold mb-1 text-dark">
                      {exposure?.risk_count ?? risks.length} <span className="fs-12 fw-normal text-muted">Risks Plotted</span>
                    </h5>
                    <span className="text-muted fs-11">Total threat count logged in project</span>
                  </CardBody>
                </Card>
              </Col>
            </Row>

            {Array.isArray(exposure?.top_risks) && exposure.top_risks.length > 0 && (
              <Card className="border">
                <CardBody className="p-3">
                  <h6 className="fw-semibold text-dark mb-3 d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:ranking-broken" className="text-danger fs-16" />
                    Top Critical Threats
                  </h6>
                  <div className="d-flex flex-column gap-2">
                    {exposure.top_risks.slice(0, 5).map((t, idx) => {
                      const score = Number(t.residual_score || t.inherent_score) || 0
                      return (
                        <div
                          key={t.id || idx}
                          className="d-flex align-items-center justify-content-between p-2 rounded border bg-light bg-opacity-10"
                        >
                          <div className="d-flex align-items-center gap-2">
                            <Badge bg="light" className="text-muted border font-monospace">
                              {t.risk_ref}
                            </Badge>
                            <span className="fs-13 fw-semibold text-dark text-truncate" style={{ maxWidth: '160px' }}>
                              {t.title}
                            </span>
                          </div>
                          <div className="d-flex align-items-center gap-2">
                            {t.exposure != null && (
                              <span className="fs-11 text-muted font-monospace me-1">
                                Exp: {Number(t.exposure).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                              </span>
                            )}
                            <Badge bg={scoreVariant(score)} className="px-2 py-1 fs-11 font-monospace">
                              Score: {score}
                            </Badge>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardBody>
              </Card>
            )}
          </Col>
        </Row>
      )}
    </>
  )
}
