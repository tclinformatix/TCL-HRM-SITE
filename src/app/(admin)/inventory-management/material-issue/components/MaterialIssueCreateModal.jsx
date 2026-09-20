import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React, { useState, useEffect } from 'react'
import { Modal, Form, Row, Col } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalActions from '@/components/modals/ModalActions'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { materialIssueApi } from '../utils/materialIssueApi'

export const CreateFreeFormModal = ({ show, onHide, companyId }) => {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState({})

  // Dropdowns options
  const [projects, setProjects] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [requisitions, setRequisitions] = useState([])
  const [costCenters, setCostCenters] = useState([])

  // Form states
  const [formWarehouse, setFormWarehouse] = useState('')
  const [formProject, setFormProject] = useState('')
  const [formCostCenter, setFormCostCenter] = useState('')
  const [formRequisition, setFormRequisition] = useState('')
  const [formIssueDate, setFormIssueDate] = useState(() => new Date().toISOString().split('T')[0])
  const [formPurpose, setFormPurpose] = useState('')
  const [formRemarks, setFormRemarks] = useState('')

  // Reset states on open
  useEffect(() => {
    if (show) {
      setFormWarehouse('')
      setFormProject('')
      setFormCostCenter('')
      setFormRequisition('')
      setFormIssueDate(new Date().toISOString().split('T')[0])
      setFormPurpose('')
      setFormRemarks('')
      setErrors({})
    }
  }, [show])

  // Fetch projects list once per company
  useEffect(() => {
    if (!show || !companyId) {
      setProjects([])
      return
    }
    ;(async () => {
      try {
        const utils = await materialIssueApi.getUtils(companyId)
        setProjects(utils?.projects || [])
      } catch (err) {
        showToast(err.message || 'Failed to load projects', 'danger')
      }
    })()
  }, [show, companyId])

  // Fetch warehouses, requisitions, and cost centers dynamically
  useEffect(() => {
    if (!show || !companyId) {
      setWarehouses([])
      setRequisitions([])
      setCostCenters([])
      return
    }
    ;(async () => {
      try {
        const utils = await materialIssueApi.getUtils(companyId, formProject, formRequisition)
        setWarehouses(utils?.warehouses || [])
        setCostCenters(utils?.cost_centers || [])
        if (!formRequisition) {
          setRequisitions(utils?.requisitions || [])
        }
      } catch (err) {
        showToast(err.message || 'Failed to load options', 'danger')
      }
    })()
  }, [show, companyId, formProject, formRequisition])

  const projectOptions = useOpt(projects, 'project_code', 'project_name')
  const warehouseOptions = useOpt(warehouses, 'id', (w) => (w.code ? `${w.code} - ${w.name}` : w.name))
  const requisitionOptions = useOpt(requisitions, 'id', 'requisition_no')
  const costCenterOptions = useOpt(costCenters, 'id', 'cost_center_name')

  const validateForm = () => {
    const newErrors = {}
    if (!formProject) {
      newErrors.project = 'Project is required.'
    }
    if (!formWarehouse) {
      newErrors.warehouse = 'Warehouse is required.'
    }
    if (!formIssueDate) {
      newErrors.issue_date = 'Issue date is required.'
    }
    setErrors(newErrors)
    return newErrors
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const validationErrors = validateForm()
    if (Object.keys(validationErrors).length > 0) {
      const firstError = Object.values(validationErrors)[0]
      showToast(firstError, 'warning')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        warehouse_id: formWarehouse,
        project_code: formProject || undefined,
        cost_center_id: formCostCenter || undefined,
        requisition_id: formRequisition || undefined,
        issue_date: formIssueDate,
        purpose: formPurpose || undefined,
        remarks: formRemarks || undefined,
        lines: [],
      }
      const res = await materialIssueApi.create(payload)
      showToast('Material Issue created successfully.', 'success')
      onHide()
      if (res?.data?.id || res?.id) {
        router.push(`/inventory-management/material-issue/${res?.data?.id || res?.id}?company=${companyId}`)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create Material Issue.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={() => !submitting && onHide()} backdrop="static" centered size="lg">
      <Form onSubmit={handleSubmit} noValidate>
        <Modal.Header closeButton={!submitting}>
          <Modal.Title className="fs-16 fw-semibold">Create Material Issue</Modal.Title>
        </Modal.Header>
        <Modal.Body className="py-3">
          <Row className="g-3">
            <Col xs={12} md={6}>
              <UniversalSearchableDropdown
                options={projectOptions}
                value={formProject}
                onChange={(e) => {
                  setFormProject(e.target.value)
                  setFormWarehouse('')
                  setFormCostCenter('')
                  setFormRequisition('')
                  setErrors((prev) => ({ ...prev, project: undefined, warehouse: undefined }))
                }}
                label="Project"
                placeholder="Select Project"
                showIcon={false}
                required
                isInvalid={Boolean(errors.project)}
              />
              {errors.project && <div className="text-danger mt-1 fs-12 fw-medium">{errors.project}</div>}
            </Col>
            <Col xs={12} md={6}>
              <UniversalSearchableDropdown
                options={warehouseOptions}
                value={formWarehouse}
                onChange={(e) => {
                  setFormWarehouse(e.target.value)
                  setErrors((prev) => ({ ...prev, warehouse: undefined }))
                }}
                label="Warehouse"
                placeholder={!formProject ? 'Select Project First' : 'Select Warehouse'}
                showIcon={false}
                required
                disabled={!formProject}
                isInvalid={Boolean(errors.warehouse)}
              />
              {errors.warehouse && <div className="text-danger mt-1 fs-12 fw-medium">{errors.warehouse}</div>}
            </Col>
            <Col xs={12} md={6}>
              <UniversalSearchableDropdown
                options={costCenterOptions}
                value={formCostCenter}
                onChange={(e) => setFormCostCenter(e.target.value)}
                label="Cost Center"
                placeholder={!formProject ? 'Select Project First' : 'Select Cost Center'}
                showIcon={false}
                disabled={!formProject}
              />
            </Col>
            <Col xs={12} md={6}>
              <UniversalSearchableDropdown
                options={requisitionOptions}
                value={formRequisition}
                onChange={(e) => setFormRequisition(e.target.value)}
                label="Requisition (Optional Seed)"
                placeholder={!formProject ? 'Select Project First' : 'Select Requisition'}
                showIcon={false}
                disabled={!formProject}
              />
            </Col>
            <Col xs={12} md={6}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">
                  Issue Date <span className="text-danger">*</span>
                </Form.Label>
                <UniversalDatePicker
                  type="date"
                  value={formIssueDate}
                  onChange={(e) => {
                    setFormIssueDate(e.target.value)
                    setErrors((prev) => ({ ...prev, issue_date: undefined }))
                  }}
                  required
                  isInvalid={Boolean(errors.issue_date)}
                  max={new Date().toISOString().split('T')[0]}
                />
                {errors.issue_date && <div className="text-danger mt-1 fs-12 fw-medium">{errors.issue_date}</div>}
              </Form.Group>
            </Col>
            <Col xs={12} md={6}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">Purpose</Form.Label>
                <Form.Control
                  type="text"
                  value={formPurpose}
                  onChange={(e) => setFormPurpose(e.target.value)}
                  placeholder="Enter purpose of issue"
                />
              </Form.Group>
            </Col>
            <Col xs={12}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">Remarks</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={formRemarks}
                  onChange={(e) => setFormRemarks(e.target.value)}
                  placeholder="Enter comments/remarks"
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="py-2">
          <ModalActions
            onCancel={onHide}
            cancelDisabled={submitting}
            primaryType="submit"
            primaryLabel="Create"
            primaryLoading={submitting}
            primaryDisabled={submitting}
          />
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export const CreateFromRequisitionModal = ({ show, onHide, companyId }) => {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState({})

  // Dropdowns options
  const [projects, setProjects] = useState([])
  const [requisitions, setRequisitions] = useState([])

  // Form states
  const [formProject, setFormProject] = useState('')
  const [formRequisition, setFormRequisition] = useState('')
  const [formIssueDate, setFormIssueDate] = useState(() => new Date().toISOString().split('T')[0])
  const [formPurpose, setFormPurpose] = useState('')

  // Reset states on open
  useEffect(() => {
    if (show) {
      setFormProject('')
      setFormRequisition('')
      setFormIssueDate(new Date().toISOString().split('T')[0])
      setFormPurpose('')
      setErrors({})
    }
  }, [show])

  // Fetch projects list once per company
  useEffect(() => {
    if (!show || !companyId) {
      setProjects([])
      return
    }
    ;(async () => {
      try {
        const utils = await materialIssueApi.getUtils(companyId)
        setProjects(utils?.projects || [])
      } catch (err) {
        showToast(err.message || 'Failed to load projects', 'danger')
      }
    })()
  }, [show, companyId])

  // Fetch requisitions dynamically
  useEffect(() => {
    if (!show || !companyId) {
      setRequisitions([])
      return
    }
    ;(async () => {
      try {
        const utils = await materialIssueApi.getUtils(companyId, formProject)
        setRequisitions(utils?.requisitions || [])
      } catch (err) {
        showToast(err.message || 'Failed to load options', 'danger')
      }
    })()
  }, [show, companyId, formProject])

  const projectOptions = useOpt(projects, 'project_code', 'project_name')
  const requisitionOptions = useOpt(requisitions, 'id', 'requisition_no')

  const validateForm = () => {
    const newErrors = {}
    if (!formProject) {
      newErrors.project = 'Project is required.'
    }
    if (!formRequisition) {
      newErrors.requisition = 'Requisition is required.'
    }
    if (!formIssueDate) {
      newErrors.issue_date = 'Issue date is required.'
    }
    setErrors(newErrors)
    return newErrors
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const validationErrors = validateForm()
    if (Object.keys(validationErrors).length > 0) {
      const firstError = Object.values(validationErrors)[0]
      showToast(firstError, 'warning')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        requisition_id: formRequisition,
        issue_date: formIssueDate,
        purpose: formPurpose || undefined,
      }
      const res = await materialIssueApi.createFromRequisition(payload)
      showToast('Material Issue seeded from requisition successfully.', 'success')
      onHide()
      if (res?.data?.id || res?.id) {
        router.push(`/inventory-management/material-issue/${res?.data?.id || res?.id}?company=${companyId}`)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create Material Issue from requisition.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={() => !submitting && onHide()} backdrop="static" centered size="lg">
      <Form onSubmit={handleSubmit} noValidate>
        <Modal.Header closeButton={!submitting}>
          <Modal.Title className="fs-16 fw-semibold">Create From Requisition</Modal.Title>
        </Modal.Header>
        <Modal.Body className="py-3">
          <Row className="g-3">
            <Col xs={12} md={6}>
              <UniversalSearchableDropdown
                options={projectOptions}
                value={formProject}
                onChange={(e) => {
                  setFormProject(e.target.value)
                  setFormRequisition('')
                  setErrors((prev) => ({ ...prev, project: undefined, requisition: undefined }))
                }}
                label="Project"
                placeholder="Select Project"
                showIcon={false}
                required
                isInvalid={Boolean(errors.project)}
              />
              {errors.project && <div className="text-danger mt-1 fs-12 fw-medium">{errors.project}</div>}
            </Col>
            <Col xs={12} md={6}>
              <UniversalSearchableDropdown
                options={requisitionOptions}
                value={formRequisition}
                onChange={(e) => {
                  setFormRequisition(e.target.value)
                  setErrors((prev) => ({ ...prev, requisition: undefined }))
                }}
                label="Requisition"
                placeholder={!formProject ? 'Select Project First' : 'Select Requisition'}
                showIcon={false}
                required
                disabled={!formProject}
                isInvalid={Boolean(errors.requisition)}
              />
              {errors.requisition && <div className="text-danger mt-1 fs-12 fw-medium">{errors.requisition}</div>}
            </Col>
            <Col xs={12} md={6}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">
                  Issue Date <span className="text-danger">*</span>
                </Form.Label>
                <UniversalDatePicker
                  type="date"
                  value={formIssueDate}
                  max={new Date().toISOString().split('T')[0]}
                  onChange={(e) => {
                    setFormIssueDate(e.target.value)
                    setErrors((prev) => ({ ...prev, issue_date: undefined }))
                  }}
                  required
                  isInvalid={Boolean(errors.issue_date)}
                />
                {errors.issue_date && <div className="text-danger mt-1 fs-12 fw-medium">{errors.issue_date}</div>}
              </Form.Group>
            </Col>
            <Col xs={12} md={6}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">Purpose</Form.Label>
                <Form.Control
                  type="text"
                  value={formPurpose}
                  onChange={(e) => setFormPurpose(e.target.value)}
                  placeholder="Enter purpose of issue"
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="py-2">
          <ModalActions
            onCancel={onHide}
            cancelDisabled={submitting}
            primaryType="submit"
            primaryLabel="Seed & Create"
            primaryLoading={submitting}
            primaryDisabled={submitting}
          />
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
