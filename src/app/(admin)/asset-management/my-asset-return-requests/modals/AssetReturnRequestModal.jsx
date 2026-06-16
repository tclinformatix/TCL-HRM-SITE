'use client'

import { useEffect, useMemo, useState } from 'react'
import { Alert, Col, Form, Modal, Row } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import useTimedState from '@/hooks/useTimedState'
import { assetReturnRequestApi } from '../utils/assetReturnRequestApi'

const EMPTY_FORM = {
  category_id: '',
  sub_category_id: '',
  assignment: '',
  reason: '',
  condition: '',
}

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

const AssetReturnRequestModal = ({
  show,
  onHide,
  onSave,
  company,
  categoryOptions = [],
  submitting = false,
  error = null,
  initialData = null,
}) => {
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [clientValidationError, setClientValidationError] = useTimedState('')
  const [assignmentOptions, setAssignmentOptions] = useState([])
  const [subCategoryOptions, setSubCategoryOptions] = useState([])
  const [loadingAssignments, setLoadingAssignments] = useState(false)
  const [loadingSubCategories, setLoadingSubCategories] = useState(false)

  const isCategoryDisabled = Boolean(initialData?.category_id) || !company
  const isSubCategoryDisabled = Boolean(initialData?.sub_category_id) || !formData.category_id || loadingSubCategories
  const isAssignmentDisabled = Boolean(initialData?.assignment) || !formData.sub_category_id || loadingAssignments

  useEffect(() => {
    if (show) {
      setFormData(initialData || EMPTY_FORM)
      setClientValidationError('')
      setAssignmentOptions([])
      setSubCategoryOptions([])
    }
  }, [show, initialData])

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
        const utils = await assetReturnRequestApi.getUtils(company, formData.category_id)
        if (active) {
          setSubCategoryOptions(
            Array.isArray(utils?.sub_categories) 
              ? utils.sub_categories.map((s) => ({ 
                  value: String(s.id), 
                  label: s.name 
                })) 
              : []
          )
        }
      } catch (err) {
        if (active) {
          setSubCategoryOptions([])
        }
      } finally {
        if (active) setLoadingSubCategories(false)
      }
    })()

    return () => {
      active = false
    }
  }, [show, company, formData.category_id])

  // Load Assignments when Category or Sub Category changes
  useEffect(() => {
    if (!show || !company || !formData.category_id || !formData.sub_category_id) {
      setAssignmentOptions([])
      return
    }

    let active = true
    ;(async () => {
      setLoadingAssignments(true)
      try {
        const utils = await assetReturnRequestApi.getUtils(
          company, 
          formData.category_id, 
          formData.sub_category_id
        )
        if (active) {
          setAssignmentOptions(
            Array.isArray(utils?.assignments) 
              ? utils.assignments.map((a) => ({ 
                  value: String(a.pk), 
                  label: `${a.asset_name} (${a.asset_code})` 
                })) 
              : []
          )
        }
      } catch (err) {
        if (active) {
          setAssignmentOptions([])
        }
      } finally {
        if (active) setLoadingAssignments(false)
      }
    })()

    return () => {
      active = false
    }
  }, [show, company, formData.category_id, formData.sub_category_id])

  const handleChange = (key, value) => {
    if (key === 'category_id') {
      setFormData((prev) => ({ ...prev, category_id: value, sub_category_id: '', assignment: '' }))
      return
    }
    if (key === 'sub_category_id') {
      setFormData((prev) => ({ ...prev, sub_category_id: value, assignment: '' }))
      return
    }
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setClientValidationError('')

    if (!formData.category_id) return setClientValidationError('Category is required.')
    if (!formData.assignment) return setClientValidationError('Assignment is required.')
    if (!formData.reason.trim()) return setClientValidationError('Reason is required.')
    if (!formData.condition.trim()) return setClientValidationError('Condition is required.')

    const payload = {
      assignment: Number(formData.assignment),
      reason: formData.reason.trim(),
      condition: formData.condition.trim(),
    }

    if (formData.sub_category_id) {
      payload.sub_category = Number(formData.sub_category_id)
    }

    onSave(payload)
  }

  const modalErrorMessage = useMemo(() => toAlertErrorMessage(error), [error])

  return (
    <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
          Create Asset Return Request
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
                label="Category"
                required
                options={categoryOptions}
                value={formData.category_id}
                onChange={(e) => handleChange('category_id', e.target.value)}
                placeholder="Select category..."
                showIcon={false}
                disabled={isCategoryDisabled}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Sub Category"
                options={subCategoryOptions}
                value={formData.sub_category_id}
                onChange={(e) => handleChange('sub_category_id', e.target.value)}
                placeholder={loadingSubCategories ? 'Loading sub categories...' : 'Select sub category...'}
                showIcon={false}
                disabled={isSubCategoryDisabled}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Assignment"
                required
                options={assignmentOptions}
                value={formData.assignment}
                onChange={(e) => handleChange('assignment', e.target.value)}
                placeholder={loadingAssignments ? 'Loading assignments...' : 'Select assignment...'}
                showIcon={false}
                disabled={isAssignmentDisabled}
              />
            </Col>

            <Col md={12}>
              <Form.Group>
                <Form.Label>Condition <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  type="text"
                  value={formData.condition}
                  onChange={(e) => handleChange('condition', e.target.value)}
                  placeholder="Asset condition (e.g., Good, Damaged...)"
                  required
                />
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Group>
                <Form.Label>Reason <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={formData.reason}
                  onChange={(e) => handleChange('reason', e.target.value)}
                  placeholder="Reason for returning the asset..."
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
                <IconifyIcon icon="solar:refresh-broken" className="me-1" /> Submitting...
              </>
            ) : (
              <>
                <IconifyIcon icon="solar:diskette-broken" className="me-1" /> Submit Request
              </>
            )}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AssetReturnRequestModal
