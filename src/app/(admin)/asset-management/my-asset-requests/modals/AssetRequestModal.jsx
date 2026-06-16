'use client'

import { useEffect, useMemo, useState } from 'react'
import { Alert, Col, Form, Modal, Row } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import useTimedState from '@/hooks/useTimedState'
import { assetRequestApi } from '../utils/assetRequestApi'

const EMPTY_FORM = {
  request_type: 'PROJECT',
  project_id: '',
  category_id: '',
  sub_category_id: '',
  quantity: 1,
  required_date: '',
  description: '',
  justification: '',
  duration_type: 'PERMANENT',
  duration_months: '',
}

const REQUEST_TYPE_OPTIONS = [
  { value: 'PERSONAL', label: 'Personal' },
  { value: 'PROJECT', label: 'Project' },
]

const DURATION_TYPE_OPTIONS = [
  { value: 'PERMANENT', label: 'Permanent' },
  { value: 'TEMPORARY', label: 'Temporary' },
]

const toAlertErrorMessage = (value) => {
  if (!value) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'object') {
    if (value.error) return value.error
    if (value.detail) return value.detail
    if (Array.isArray(value.non_field_errors)) return value.non_field_errors[0]
    const firstField = Object.entries(value).find(([_, v]) => Array.isArray(v) && v.length > 0)
    if (firstField) return `${firstField[0]}: ${firstField[1][0]}`
    return JSON.stringify(value)
  }
  return String(value)
}

