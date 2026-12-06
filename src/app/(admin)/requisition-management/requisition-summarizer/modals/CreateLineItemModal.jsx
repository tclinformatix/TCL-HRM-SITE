import { useState, useEffect } from 'react'
import { Modal, Form, Row, Col, Spinner, Alert } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { summarizerApi } from '../utils/summarizerApi'
import { unwrapMetadataPage } from '../../requisition-list/utils/requisitionApi'

const CreateLineItemModal = ({ show, onHide, onSave, companyId, headerTypeChoices }) => {
  const [projects, setProjects] = useState([])
  const [requisitions, setRequisitions] = useState([])
  const [requisitionLines, setRequisitionLines] = useState([])

  // Selection states
  const [selectedProject, setSelectedProject] = useState('')
  const [selectedRequisition, setSelectedRequisition] = useState('')
  const [selectedLine, setSelectedLine] = useState('')
  const [headerType, setHeaderType] = useState('')
  const [paidAmount, setPaidAmount] = useState('0')
  const [remarks, setRemarks] = useState('')
  const [lineAmount, setLineAmount] = useState('')
  const [paidError, setPaidError] = useState('')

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
      setLineAmount('')
    }
  }, [selectedProject])

  // Load lines when selectedRequisition changes
  useEffect(() => {
    if (selectedRequisition) {
      loadRequisitionLines(selectedRequisition)
    } else {
      setRequisitionLines([])
      setSelectedLine('')
      setLineAmount('')
    }
  }, [selectedRequisition])

  useEffect(() => {
    if (!selectedLine || !selectedRequisition || !selectedProject || !companyId) {
      setLineAmount('')
      return
    }

    const fetchSelectedLine = async () => {
      setLoadingLines(true)
      setError('')
      try {
        const data = await summarizerApi.getLineItemUtils({
          company_id: companyId,
          project_code: selectedProject,
          requisition_id: selectedRequisition,
          requisition_lines: 'true',
        })
        const lines = data?.requisition_lines || []
        setRequisitionLines(lines)
        const match = lines.find((line) => String(line.id) === String(selectedLine))
        setLineAmount(match ? String(match.amount ?? '') : '')
      } catch (err) {
        setError(err.message || 'Failed to load requisition line details')
      } finally {
        setLoadingLines(false)
      }
    }

    fetchSelectedLine()
  }, [selectedLine, selectedRequisition, selectedProject, companyId])

  // Live validation: ensure paidAmount <= lineAmount as user types
  useEffect(() => {
    if (paidAmount === '') {
      setPaidError('')
      return
    }

    const numericPaid = parseFloat(paidAmount)
    const numericLineAmount = parseFloat(lineAmount || '0')
    if (!Number.isNaN(numericLineAmount) && numericPaid > numericLineAmount) {
      setPaidError('Paid amount cannot be greater than line amount')
    } else {
      setPaidError('')
    }
  }, [paidAmount, lineAmount])

  const loadProjects = async () => {
    setLoadingProjects(true)
    setError('')
    try {
      const data = await summarizerApi.getLineItemUtils({
        company_id: companyId,
        projects: 'true',
      })
      setProjects(unwrapMetadataPage(data?.projects))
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
      const data = await summarizerApi.getLineItemUtils({
        company_id: companyId,
        project_code: projectCode,
        requisitions: 'true',
      })
      setRequisitions(unwrapMetadataPage(data?.requisitions))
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
      const data = await summarizerApi.getLineItemUtils({
        company_id: companyId,
        project_code: selectedProject,
        requisition_id: reqId,
        requisition_lines: 'true',
      })
      setRequisitionLines(data?.requisition_lines || [])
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
    setPaidAmount('0')
    setRemarks('')
    setLineAmount('')
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!selectedLine || !headerType || paidAmount === '') {
      setError('Please fill in all required fields')
      return
    }

    const numericPaid = parseFloat(paidAmount)
    const numericLineAmount = parseFloat(lineAmount || '0')
    if (!Number.isNaN(numericLineAmount) && numericPaid > numericLineAmount) {
      setError('Paid amount cannot be greater than line amount')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      const payload = {
        header_type: headerType,
        requisition_line: selectedLine,
        paid: numericPaid,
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

  // Format lookup items for UniversalSearchableDropdown components
  const projectOptions = projects.map((p) => ({
    label: `${p.project_name} (${p.project_code})`,
    value: p.project_code,
  }))

  const requisitionOptions = requisitions.map((r) => ({
    label: r.requisition_no,
    value: String(r.id),
  }))

  const lineOptions = requisitionLines.map((l) => ({
    label: `Line No: ${l.line_no} - ${l.requisition_item || ''}`.trim(),
    value: String(l.id),
  }))

  const headerTypeOptions = Object.entries(headerTypeChoices || {}).map(([key, label]) => ({
    label,
    value: key,
  }))

  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <Modal.Header closeButton className="border-0 pb-0">
        <Modal.Title className="d-flex align-items-center gap-2 text-primary fw-semibold fs-18">
          <IconifyIcon icon="solar:add-circle-bold-duotone" className="fs-22 text-primary" />
          Add Daily Site Requisition
        </Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body className="py-3">
          {error && (
            <Alert variant="danger" className="d-flex align-items-center gap-2 py-2 px-3 mb-3">
              <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0" />
              <div className="small">{error}</div>
            </Alert>
          )}

          <Row className="g-3">
            {/* Project Selection */}
            <Col md={6}>
              <div className="position-relative">
                <UniversalSearchableDropdown
                  options={projectOptions}
                  value={selectedProject}
                  onChange={(e) => setSelectedProject(e.target.value)}
                  disabled={loadingProjects || submitting}
                  placeholder="Choose Project..."
                  label={
                    <span className="small fw-semibold text-muted">
                      Project <span className="text-danger">*</span>
                    </span>
                  }
                  showIcon={false}
                  compact
                  required
                />
                {loadingProjects && (
                  <Spinner animation="border" size="sm" className="position-absolute end-0 top-50 translate-middle-y me-4 mt-2 text-muted" />
                )}
              </div>
            </Col>

            {/* Requisition Selection */}
            <Col md={6}>
              <div className="position-relative">
                <UniversalSearchableDropdown
                  options={requisitionOptions}
                  value={selectedRequisition}
                  onChange={(e) => setSelectedRequisition(e.target.value)}
                  disabled={!selectedProject || loadingRequisitions || submitting}
                  placeholder={!selectedProject ? 'Select project first...' : 'Choose Requisition...'}
                  label={
                    <span className="small fw-semibold text-muted">
                      Requisition Number <span className="text-danger">*</span>
                    </span>
                  }
                  showIcon={false}
                  compact
                  required
                />
                {loadingRequisitions && (
                  <Spinner animation="border" size="sm" className="position-absolute end-0 top-50 translate-middle-y me-4 mt-2 text-muted" />
                )}
              </div>
            </Col>

            {/* Requisition Line Selection */}
            <Col md={6}>
              <div className="position-relative">
                <UniversalSearchableDropdown
                  options={lineOptions}
                  value={selectedLine}
                  onChange={(e) => setSelectedLine(e.target.value)}
                  disabled={!selectedRequisition || loadingLines || submitting}
                  placeholder={!selectedRequisition ? 'Select requisition first...' : 'Choose Requisition Line...'}
                  label={
                    <span className="small fw-semibold text-muted">
                      Line No / Item <span className="text-danger">*</span>
                    </span>
                  }
                  showIcon={false}
                  compact
                  required
                />
                {loadingLines && (
                  <Spinner animation="border" size="sm" className="position-absolute end-0 top-50 translate-middle-y me-4 mt-2 text-muted" />
                )}
              </div>
            </Col>

            {/* Header Type */}
            <Col md={6}>
              <UniversalSearchableDropdown
                options={headerTypeOptions}
                value={headerType}
                onChange={(e) => setHeaderType(e.target.value)}
                disabled={submitting}
                placeholder="Choose Header Type..."
                label={
                  <span className="small fw-semibold text-muted">
                    Header Type <span className="text-danger">*</span>
                  </span>
                }
                showIcon={false}
                compact
                required
              />
            </Col>

            {/* Line Amount */}
            <Col md={6}>
              <Form.Group controlId="lineAmountInput">
                <Form.Label className="small fw-semibold text-muted">Line Amount (৳)</Form.Label>
                <Form.Control type="text" value={lineAmount} disabled placeholder="Line amount" />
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
                {paidError && <div className="form-text text-danger">{paidError}</div>}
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
          <AppButton variant="outline-secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton variant="primary" type="submit" disabled={submitting || Boolean(paidError) || !selectedLine || !headerType}>
            {submitting ? (
              <>
                <Spinner animation="border" size="sm" className="me-2" />
                Saving...
              </>
            ) : (
              <>
                <IconifyIcon icon="solar:diskette-broken" className="me-2" />
                Save Requisition
              </>
            )}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateLineItemModal
