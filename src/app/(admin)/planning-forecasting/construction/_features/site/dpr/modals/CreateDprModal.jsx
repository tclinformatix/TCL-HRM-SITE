'use client'

import { useEffect, useState } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import InfoAlert from '@/components/ui/InfoAlert'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { dprApi } from '../../utils/siteApi'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

const CreateDprModal = ({ show, onHide, companyId, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [weatherChoices, setWeatherChoices] = useState([])

  const {
    options,
    fetchers,
    hasMoreMap,
    nextUrlMap,
  } = useDependencyDropdowns(dprApi.getUtils, {
    company: {
      value: show ? companyId : '',
      queryParamKey: 'company_id',
    },
    project: {
      value: form.project || '',
      dependsOn: 'company',
      apiKey: 'project',
      queryParamKey: 'project_code',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
  }, {
    syncUrl: false,
  })

  useEffect(() => {
    if (show) {
      setForm({
        weather: 'clear',
        report_date: new Date().toISOString().slice(0, 10),
        weather_lost_hours: '0.000',
      })
    }
  }, [show])

  useEffect(() => {
    if (!show || !companyId) return
    dprApi.getUtils({
      company_id: companyId,
      static: 'true',
    })
      .then((data) => {
        const weatherData = data?.weather_choice || {}
        setWeatherChoices(
          Object.entries(weatherData).map(([k, v]) => ({
            value: k,
            label: v,
          }))
        )
      })
      .catch((err) => {
        console.error(err)
      })
  }, [show, companyId])

  const set = (k, v) => setForm((f) => ({
    ...f,
    [k]: v,
  }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.project || !form.report_date) {
      showToast('Project and date are required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      const lostHoursVal = form.weather_lost_hours ? Number(form.weather_lost_hours) : 0
      await dprApi.create({
        company: companyId,
        project: form.project,
        report_date: form.report_date,
        location_ref: form.location_ref || '',
        weather: form.weather,
        weather_lost_hours: lostHoursVal.toFixed(3),
        summary: form.summary || '',
        issues: form.issues || '',
      })
      showToast('DPR created.', 'success')
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create DPR.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      title="New Daily Progress Report"
      onSubmit={submit}
      submitLabel="Create"
      submitting={submitting}
    >
      <InfoAlert variant="info" className="mb-3">
        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
        Logging weather-lost hours auto-creates a Forecast weather DelayEvent on submit.
      </InfoAlert>
      <Row className="g-3">
        <Col md={8}>
          <Form.Label>Project <span className="text-danger">*</span></Form.Label>
          <UniversalSearchableDropdown
            options={options.project || []}
            fetchOptions={fetchers.project}
            hasMore={hasMoreMap.project}
            nextUrl={nextUrlMap.project}
            value={form.project || ''}
            onChange={(e) => set('project', e.target.value)}
            placeholder="Search and select project..."
            showIcon={false}
            valueKey="value"
            labelKey="label"
          />
        </Col>
        <Col md={4}>
          <Form.Label>Date <span className="text-danger">*</span></Form.Label>
          <Form.Control
            type="date"
            value={form.report_date || ''}
            onChange={(e) => set('report_date', e.target.value)}
          />
        </Col>
        <Col md={12}>
          <Form.Label>Location</Form.Label>
          <Form.Control
            value={form.location_ref || ''}
            onChange={(e) => set('location_ref', e.target.value)}
            placeholder="e.g. Sector A, Block 3"
          />
        </Col>
        <Col md={6}>
          <Form.Label>Weather</Form.Label>
          <Form.Select
            value={form.weather || 'clear'}
            onChange={(e) => set('weather', e.target.value)}
          >
            {weatherChoices.map((w) => (
              <option key={w.value} value={w.value}>
                {w.label}
              </option>
            ))}
          </Form.Select>
        </Col>
        <Col md={6}>
          <Form.Label>Weather Lost Hours</Form.Label>
          <Form.Control
            type="number"
            step="0.001"
            min="0"
            value={form.weather_lost_hours || ''}
            onChange={(e) => set('weather_lost_hours', e.target.value)}
            placeholder="0.000"
          />
        </Col>
        <Col md={12}>
          <Form.Label>Summary</Form.Label>
          <Form.Control
            as="textarea"
            rows={2}
            value={form.summary || ''}
            onChange={(e) => set('summary', e.target.value)}
            placeholder="Enter daily progress summary..."
          />
        </Col>
        <Col md={12}>
          <Form.Label>Issues</Form.Label>
          <Form.Control
            as="textarea"
            rows={2}
            value={form.issues || ''}
            onChange={(e) => set('issues', e.target.value)}
            placeholder="Enter issues, delays or blockages..."
          />
        </Col>
      </Row>
    </AppModal>
  )
}

export default CreateDprModal
