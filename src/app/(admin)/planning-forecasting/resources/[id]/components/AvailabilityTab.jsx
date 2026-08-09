'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useState, useCallback, useMemo } from 'react'
import { Form, Row, Col, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatCeil3Decimals } from '@/utils/numberFormatter'
import { resourceApi } from '../../utils/resourceApi'

import useModuleUtils from '@/hooks/useModuleUtils'

const isoOffset = (days) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

export default function AvailabilityTab({ resourceId, companyId, can }) {
  const [availFrom, setAvailFrom] = useState(isoOffset(0))
  const [availTo, setAvailTo] = useState(isoOffset(13))
  const [availability, setAvailability] = useState(null)
  const [availLoading, setAvailLoading] = useState(false)

  const {
    reason_choice: reasonChoice = {},
  } = useModuleUtils(
    resourceApi.availabilityUtils,
    {
      reason_choice: { default: {}, deps: [companyId] },
    },
    {
      companyId,
      setSelectedCompany: () => {},
      urlKey: 'company_id',
      skipMount: true,
    }
  )

  const loadAvailability = useCallback(async () => {
    setAvailLoading(true)
    try {
      const d = await resourceApi.availability(resourceId, availFrom, availTo)
      setAvailability(d?.data || d)
    } catch (err) {
      showToast(err.message || 'Failed to load availability.', 'danger')
    } finally {
      setAvailLoading(false)
    }
  }, [resourceId, availFrom, availTo])

  const refreshAvailability = async () => {
    try {
      await resourceApi.refreshAvailability(resourceId)
      showToast('Availability refreshed.', 'success')
      loadAvailability()
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }

  const availRows = useMemo(() => {
    if (!availability) return []
    if (Array.isArray(availability)) return availability
    if (Array.isArray(availability.days)) return availability.days
    if (availability.availability && typeof availability.availability === 'object') {
      return Object.entries(availability.availability).map(([date, v]) => ({
        date,
        hours: Array.isArray(v) ? v[0] : v
      }))
    }
    if (typeof availability === 'object') {
      return Object.entries(availability)
        .filter(([k]) => /\d{4}-\d{2}-\d{2}/.test(k))
        .map(([date, v]) => ({ date, hours: Array.isArray(v) ? v[0] : v }))
    }
    return []
  }, [availability])

  return (
    <>
      <Row className="g-2 align-items-end mb-3">
        <Col xs={6} sm={3} md={2}>
          <Form.Label className="mb-1 small">From</Form.Label>
          <UniversalDatePicker
            size="sm"
            type="date"
            value={availFrom}
            onChange={(e) => setAvailFrom(e.target.value)}
          />
        </Col>
        <Col xs={6} sm={3} md={2}>
          <Form.Label className="mb-1 small">To</Form.Label>
          <UniversalDatePicker
            size="sm"
            type="date"
            value={availTo}
            onChange={(e) => setAvailTo(e.target.value)}
          />
        </Col>
        <Col xs="auto">
          <AppButton
            variant="soft-primary"
            size="sm"
            icon="solar:play-broken"
            loading={availLoading}
            onClick={loadAvailability}
          >
            Load
          </AppButton>
        </Col>
        <Col xs="auto">
          {can.update && (
            <AppButton
              variant="soft-secondary"
              size="sm"
              icon="solar:refresh-broken"
              onClick={refreshAvailability}
            >
              Refresh from source
            </AppButton>
          )}
        </Col>
      </Row>

      {availLoading ? (
        <div className="text-muted small">
          <span className="spinner-border spinner-border-sm me-2" role="status" />
          Loading…
        </div>
      ) : availRows.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">
          No availability data. Load a date range, or refresh from the calendar/HRM source.
        </InfoAlert>
      ) : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
              <th className="text-center">Date</th>
              <th className="text-end">Available Hours</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>
            {availRows.map((a, i) => (
              <tr key={a.date || i}>
                <td className="text-center font-monospace small">{a.date ? formatDate(a.date) : '—'}</td>
                <td className="text-end font-monospace">
                  {a.hours != null
                    ? formatCeil3Decimals(a.hours)
                    : a.available_hours != null
                    ? formatCeil3Decimals(a.available_hours)
                    : '—'}
                </td>
                <td className="text-muted small">{reasonChoice[a.reason] || a.reason || a.note || '—'}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  )
}
