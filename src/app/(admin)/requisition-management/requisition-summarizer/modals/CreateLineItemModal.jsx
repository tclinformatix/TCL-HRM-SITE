import { useState, useEffect } from 'react'
import { Modal, Button, Form, Row, Col, Spinner, Alert } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { summarizerApi } from '../utils/summarizerApi'

const CreateLineItemModal = ({ show, onHide, onSave, companyId, headerTypeChoices }) => {
  const [projects, setProjects] = useState([])
  const [requisitions, setRequisitions] = useState([])
  const [requisitionLines, setRequisitionLines] = useState([])

  // Selection states
  const [selectedProject, setSelectedProject] = useState('')
  const [selectedRequisition, setSelectedRequisition] = useState('')
  const [selectedLine, setSelectedLine] = useState('')
  const [headerType, setHeaderType] = useState('')
  const [paidAmount, setPaidAmount] = useState('')
  const [remarks, setRemarks] = useState('')

  // Loading & error states
  const [loadingProjects, setLoadingProjects] = useState(false)
  const [loadingRequisitions, setLoadingRequisitions] = useState(false)
  const [loadingLines, setLoadingLines] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // Load projects when modal opens or companyId changes
  useEffect(() => {
    if (show && companyId) {
      loadProjects()
    } else {
      resetForm()
    }
  }, [show, companyId])

  // Load requisitions when selectedProject changes
  useEffect(() => {
    if (selectedProject) {
      loadRequisitions(selectedProject)
    } else {
      setRequisitions([])
      setSelectedRequisition('')
      setRequisitionLines([])
      setSelectedLine('')
    }
  }, [selectedProject])

  // Load lines when selectedRequisition changes
  useEffect(() => {
    if (selectedRequisition) {
      loadRequisitionLines(selectedRequisition)
    } else {
      setRequisitionLines([])
      setSelectedLine('')
    }
  }, [selectedRequisition])

  const loadProjects = async () => {
    setLoadingProjects(true)
    setError('')
    try {
      const data = await summarizerApi.getLineItemUtils(companyId)
      setProjects(data.projects || [])
    } catch (err) {
      setError(err.message || 'Failed to load projects list')
    } finally {
      setLoadingProjects(false)
    }
  }

  const loadRequisitions = async (projectCode) => {
    setLoadingRequisitions(true)
    setError('')
    try {
      const data = await summarizerApi.getLineItemUtils(companyId, projectCode)
      setRequisitions(data.requisitions || [])
    } catch (err) {
      setError(err.message || 'Failed to load requisitions for this project')
    } finally {
      setLoadingRequisitions(false)
    }
  }

  const loadRequisitionLines = async (reqId) => {
    setLoadingLines(true)
    setError('')
    try {
      const data = await summarizerApi.getLineItemUtils(companyId, selectedProject, reqId)
      setRequisitionLines(data.requisition_lines || [])
    } catch (err) {
      setError(err.message || 'Failed to load requisition line items')
    } finally {
      setLoadingLines(false)
    }
  }

  const resetForm = () => {
    setSelectedProject('')
    setSelectedRequisition('')
    setSelectedLine('')
    setHeaderType('')
    setPaidAmount('')
    setRemarks('')
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!selectedLine || !headerType || paidAmount === '') {
      setError('Please fill in all required fields')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      const payload = {
        header_type: headerType,
        requisition_line: selectedLine,
        paid: parseFloat(paidAmount),
        remarks: remarks.trim(),
      }

      await summarizerApi.createLineItem(payload)
      onSave()
      onHide()
    } catch (err) {
      setError(err.message || 'Failed to create requisition line summary')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <Modal.Header closeButton className="border-0 pb-0">
        <Modal.Title className="d-flex align-items-center gap-2 text-primary fw-semibold">
          <IconifyIcon icon="solar:add-circle-bold-duotone" className="fs-24 text-primary" />
          Add Daily Site Requisition
        </Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body className="py-3">
          {error && (
            <Alert variant="danger" className="d-flex align-items-center gap-2 py-2 px-3 mb-3">
              <IconifyIcon icon="solar:danger-triangle-bold-duotone" className="fs-18 flex-shrink-0" />
              <div className="small">{error}</div>
            </Alert>
          )}

          <Row className="g-3">
            {/* Project Selection */}
            <Col md={6}>
              <Form.Group controlId="projectSelect">
                <Form.Label className="small fw-semibold text-muted">
                  Project <span className="text-danger">*</span>
                </Form.Label>
                <div className="position-relative">
                  <Form.Select
                    required
                    value={selectedProject}
                    onChange={(e) => setSelectedProject(e.target.value)}
                    disabled={loadingProjects || submitting}
                  >
                    <option value="">Choose Project...</option>
                    {projects.map((proj) => (
                      <option key={proj.project_code} value={proj.project_code}>
                        {proj.project_name} ({proj.project_code})
                      </option>
                    ))}
                  </Form.Select>
                  {loadingProjects && (
                    <Spinner
                      animation="border"
                      size="sm"
                      className="position-absolute end-0 top-50 translate-middle-y me-4 text-muted"
                    />
                  )}
                </div>
              </Form.Group>
            </Col>

            {/* Requisition Selection */}
            <Col md={6}>
              <Form.Group controlId="requisitionSelect">
                <Form.Label className="small fw-semibold text-muted">
                  Requisition Number <span className="text-danger">*</span>
                </Form.Label>
                <div className="position-relative">
                  <Form.Select
                    required
                    value={selectedRequisition}
                    onChange={(e) => setSelectedRequisition(e.target.value)}
                    disabled={!selectedProject || loadingRequisitions || submitting}
                  >
                    <option value="">
                      {!selectedProject ? 'Select project first...' : 'Choose Requisition...'}
                    </option>
                    {requisitions.map((req) => (
                      <option key={req.id} value={req.id}>
                        {req.requisition_no}
                      </option>
                    ))}
                  </Form.Select>
                  {loadingRequisitions && (
                    <Spinner
                      animation="border"
                      size="sm"
                      className="position-absolute end-0 top-50 translate-middle-y me-4 text-muted"
                    />
                  )}
                </div>
              </Form.Group>
            </Col>

            {/* Requisition Line Selection */}
            <Col md={6}>
              <Form.Group controlId="lineSelect">
                <Form.Label className="small fw-semibold text-muted">
                  Line No / Item <span className="text-danger">*</span>
                </Form.Label>
                <div className="position-relative">
                  <Form.Select
                    required
                    value={selectedLine}
                    onChange={(e) => setSelectedLine(e.target.value)}
                    disabled={!selectedRequisition || loadingLines || submitting}
                  >
                    <option value="">
                      {!selectedRequisition ? 'Select requisition first...' : 'Choose Requisition Line...'}
                    </option>
                    {requisitionLines.map((line) => (
                      <option key={line.id} value={line.id}>
                        Line No: {line.line_no}
                      </option>
                    ))}
                  </Form.Select>
                  {loadingLines && (
                    <Spinner
                      animation="border"
                      size="sm"
                      className="position-absolute end-0 top-50 translate-middle-y me-4 text-muted"
                    />
                  )}
                </div>
              </Form.Group>
            </Col>

            {/* Header Type */}
            <Col md={6}>
              <Form.Group controlId="headerTypeSelect">
                <Form.Label className="small fw-semibold text-muted">
                  Header Type <span className="text-danger">*</span>
                </Form.Label>
                <Form.Select
                  required
                  value={headerType}
                  onChange={(e) => setHeaderType(e.target.value)}
                  disabled={submitting}
                >
                  <option value="">Choose Header Type...</option>
                  {Object.entries(headerTypeChoices || {}).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            {/* Paid Amount */}
            <Col md={6}>
              <Form.Group controlId="paidAmountInput">
                <Form.Label className="small fw-semibold text-muted">
                  Paid Amount (৳) <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  required
                  placeholder="Enter paid amount"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  disabled={submitting}
                  min="0"
                />
              </Form.Group>
            </Col>

            {/* Remarks */}
            <Col md={6}>
              <Form.Group controlId="remarksInput">
                <Form.Label className="small fw-semibold text-muted">Remarks</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  placeholder="Enter remarks (optional)"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  disabled={submitting}
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>

        <Modal.Footer className="border-0 pt-0">
          <Button variant="outline-secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <Spinner animation="border" size="sm" className="me-2" />
                Saving...
              </>
            ) : (
              <>
                <IconifyIcon icon="solar:diskette-bold" className="me-2" />
                Save Requisition
              </>
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateLineItemModal
