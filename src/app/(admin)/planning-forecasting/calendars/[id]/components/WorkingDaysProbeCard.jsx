'use client'

import { useMemo, useState } from 'react'
import { Card, CardBody, Col, Collapse, Row } from 'react-bootstrap'
import { useMutation } from '@tanstack/react-query'
import {
  AppBadge,
  AppButton,
  IconifyIcon,
  UniversalDatePicker,
  showToast,
} from '@/core'
import { calendarApi } from '../../utils/calendarApi'
import { MONTH_NAMES, groupDatesByMonth } from '../../utils/calendarUtils'

export default function WorkingDaysProbeCard({ calendarId }) {
  const [probeFrom, setProbeFrom] = useState('')
  const [probeTo, setProbeTo] = useState('')
  const [probeResult, setProbeResult] = useState(null)
  const [showProbeDates, setShowProbeDates] = useState(false)

  const probeMutation = useMutation({
    mutationFn: ({ from, to }) => calendarApi.workingDays(calendarId, from, to),
    onSuccess: (res) => {
      const data = res?.data ?? res
      let dates = []
      if (Array.isArray(data?.working_days)) {
        dates = data.working_days
      } else if (Array.isArray(data)) {
        dates = data
      }
      const count =
        data?.working_day_count ??
        data?.count ??
        dates.length ??
        (typeof data === 'number' ? data : 0)
      setProbeResult({ count, dates })
      setShowProbeDates(false)
    },
    onError: (err) => {
      showToast(err?.message || 'Probe failed.', 'danger')
    },
  })

  const handleRunProbe = () => {
    if (!probeFrom || !probeTo) {
      showToast('Pick a from and to date.', 'danger')
      return
    }
    probeMutation.mutate({ from: probeFrom, to: probeTo })
  }

  const groupedDates = useMemo(
    () => (probeResult?.dates?.length ? groupDatesByMonth(probeResult.dates) : {}),
    [probeResult?.dates]
  )
  const sortedYears = useMemo(() => Object.keys(groupedDates).sort(), [groupedDates])

  return (
    <Card className="border bg-light-subtle mb-3">
      <CardBody className="py-2 px-3">
        <Row className="g-3 align-items-center justify-content-between">
          <Col xs={12} lg="auto" className="d-flex align-items-center">
            <span className="fw-semibold fs-13 d-flex align-items-center gap-2 text-dark">
              <IconifyIcon icon="solar:calculator-broken" className="fs-18 text-primary" />
              Working-Days Probe
            </span>
          </Col>
          <Col xs={12} lg="auto" className="d-flex align-items-center gap-3 flex-wrap">
            <div className="d-flex align-items-center gap-2">
              <span className="text-muted small">From</span>
              <UniversalDatePicker
                size="sm"
                type="date"
                value={probeFrom}
                onChange={(e) => setProbeFrom(e.target.value)}
                style={{ width: 140 }}
              />
            </div>
            <div className="d-flex align-items-center gap-2">
              <span className="text-muted small">To</span>
              <UniversalDatePicker
                size="sm"
                type="date"
                value={probeTo}
                onChange={(e) => setProbeTo(e.target.value)}
                style={{ width: 140 }}
              />
            </div>
            <AppButton
              variant="primary"
              size="sm"
              icon="solar:play-broken"
              loading={probeMutation.isPending}
              onClick={handleRunProbe}
            >
              Check
            </AppButton>
          </Col>
        </Row>

        {probeResult != null && (
          <div className="border-top mt-2 pt-2 d-flex align-items-center gap-2">
            <AppBadge variant="primary" size="sm">
              {probeResult.count} working days
            </AppBadge>
            {probeResult.dates?.length > 0 && (
              <AppButton
                variant="soft-secondary"
                size="xs"
                icon={showProbeDates ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'}
                onClick={() => setShowProbeDates((prev) => !prev)}
              >
                {showProbeDates ? 'Hide dates' : 'Show dates'}
              </AppButton>
            )}
          </div>
        )}

        {probeResult?.dates?.length > 0 && (
          <Collapse in={showProbeDates}>
            <div>
              <div
                className="bg-white border rounded p-3 mt-2"
                style={{ maxHeight: 240, overflowY: 'auto' }}
              >
                {sortedYears.map((year) => {
                  const months = Object.keys(groupedDates[year]).sort(
                    (a, b) => MONTH_NAMES.indexOf(a) - MONTH_NAMES.indexOf(b)
                  )
                  return (
                    <div key={year} className="mb-3">
                      <div className="text-primary fw-bold border-bottom pb-1 mb-2 fs-12 tracking-wider">
                        {year}
                      </div>
                      <div className="d-flex flex-column gap-2">
                        {months.map((month) => {
                          const days = groupedDates[year][month]
                          return (
                            <div
                              key={month}
                              className="d-flex align-items-start gap-2 py-1 flex-wrap flex-md-nowrap border-bottom border-light-subtle"
                            >
                              <span
                                className="fw-semibold text-secondary small text-nowrap mt-0.5"
                                style={{ width: 130 }}
                              >
                                {month}{' '}
                                <span className="fw-normal text-muted font-monospace">
                                  ({days.length} days)
                                </span>
                              </span>
                              <div className="d-flex flex-wrap gap-1">
                                {days.map((day) => (
                                  <span
                                    key={day}
                                    className="bg-light border text-dark rounded-circle d-inline-flex align-items-center justify-content-center fw-medium"
                                    style={{ width: '22px', height: '22px', fontSize: '10px' }}
                                  >
                                    {day}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </Collapse>
        )}
      </CardBody>
    </Card>
  )
}
