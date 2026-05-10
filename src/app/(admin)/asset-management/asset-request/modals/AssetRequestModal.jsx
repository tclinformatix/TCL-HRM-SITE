'use client'

import { useEffect, useMemo, useState } from 'react'
import { Button, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import useTimedState from '@/hooks/useTimedState'
import { assetRequestApi } from '../utils/assetRequestApi'

const INITIAL_FORM = {
  request_type: 'PERSONAL',
  requester: '',
  project: '',
  sub_category: '',
  category: '',
  quantity: 1,
  description: '',
  justification: '',
  required_date: '',
  duration_type: 'PERMANENT',
  duration_months: '',
}

const AssetRequestModal = ({
  show,
  onHide,
  onSave,
  submitting,
  error,
  company,
  companyName,
  categoryOptions = [],
  subCategoryOptions = [],
  projectOptions = [],
  requestTypeOptions = [],
  durationTypeOptions = [],
  employeeOptions = [],
  initialData = null,
  mode = 'create',
}) => {
  const [formData, setFormData] = useState(INITIAL_FORM)
  const [formError, setFormError] = useTimedState('')
  const [subCategories, setSubCategories] = useState([])
  const [subCategoriesLoading, setSubCategoriesLoading] = useState(false)

  useEffect(() => {
    if (show) {
      if (initialData) {
        setFormData({
          ...INITIAL_FORM,
          ...initialData,
          category: initialData.sub_category_details?.category?.id || '',
        })
      } else {
        setFormData(INITIAL_FORM)
      }
      setFormError('')
    }
  }, [show, initialData])

  useEffect(() => {
    let active = true

    const loadSubCategories = async () => {
      if (!show || !company || !formData.category) {
        setSubCategories([])
        setSubCategoriesLoading(false)
        return
      }

      setSubCategoriesLoading(true)
      try {
        const data = await assetRequestApi.getUtils(company, formData.category)
        if (!active) return
        setSubCategories(Array.isArray(data?.sub_categories) ? data.sub_categories : [])
      } catch {
        if (!active) return
        setSubCategories([])
      } finally {
        if (active) setSubCategoriesLoading(false)
      }
    }

    loadSubCategories()

    return () => {
      active = false
    }
  }, [show, company, formData.category])

  const handleChange = (key, value) => {
    setFormData((prev) => {
      const next = { ...prev, [key]: value }
      if (key === 'category') {
        next.sub_category = ''
      }
      if (key === 'request_type' && value === 'PERSONAL') {
        next.project = ''
      }
      if (key === 'duration_type' && value === 'PERMANENT') {
        next.duration_months = ''
      }
      return next
    })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setFormError('')

    // Basic Validation
    if (!formData.category) return setFormError('Category is required.')
    if (!formData.sub_category) return setFormError('Sub Category is required.')
    if (!formData.quantity || formData.quantity < 1) return setFormError('Quantity must be at least 1.')
    if (!formData.required_date) return setFormError('Required Date is required.')

    const selectedDate = new Date(formData.required_date)
    selectedDate.setHours(0, 0, 0, 0)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (selectedDate < today) return setFormError('Required Date cannot be in the past.')

    if (!formData.description?.trim()) return setFormError('Description is required.')
    if (!formData.justification?.trim()) return setFormError('Justification is required.')

    if (formData.request_type === 'PROJECT' && !formData.project) {
      return setFormError('Project is required for project requests.')
    }

    if (formData.duration_type === 'TEMPORARY' && (!formData.duration_months || formData.duration_months < 1)) {
      return setFormError('Duration Months is required for temporary requests.')
    }

    const payload = {
      ...formData,
      company,
      duration_months: formData.duration_type === 'PERMANENT' ? null : Number(formData.duration_months),
      quantity: Number(formData.quantity),
      project: formData.request_type === 'PROJECT' ? formData.project : null,
    }

    // Remove category from payload as it's for filtering only
    delete payload.category
    delete payload.requester

    onSave(payload)
  }

  const filteredSubCategories = useMemo(() => subCategories, [subCategories])

  return (
    <Modal show={show} onHide={onHide} size="lg" backdrop="static" centered>
      <Modal.Header closeButton className="bg-light">
        <Modal.Title className="fs-16 fw-bold">
          {mode === 'edit' ? 'Edit Asset Request' : 'Create Asset Request'}
          {companyName ? ` - ${companyName}` : ''}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit} autoComplete="off">
        <Modal.Body className="p-4">
          {error && <div className="alert alert-danger py-2 fs-13">{error}</div>}
          {formError && <div className="alert alert-warning py-2 fs-13">{formError}</div>}

          <Row className="g-3">
            {/* Request Type */}

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Request Type"
                required
                options={requestTypeOptions.map((t) => ({ value: t.id, label: t.name }))}
                value={formData.request_type}
                onChange={(e) => handleChange('request_type', e.target.value)}
              />
            </Col>

            {/* Project (Row 2, conditional) */}
            {formData.request_type === 'PROJECT' && (
              <Col md={12}>
                <UniversalSearchableDropdown
                  label="Project"
                  required
                  options={projectOptions.map((p) => ({ value: p.project_code, label: `${p.project_name} (${p.project_code})` }))}
                  value={formData.project}
                  onChange={(e) => handleChange('project', e.target.value)}
                  placeholder="Select Project..."
                />
              </Col>
            )}

            {/* Category & Sub Category */}
            <Col md={6}>
              <UniversalSearchableDropdown
                label="Category"
                required
                options={categoryOptions.map((c) => ({ value: c.id, label: c.name }))}
                value={formData.category}
                onChange={(e) => handleChange('category', e.target.value)}
                placeholder="Select Category..."
                disabled={mode === 'edit'}
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                label="Sub Category"
                required
                options={filteredSubCategories.map((sc) => ({ value: sc.id, label: sc.sub_category_name }))}
                value={formData.sub_category}
                onChange={(e) => handleChange('sub_category', e.target.value)}
                placeholder="Select Sub Category..."
                disabled={mode === 'edit' || !formData.category || subCategoriesLoading}
              />
            </Col>

            {/* Quantity & Date */}
            <Col md={6}>
              <Form.Group>
                <Form.Label>
                  Quantity <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control type="number" min="1" value={formData.quantity} onChange={(e) => handleChange('quantity', e.target.value)} required />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label>
                  Required Date <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control 
                  type="date" 
                  value={formData.required_date} 
                  onChange={(e) => handleChange('required_date', e.target.value)} 
                  required 
                  min={new Date().toLocaleDateString('en-CA')}
                />
              </Form.Group>
            </Col>

            {/* Duration Type & Months */}
            <Col md={6}>
              <UniversalSearchableDropdown
                label="Duration Type"
                required
                options={durationTypeOptions.map((d) => ({ value: d.id, label: d.name }))}
                value={formData.duration_type}
                onChange={(e) => handleChange('duration_type', e.target.value)}
              />
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label>Duration Months {formData.duration_type === 'TEMPORARY' && <span className="text-danger">*</span>}</Form.Label>
                <Form.Control
                  type="number"
                  min="1"
                  value={formData.duration_months}
                  onChange={(e) => handleChange('duration_months', e.target.value)}
                  disabled={formData.duration_type === 'PERMANENT'}
                  placeholder={formData.duration_type === 'PERMANENT' ? 'N/A' : 'Enter months...'}
                />
              </Form.Group>
            </Col>

            {/* Description */}
            <Col md={12}>
              <Form.Group>
                <Form.Label>Description <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={formData.description}
                  onChange={(e) => handleChange('description', e.target.value)}
                  placeholder="Tell us what you need..."
                />
              </Form.Group>
            </Col>

            {/* Justification */}
            <Col md={12}>
              <Form.Group>
                <Form.Label>Justification <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={formData.justification}
                  onChange={(e) => handleChange('justification', e.target.value)}
                  placeholder="Why is this asset necessary?"
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light">
          <Button variant="outline-secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={submitting} className="min-w-100">
            {submitting ? (
              <>
                <Spinner animation="border" size="sm" className="me-1" />
                Saving...
              </>
            ) : mode === 'edit' ? (
              'Update Request'
            ) : (
              'Save & Review'
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AssetRequestModal
