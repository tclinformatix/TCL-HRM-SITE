'use client'

import { useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import InfoAlert from '@/components/ui/InfoAlert'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { dprApi } from '../../utils/siteApi'

const CreateDprModal = ({ show, onHide, companyId, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [projectOptions, setProjectOptions] = useState([])
  const [weatherChoices, setWeatherChoices] = useState([])

  useEffect(() => {
    if (show) {
      setForm({ weather: 'clear', report_date: new Date().toISOString().slice(0, 10), weather_lost_hours: '0.000' })
    }
  }, [show])

  useEffect(() => {
    if (!show || !companyId) return
    dprApi.getUtils({ company_id: companyId, project: 'true' })
      .then((data) => {
        const projData = data?.project || data?.projects || {}
        const projList = projData.results || (Array.isArray(projData) ? projData : [])
        setProjectOptions(
          projList.map((p) => ({
            value: p.project_code,
            label: `${p.project_name} (${p.project_code})`
          }))
        )

        const weatherData = data?.weather_choice || {}
        setWeatherChoices(
          Object.entries(weatherData).map(([k, v]) => ({
            value: k,
            label: v
          }))
        )
      })
      .catch((err) => {
        console.error(err)
      })
  }, [show, companyId])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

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
        issues: form.issues || ''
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
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">New Daily Progress Report</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <InfoAlert variant="info" className="mb-3">
            <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
            Logging weather-lost hours auto-creates a Forecast weather DelayEvent on submit.
          </InfoAlert>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>Project <span className="text-danger">*</span></Form.Label>
              <UniversalSearchableDropdown
                options={projectOptions}
                value={form.project || ''}
                onChange={(e) => set('project', e.target.value)}
                placeholder="Select project"
                showIcon={false}
              />
            </Col>
            <Col md={3}>
              <Form.Label>Date <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="date"
                value={form.report_date || ''}
                onChange={(e) => set('report_date', e.target.value)}
              />
            </Col>
            <Col md={3}>
              <Form.Label>Location</Form.Label>
              <Form.Control
                value={form.location_ref || ''}
                onChange={(e) => set('location_ref', e.target.value)}
              />
            </Col>
            <Col md={4}>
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
            <Col md={4}>
              <Form.Label>Weather Lost Hours</Form.Label>
              <Form.Control
                type="number"
                step="0.1"
                min="0"
                value={form.weather_lost_hours || ''}
                onChange={(e) => set('weather_lost_hours', e.target.value)}
              />
            </Col>
            <Col md={12}>
              <Form.Label>Summary</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.summary || ''}
                onChange={(e) => set('summary', e.target.value)}
              />
            </Col>
            <Col md={12}>
              <Form.Label>Issues</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.issues || ''}
                onChange={(e) => set('issues', e.target.value)}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : 'Create'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateDprModal
