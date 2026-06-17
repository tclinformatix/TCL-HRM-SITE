import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { Alert, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import SearchableCheckboxList from '@/components/SearchableCheckboxList'
import { toggleEmployeeId } from '@/utils/employeeToggle'
import { useMemo } from 'react'

// ─── Component ────────────────────────────────────────────────────────────────

const EditLayerModal = ({
  show,
  onHide,
  layer,
  formData,
  onChange,
  employees,
  loadingEmployees,
  loadingDetail, // true while API calls are in-flight after modal opens
  submitting,
  onSubmit,
  error,
}) => {
  const { name, layer_number, employee_ids } = formData

  const formattedEmployees = useMemo(() => {
    return employees.map((emp) => ({
      id: String(emp.employee_id),
      name: emp.employee_full_name,
      subtitle: emp.employee_designation?.title || '',
    }))
  }, [employees])

  const toggleEmployee = (empId) => {
    const updated = toggleEmployeeId(empId, employee_ids)
    onChange({ employee_ids: updated })
  }

  const handleSelectAll = (ids, select) => {
    const stringIds = ids.map(String)
    const currentStringIds = employee_ids.map(String)
    if (select) {
      const newSelection = Array.from(new Set([...currentStringIds, ...stringIds]))
      onChange({ employee_ids: newSelection })
    } else {
      const newSelection = currentStringIds.filter((id) => !stringIds.includes(id))
      onChange({ employee_ids: newSelection })
    }
  }

  const isValid = !loadingDetail && name?.trim() && layer_number && employee_ids.length > 0

  return (
    <Modal show={show} onHide={onHide} size="lg" centered>
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
          Edit Signatory Layer
          {loadingDetail && <Spinner animation="border" size="sm" className="ms-2 text-muted" />}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {error != '' && (
          <Row>
            <Col xl={12}>
              <Alert variant="danger" className="d-flex align-items-center gap-2">
                <IconifyIcon icon={'solar:danger-circle-broken'} className="fs-18 flex-shrink-0" />
                {error}
              </Alert>
            </Col>
          </Row>
        )}
        <Form>
          {/* Context: read-only */}
          <Row className="mb-3">
            <Col md={6}>
              <Form.Group>
                <Form.Label>Engine</Form.Label>
                <Form.Control value={layer?.engine_name || ''} disabled readOnly />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label>Current Layer #</Form.Label>
                <Form.Control value={layer ? `Layer ${layer.layer_number}` : ''} disabled readOnly />
              </Form.Group>
            </Col>
          </Row>

          <Row>
            <Col md={8}>
              <Form.Group>
                <Form.Label>
                  Layer Name <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  value={name || ''}
                  onChange={(e) => onChange({ name: e.target.value })}
                  placeholder="e.g. Voucher Signatory Layer 1"
                  disabled={submitting}
                />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group>
                <Form.Label>
                  New Layer Number <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  min={1}
                  value={layer_number || ''}
                  onChange={(e) => onChange({ layer_number: e.target.value })}
                  placeholder="e.g. 1"
                  disabled={submitting}
                />
                <Form.Text className="text-muted">Layer 1 approves first.</Form.Text>
              </Form.Group>
            </Col>
          </Row>

          <Row className="mb-3">
            <Col md={12}>
              <Form.Group>
                <Form.Check
                  type="checkbox"
                  id="can-override"
                  label="Can Override"
                  checked={formData.can_override}
                  onChange={(e) => onChange({ can_override: e.target.checked })}
                  disabled={submitting}
                />
              </Form.Group>
            </Col>
          </Row>

          {/* Searchable Checkbox List for Signatories */}
          {loadingDetail || loadingEmployees ? (
            <div className="text-center py-5">
              <Spinner animation="border" variant="primary" />
              <p className="mt-2 text-muted">Loading employees…</p>
            </div>
          ) : (
            <SearchableCheckboxList
              label="Signatories"
              required
              items={formattedEmployees}
              selectedIds={employee_ids.map(String)}
              onToggle={toggleEmployee}
              onSelectAll={handleSelectAll}
              placeholder="Search by name or ID…"
              disabled={submitting}
              maxHeight="240px"
            />
          )}

          <Alert variant="warning" className="mt-3 mb-0">
            <small>
              <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
              Changes to signatories may affect pending approval workflows.
            </small>
          </Alert>
        </Form>
      </Modal.Body>

      <Modal.Footer>
        <AppButton variant="outline-secondary" onClick={onHide} disabled={submitting}>
          <IconifyIcon icon="solar:close-circle-broken" />
          Cancel
        </AppButton>
        <AppButton variant="primary" onClick={onSubmit} disabled={submitting || !isValid}>
          {submitting ? (
            <>
              <Spinner animation="border" size="sm" />
              Updating…
            </>
          ) : (
            <>
              <IconifyIcon icon="solar:diskette-broken" />
              Update Layer
            </>
          )}
        </AppButton>
      </Modal.Footer>
    </Modal>
  )
}

export default EditLayerModal
