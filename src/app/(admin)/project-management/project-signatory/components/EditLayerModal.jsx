import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Col, Form, Modal, Row, Spinner } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import InfoAlert from '@/components/ui/InfoAlert';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const EditLayerModal = ({
  show,
  onHide,
  layer,
  formData,
  onChange,
  fetchEmployees,
  initialSignatories = [],
  loadingDetail,
  submitting,
  onSubmit,
}) => {
  const { name, layer_number, employee_ids } = formData;

  const isValid = !loadingDetail && name?.trim() && layer_number && employee_ids.length > 0;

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
        <Form>
          {/* Context: read-only */}
          <Row className="mb-3">
            <Col md={6}>
              <Form.Group>
                <Form.Label>Project</Form.Label>
                <Form.Control value={layer?.project_name || layer?.project_code || ''} disabled readOnly />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label>Current Layer #</Form.Label>
                <Form.Control value={layer ? `Layer ${layer.layer_number}` : ''} disabled readOnly />
              </Form.Group>
            </Col>
          </Row>

          <Row className="mb-3">
            <Col md={8}>
              <Form.Group>
                <Form.Label>
                  Layer Name <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  value={name || ''}
                  onChange={(e) => onChange({ name: e.target.value })}
                  placeholder="e.g. Project Lead Approval"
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
                  disabled
                />
                <Form.Text className="text-muted">Layer 1 approves first.</Form.Text>
              </Form.Group>
            </Col>
          </Row>

          {/* UniversalSearchableDropdown for Signatories */}
          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold text-dark fs-13">
              Signatories <span className="text-danger">*</span>
            </Form.Label>
            {!loadingDetail && (
              <UniversalSearchableDropdown
                fetchOptions={fetchEmployees}
                options={initialSignatories}
                value={employee_ids.map(String)}
                onChange={(e) => {
                  onChange({ employee_ids: e.target.value || [] });
                }}
                placeholder="Select signatories..."
                name="employee_ids"
                isMulti
                showIcon={false}
                valueKey="employee_id"
                labelKey="{employee_full_name} ({employee_id})"
                disabled={submitting}
              />
            )}
          </Form.Group>

          <InfoAlert variant="warning" icon="solar:danger-triangle-broken" className="mt-3 mb-0">
            <small>Changes to signatories may affect pending approval workflows.</small>
          </InfoAlert>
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
  );
};

export default EditLayerModal;
