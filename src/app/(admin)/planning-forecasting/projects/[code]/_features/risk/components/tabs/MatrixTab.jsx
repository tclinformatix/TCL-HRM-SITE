'use client'

import { useMemo } from 'react'
import dynamic from 'next/dynamic'
import { useQuery } from '@tanstack/react-query'
import { Badge, Card, CardBody, Col, Row, Spinner } from 'react-bootstrap'
import ChartPanel from '@/components/planning/ChartPanel'
import InfoAlert from '@/components/ui/InfoAlert'
import { fmtMoney } from '@/components/planning/planningFormat'
import { useChartTheme } from '@/components/dashboard/dashboardHelpers'
import { riskApi, riskAnalyticsApi } from '../../utils/riskApi'
import { IconifyIcon, formatMoney } from '@/core'

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false })

const scoreVariant = (s) => (s >= 15 ? 'danger' : s >= 8 ? 'warning' : s > 0 ? 'success' : 'secondary')

/** Severity bands over probability × impact (1-25), the standard PMI split. */
const BANDS = [
  { max: 4, label: 'Low', rgb: '92, 193, 132' },
  { max: 9, label: 'Moderate', rgb: '240, 192, 78' },
  { max: 14, label: 'High', rgb: '240, 147, 78' },
  { max: 25, label: 'Critical', rgb: '233, 103, 103' },
]
const bandOf = (score) => BANDS.find((b) => score <= b.max) || BANDS[BANDS.length - 1]

