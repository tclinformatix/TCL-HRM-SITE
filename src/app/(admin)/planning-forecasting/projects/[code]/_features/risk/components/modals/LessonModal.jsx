'use client'

import { useEffect, useState } from 'react'
import { Form, Modal, Row, Col } from 'react-bootstrap'
import { showToast } from '@/utils/toast'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import { lessonApi } from '../../utils/riskApi'

export default function LessonModal({
  show,
  onHide,
  projectCode,
  record,
  onSuccess,
  utilsData: propUtilsData,
}) {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [utilsData, setUtilsData] = useState(null)
  const [utilsLoading, setUtilsLoading] = useState(false)

  useEffect(() => {
    if (show) {
      if (isEdit) {
        setForm({
          ...record,
          source_type: record.source_type || 'risk',
          source_ref: record.source_ref || '',
          category: record.category || '',
          title: record.title || '',
          what_happened: record.what_happened || '',
          what_went_well: record.what_went_well || '',
          what_to_improve: record.what_to_improve || '',
          recommendation: record.recommendation || '',
          tags: Array.isArray(record.tags) ? record.tags.join(', ') : record.tags || '',
          visibility: record.visibility || 'company',
        })
      } else {
        setForm({
          source_type: 'risk',
          source_ref: '',
          category: '',
          title: '',
          what_happened: '',
          what_went_well: '',
          what_to_improve: '',
          recommendation: '',
          tags: '',
          visibility: 'company',
        })
      }

      if (propUtilsData) {
        setUtilsData(propUtilsData)
        // Set defaults if not present
        const sourceDefault = propUtilsData.source_type ? Object.keys(propUtilsData.source_type)[0] : 'risk'
        const visibilityDefault = propUtilsData.visibility ? Object.keys(propUtilsData.visibility)[0] : 'company'
        const categoryDefault = Array.isArray(propUtilsData.risk_categories) && propUtilsData.risk_categories.length > 0 ? propUtilsData.risk_categories[0].id : ''

        setForm((prev) => ({
          ...prev,
          source_type: prev.source_type || sourceDefault,
          visibility: prev.visibility || visibilityDefault,
          category: prev.category || categoryDefault,
        }))
      } else {
        setUtilsLoading(true)
        lessonApi
          .utils(projectCode)
          .then((res) => {
            setUtilsData(res)
            if (res) {
              // Set defaults if not present
              const sourceDefault = res.source_type ? Object.keys(res.source_type)[0] : 'risk'
              const visibilityDefault = res.visibility ? Object.keys(res.visibility)[0] : 'company'
              const categoryDefault = Array.isArray(res.risk_categories) && res.risk_categories.length > 0 ? res.risk_categories[0].id : ''

              setForm((prev) => ({
                ...prev,
                source_type: prev.source_type || sourceDefault,
                visibility: prev.visibility || visibilityDefault,
                category: prev.category || categoryDefault,
              }))
            }
          })
          .catch(() => {
            /* Fallback */
          })
          .finally(() => {
            setUtilsLoading(false)
          })
      }
    } else {
      setUtilsData(null)
    }
  }, [show, isEdit, record, projectCode, propUtilsData])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  // Convert utils options to dropdown options using useOpt
  const sourceTypeOptions = useOpt(utilsData?.source_type)
  const visibilityOptions = useOpt(utilsData?.visibility)
  const categoryOptions = useOpt(utilsData?.risk_categories, 'id', 'name')

  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')

    setSubmitting(true)
    try {
      const parsedTags = form.tags
        ? form.tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : []

      const payload = {
        project: projectCode,
        source_type: form.source_type || 'risk',
        source_ref: form.source_ref?.trim() || null,
        category: form.category || null,
        title: form.title.trim(),
        what_happened: form.what_happened?.trim() || null,
        what_went_well: form.what_went_well?.trim() || null,
        what_to_improve: form.what_to_improve?.trim() || null,
        recommendation: form.recommendation?.trim() || null,
        tags: parsedTags,
        visibility: form.visibility || 'company',
      }

      if (isEdit) {
        await lessonApi.update(record.id, payload)
        showToast('Lesson updated.', 'success')
      } else {
        await lessonApi.create(payload)
        showToast('Lesson captured.', 'success')
      }
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save lesson.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {isEdit ? 'Edit Lesson' : 'Capture Lesson'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}>
              <Form.Label>Title <span className="text-danger">*</span></Form.Label>
              <Form.Control
                value={form.title || ''}
                onChange={(e) => set('title', e.target.value)}
                placeholder="e.g. Vendor lead-time buffers save schedule"
                autoFocus
                required
              />
            </Col>

            <Col md={4}>
              <UniversalSearchableDropdown
                options={sourceTypeOptions}
                value={form.source_type || ''}
                label="Source Type"
                onChange={(e) => set('source_type', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
                loading={utilsLoading}
              />
            </Col>

            <Col md={4}>
              <Form.Label>Source Ref</Form.Label>
              <Form.Control
                value={form.source_ref || ''}
                onChange={(e) => set('source_ref', e.target.value)}
                placeholder="e.g. RISK-0007"
              />
            </Col>

            <Col md={4}>
              <UniversalSearchableDropdown
                options={categoryOptions}
                value={form.category || ''}
                label="Category"
                onChange={(e) => set('category', e.target.value)}
                showIcon={false}
                loading={utilsLoading}
                placeholder="Select category"
              />
            </Col>

            <Col md={12}>
              <Form.Label>What happened</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.what_happened || ''}
                onChange={(e) => set('what_happened', e.target.value)}
                placeholder="Describe what occurred..."
              />
            </Col>

            <Col md={6}>
              <Form.Label>What went well</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.what_went_well || ''}
                onChange={(e) => set('what_went_well', e.target.value)}
                placeholder="Describe positive aspects..."
              />
            </Col>

            <Col md={6}>
              <Form.Label>What to improve</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.what_to_improve || ''}
                onChange={(e) => set('what_to_improve', e.target.value)}
                placeholder="Describe areas for improvement..."
              />
            </Col>

            <Col md={12}>
              <Form.Label>Recommendation</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.recommendation || ''}
                onChange={(e) => set('recommendation', e.target.value)}
                placeholder="Enter actions recommended for future projects..."
              />
            </Col>

            <Col md={8}>
              <Form.Label>Tags</Form.Label>
              <Form.Control
                value={form.tags || ''}
                onChange={(e) => set('tags', e.target.value)}
                placeholder="e.g. procurement, schedule (comma-separated)"
              />
            </Col>

            <Col md={4}>
              <UniversalSearchableDropdown
                options={visibilityOptions}
                value={form.visibility || ''}
                label="Visibility"
                onChange={(e) => set('visibility', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
                loading={utilsLoading}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <AppButton variant="light" onClick={onHide} disabled={submitting || utilsLoading}>
            Cancel
          </AppButton>
          <AppButton variant="primary" type="submit" loading={submitting} disabled={utilsLoading}>
            Save
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
