import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Col, Form, Modal, Row, Spinner } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import InfoAlert from '@/components/ui/InfoAlert';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const CreateLayerModal = ({
  show,
  onHide,
  selectedCompany,
  selectedProject,
  formData,
  onChange,
  fetchEmployees,
  submitting,
  onSubmit,
}) => {
  const { name, layer_number, employee_ids } = formData;

  const isValid = name.trim() && layer_number && employee_ids.length > 0;

  return (
    <Modal show={show} onHide={onHide} size="lg" centered>
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
          Create Signatory Layer
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <Form>
          {/* Context: read-only */}
          <Row className="mb-3">
            <Col md={6}>
              <Form.Group>
                <Form.Label>Company</Form.Label>
                <Form.Control value={selectedCompany?.company_name || ''} disabled readOnly />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label>Project</Form.Label>
                <Form.Control 
                  value={
                    selectedProject 
                      ? (selectedProject.project_name 
                          ? `${selectedProject.project_name} (${selectedProject.project_code})` 
                          : selectedProject.label || selectedProject.value || '') 
                      : ''
                  } 
                  disabled 
                  readOnly 
                />
              </Form.Group>
            </Col>
          </Row>

          {/* Layer Name & Number */}
          <Row className="mb-3">
            <Col md={8}>
              <Form.Group>
                <Form.Label>
                  Layer Name <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  value={name}
                  onChange={(e) => onChange({ name: e.target.value })}
                  placeholder="e.g. Project Lead Approval"
                  disabled={submitting}
                  required
                />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group>
                <Form.Label>
                  Layer Number <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  value={layer_number}
                  disabled
                  readOnly
                  required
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
            <UniversalSearchableDropdown
              fetchOptions={fetchEmployees}
              options={[]}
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
          </Form.Group>

          {/* <InfoAlert className="mt-3 mb-0">
            <small>Layers are numbered sequentially — Layer 1 approves first, then Layer 2, and so on.</small>
          </InfoAlert> */}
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
              Creating…
            </>
          ) : (
            <>
              <IconifyIcon icon="solar:diskette-broken" />
              Create Layer
            </>
          )}
        </AppButton>
      </Modal.Footer>
    </Modal>
  );
};

export default CreateLayerModal;