const AssetRequestModal = ({
  show,
  onHide,
  onSave,
  company,
  submitting = false,
  error = null,
}) => {
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [clientValidationError, setClientValidationError] = useTimedState('')
  const [categoryOptions, setCategoryOptions] = useState([])
  const [projectOptions, setProjectOptions] = useState([])
  const [subCategoryOptions, setSubCategoryOptions] = useState([])
  const [loadingOptions, setLoadingOptions] = useState(false)
  const [loadingSubCategories, setLoadingSubCategories] = useState(false)

  useEffect(() => {
    if (show) {
      setFormData(EMPTY_FORM)
      setClientValidationError('')
      setCategoryOptions([])
      setProjectOptions([])
      setSubCategoryOptions([])
    }
  }, [show])

  // Load Categories & Projects on Open
  useEffect(() => {
    if (!show || !company) return

    let active = true
    ;(async () => {
      setLoadingOptions(true)
      try {
        const utils = await assetRequestApi.getUtils(company)
        if (active) {
          setCategoryOptions(Array.isArray(utils?.categories) ? utils.categories.map((c) => ({ value: String(c.id), label: c.name })) : [])
          setProjectOptions(Array.isArray(utils?.projects) ? utils.projects.map((p) => ({ value: String(p.project_code), label: p.project_name })) : [])
        }
      } catch (err) {
        if (active) {
          setCategoryOptions([])
          setProjectOptions([])
        }
      } finally {
        if (active) setLoadingOptions(false)
      }
    })()

    return () => {
      active = false
    }
  }, [show, company])

  // Load Sub Categories when Category changes
  useEffect(() => {
    if (!show || !company || !formData.category_id) {
      setSubCategoryOptions([])
      return
    }

    let active = true
    ;(async () => {
      setLoadingSubCategories(true)
      try {
        const utils = await assetRequestApi.getUtils(company, formData.category_id)
        if (active) {
          setSubCategoryOptions(Array.isArray(utils?.sub_categories) ? utils.sub_categories.map((s) => ({ value: String(s.id), label: s.sub_category_name })) : [])
        }
      } catch (err) {
        if (active) setSubCategoryOptions([])
      } finally {
        if (active) setLoadingSubCategories(false)
      }
    })()

    return () => {
      active = false
    }
  }, [show, company, formData.category_id])

  const handleChange = (key, value) => {
    if (key === 'category_id') {
      setFormData((prev) => ({ ...prev, category_id: value, sub_category_id: '' }))
      return
    }
    if (key === 'duration_type') {
      setFormData((prev) => ({ ...prev, duration_type: value, duration_months: value === 'PERMANENT' ? '' : prev.duration_months }))
      return
    }
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setClientValidationError('')

    if (!formData.category_id) return setClientValidationError('Category is required.')
    if (!formData.sub_category_id) return setClientValidationError('Sub Category is required.')
    if (!formData.quantity || formData.quantity < 1) return setClientValidationError('Quantity must be at least 1.')
    if (!formData.required_date) return setClientValidationError('Required Date is required.')

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const selectedDate = new Date(formData.required_date)
    if (selectedDate < today) {
      return setClientValidationError('Required Date cannot be in the past.')
    }

    if (formData.request_type === 'PROJECT' && !formData.project_id) return setClientValidationError('Project is required for project requests.')
    
    if (formData.duration_type === 'TEMPORARY' && (!formData.duration_months || formData.duration_months < 1)) {
      return setClientValidationError('Duration months is required for temporary requests.')
    }

    if (!formData.description.trim()) return setClientValidationError('Description is required.')
    if (!formData.justification.trim()) return setClientValidationError('Justification is required.')

    const payload = {
      company: company,
      request_type: formData.request_type,
      sub_category: Number(formData.sub_category_id),
      quantity: Number(formData.quantity),
      description: formData.description.trim(),
      justification: formData.justification.trim(),
      required_date: formData.required_date,
      duration_type: formData.duration_type,
      duration_months: formData.duration_type === 'PERMANENT' ? null : Number(formData.duration_months),
    }

    if (formData.request_type === 'PROJECT') {
      payload.project = formData.project_id
    }

    onSave(payload)
  }

  const modalErrorMessage = useMemo(() => toAlertErrorMessage(error), [error])

  return (
    <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
          Create Asset Request
        </Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {modalErrorMessage && (
            <Alert variant="danger" className="mb-3">
              <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
              {modalErrorMessage}
            </Alert>
          )}

          {clientValidationError && (
            <Alert variant="danger" className="mb-3">
              <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
              {clientValidationError}
            </Alert>
          )}

          <Row className="g-3">
            <Col md={6}>
              <UniversalSearchableDropdown
                label="Request Type"
                required
                options={REQUEST_TYPE_OPTIONS}
                value={formData.request_type}
                onChange={(e) => handleChange('request_type', e.target.value)}
                showIcon={false}
              />
            </Col>

            {formData.request_type === 'PROJECT' && (
              <Col md={6}>
                <UniversalSearchableDropdown
                  label="Project"
                  required
                  options={projectOptions}
                  value={formData.project_id}
                  onChange={(e) => handleChange('project_id', e.target.value)}
                  placeholder={loadingOptions ? 'Loading projects...' : 'Select project...'}
                  showIcon={false}
                  disabled={loadingOptions}
                />
              </Col>
            )}

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Category"
                required
                options={categoryOptions}
                value={formData.category_id}
                onChange={(e) => handleChange('category_id', e.target.value)}
                placeholder={loadingOptions ? 'Loading categories...' : 'Select category...'}
                showIcon={false}
                disabled={loadingOptions}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Sub Category"
                required
                options={subCategoryOptions}
                value={formData.sub_category_id}
                onChange={(e) => handleChange('sub_category_id', e.target.value)}
                placeholder={loadingSubCategories ? 'Loading sub categories...' : 'Select sub category...'}
                showIcon={false}
                disabled={!formData.category_id || loadingSubCategories}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Duration Type"
                required
                options={DURATION_TYPE_OPTIONS}
                value={formData.duration_type}
                onChange={(e) => handleChange('duration_type', e.target.value)}
                showIcon={false}
              />
            </Col>

            {formData.duration_type === 'TEMPORARY' && (
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Duration (Months) <span className="text-danger">*</span></Form.Label>
                  <Form.Control
                    type="number"
                    min="1"
                    value={formData.duration_months}
                    onChange={(e) => handleChange('duration_months', e.target.value)}
                    required
                  />
                </Form.Group>
              </Col>
            )}

            <Col md={formData.duration_type === 'TEMPORARY' ? 6 : 6}>
              <Form.Group>
                <Form.Label>Quantity <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  type="number"
                  min="1"
                  value={formData.quantity}
                  onChange={(e) => handleChange('quantity', e.target.value)}
                  required
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Required By <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  type="date"
                  value={formData.required_date}
                  onChange={(e) => handleChange('required_date', e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  required
                />
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Group>
                <Form.Label>Description <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={formData.description}
                  onChange={(e) => handleChange('description', e.target.value)}
                  placeholder="Details about the requested asset..."
                  required
                />
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Group>
                <Form.Label>Justification <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={formData.justification}
                  onChange={(e) => handleChange('justification', e.target.value)}
                  placeholder="Why is this asset needed?"
                  required
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>

        <Modal.Footer>
          <AppButton variant="soft-secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton variant="primary" type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <IconifyIcon icon="solar:refresh-broken" className="me-1" /> Saving...
              </>
            ) : (
              <>
                <IconifyIcon icon="solar:diskette-broken" className="me-1" /> Create Request
              </>
            )}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AssetRequestModal