export default function MatrixTab({ projectCode }) {
  const { isDark } = useChartTheme()

  const { data, isLoading: loading } = useQuery({
    queryKey: ['pf-risk-matrix', projectCode],
    queryFn: async () => {
      const [risks, exposure] = await Promise.all([
        riskApi.list(projectCode).then((d) => d?.results || []).catch(() => []),
        riskAnalyticsApi.exposure(projectCode).then((d) => d?.data || d).catch(() => null),
      ])
      return { risks, exposure }
    },
    enabled: Boolean(projectCode),
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  })

  const risks = useMemo(() => data?.risks || [], [data])
  const exposure = data?.exposure ?? null

  // The register call and the exposure call both answer for this project, so
  // they agree; prefer the register, which is what the heatmap itself plots.
  const plotted = risks.length || exposure?.risk_count || 0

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
      // `y` is the cell's SEVERITY (probability × impact), which is what the
      // colour scale reads; the count is printed by the data label instead.
      // Colouring by population — what this did before — painted a single
      // P5×I5 catastrophe green and four trivial P1×I1 risks red, inverting
      // the one thing a risk matrix exists to show.
      data: [1, 2, 3, 4, 5].map((i) => ({ x: `I${i}`, y: p * i })),
    }))
  }, [risks])

  /** Counts, addressed the way Apex hands back a cell: [seriesIndex][pointIndex]. */
  const counts = useMemo(() => {
    const grid = {}
    risks.forEach((r) => {
      const key = `${r.probability_level}:${r.impact_level}`
      grid[key] = (grid[key] || 0) + 1
    })
    return (seriesIndex, dataPointIndex) => grid[`${5 - seriesIndex}:${dataPointIndex + 1}`] || 0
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
        formatter: (val, opts) => {
          const n = counts(opts.seriesIndex, opts.dataPointIndex)
          return n > 0 ? n : ''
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
            ranges: BANDS.map((b, idx) => ({
              from: idx === 0 ? 0 : BANDS[idx - 1].max + 1,
              to: b.max,
              color: `rgb(${b.rgb})`,
              foreColor: '#ffffff',
            })),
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
        y: {
          formatter: (val, { seriesIndex, dataPointIndex }) => {
            const n = counts(seriesIndex, dataPointIndex)
            return `${n} risk${n === 1 ? '' : 's'} · ${bandOf(val).label} (score ${val})`
          },
        },
      },
    }),
    [isDark, counts]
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
              <ChartPanel
                title="Probability × impact heatmap"
                subtitle={`${plotted} ${plotted === 1 ? 'risk' : 'risks'} plotted`}
                scope={projectCode}
                className="bg-light-subtle">
                <ReactApexChart options={options} series={series} type="heatmap" height={340} />
                {/* Severity is encoded in colour, so it is also written down:
                    colour alone is not a legible encoding. */}
                <div className="d-flex flex-wrap justify-content-center gap-3 pt-1">
                  {BANDS.map((b, idx) => (
                    <span key={b.label} className="d-inline-flex align-items-center gap-1"
                      style={{ fontSize: '0.7rem' }}>
                      <span className="rounded-1 flex-shrink-0"
                        style={{ width: '10px', height: '10px', backgroundColor: `rgb(${b.rgb})` }} />
                      <span className="text-body">{b.label}</span>
                      <span className="text-muted">
                        {idx === 0 ? `≤${b.max}` : `${BANDS[idx - 1].max + 1}–${b.max}`}
                      </span>
                    </span>
                  ))}
                </div>
              </ChartPanel>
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
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                      <span className="text-muted fw-semibold small text-truncate min-w-0">Score Exposure</span>
                      <div className="bg-soft-primary p-1.5 rounded flex-shrink-0">
                        <IconifyIcon icon="solar:chart-2-broken" className="text-primary fs-16" />
                      </div>
                    </div>
                    <h5 className="fw-bold mb-1 text-dark text-truncate"
                      title={exposure?.score_exposure != null
                        ? Number(exposure.score_exposure).toLocaleString() : undefined}>
                      {exposure?.score_exposure != null ? fmtMoney(exposure.score_exposure) : '—'}
                    </h5>
                    {/* Not a sum of scores -- the engine defines it as
                        Σ(residual score × cost impact), so it lands in the
                        millions and "Total accumulated risk score" read as a
                        calculation bug. */}
                    <span className="text-muted fs-11">Σ residual score × cost impact</span>
                  </CardBody>
                </Card>
              </Col>
              
              <Col xs={12} sm={6}>
                <Card className="border shadow-none h-100 bg-light bg-opacity-25">
                  <CardBody className="p-3">
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                      <span className="text-muted fw-semibold small text-truncate min-w-0">Cost Exposure</span>
                      <div className="bg-soft-success p-1.5 rounded flex-shrink-0">
                        <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-success fs-16" />
                      </div>
                    </div>
                    <h5 className="fw-bold mb-1 text-dark text-truncate"
                      title={exposure?.cost_impact_total != null
                        ? Number(exposure.cost_impact_total).toLocaleString() : undefined}>
                      {exposure?.cost_impact_total != null
                        ? formatMoney(exposure.cost_impact_total)
                        : exposure?.total_cost != null
                        ? formatMoney(exposure.total_cost)
                        : '—'}
                    </h5>
                    <span className="text-muted fs-11">Estimated cost impact exposure</span>
                  </CardBody>
                </Card>
              </Col>

              <Col xs={12}>
                <Card className="border shadow-none bg-light bg-opacity-25">
                  <CardBody className="p-3">
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                      <span className="text-muted fw-semibold small text-truncate min-w-0">Risk Count</span>
                      <div className="bg-soft-warning p-1.5 rounded flex-shrink-0">
                        <IconifyIcon icon="solar:shield-warning-broken" className="text-warning fs-16" />
                      </div>
                    </div>
                    <h5 className="fw-bold mb-1 text-dark">
                      {plotted} <span className="fs-12 fw-normal text-muted">{plotted === 1 ? 'Risk' : 'Risks'} Plotted</span>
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
                        // The ref and title take whatever room is left and
                        // truncate; the figures never shrink and never wrap
                        // mid-number. The row used to be two rigid groups with a
                        // hardcoded 160px title, so in this narrow right-hand
                        // column the score badge was pushed straight out through
                        // the card's edge.
                        <div
                          key={t.id || idx}
                          className="d-flex flex-wrap align-items-center gap-2 p-2 rounded border bg-light bg-opacity-10"
                        >
                          <div className="d-flex align-items-center gap-2 min-w-0 flex-grow-1">
                            <Badge bg="light" className="text-muted border font-monospace flex-shrink-0">
                              {t.risk_ref}
                            </Badge>
                            <span className="fs-13 fw-semibold text-dark text-truncate min-w-0" title={t.title}>
                              {t.title}
                            </span>
                          </div>
                          <div className="d-flex align-items-center gap-2 flex-shrink-0 ms-auto">
                            {t.exposure != null && (
                              <span className="fs-11 text-muted font-monospace text-nowrap">
                                Exp: {Number(t.exposure).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                              </span>
                            )}
                            <Badge bg={scoreVariant(score)} className="px-2 py-1 fs-11 font-monospace text-nowrap">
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
