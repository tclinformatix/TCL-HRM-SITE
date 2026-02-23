import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { Alert, Badge, Button, Col, Form, Modal, Row, Spinner } from "react-bootstrap";

const EditLayerModal = ({
    show,
    onHide,
    layer,           // the full layer object being edited
    formData,
    onChange,
    employees,
    loadingEmployees,
    submitting,
    onSubmit,
}) => {
    const { name, layer_number, employee_ids } = formData;

    const toggleEmployee = (empId) => {
        const updated = employee_ids.includes(empId)
            ? employee_ids.filter((id) => id !== empId)
            : [...employee_ids, empId];
        onChange({ employee_ids: updated });
    };

    const isValid = name?.trim() && layer_number && employee_ids.length > 0;

    return (
        <Modal show={show} onHide={onHide} size="lg" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                    Edit Signatory Layer
                </Modal.Title>
            </Modal.Header>

            <Modal.Body>
                <Form>
                    {/* Context: read-only */}
                    <Row className="mb-3">
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Company</Form.Label>
                                <Form.Control value={layer?.engine_name || ""} disabled readOnly />
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Engine</Form.Label>
                                <Form.Control value={layer?.engine_name || ""} disabled readOnly />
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
                                    value={name || ""}
                                    onChange={(e) => onChange({ name: e.target.value })}
                                    placeholder="e.g. Journal Entry Signatory Layer 1"
                                    disabled={submitting}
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
                                    min={1}
                                    value={layer_number || ""}
                                    onChange={(e) => onChange({ layer_number: e.target.value })}
                                    placeholder="e.g. 1"
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>
                    </Row>

                    {/* Employee Select */}
                    <Form.Group>
                        <Form.Label>
                            Signatories <span className="text-danger">*</span>{" "}
                            {employee_ids.length > 0 && (
                                <Badge bg="primary" className="ms-1">{employee_ids.length} selected</Badge>
                            )}
                        </Form.Label>
                        <Form.Control
                            type="text"
                            placeholder="Search by name or ID…"
                            onChange={(e) => onChange({ employeeSearch: e.target.value })}
                            value={formData.employeeSearch || ""}
                            className="mb-2"
                            disabled={submitting}
                        />
                        <div className="border rounded p-2" style={{ maxHeight: 220, overflowY: "auto" }}>
                            {loadingEmployees ? (
                                <div className="text-center py-3">
                                    <Spinner animation="border" size="sm" />
                                    <span className="ms-2 text-muted">Loading employees…</span>
                                </div>
                            ) : employees.length === 0 ? (
                                <p className="text-muted text-center mb-0 py-2">No employees found.</p>
                            ) : (
                                employees.map((emp) => (
                                    <Form.Check
                                        key={emp.employee_id}
                                        type="checkbox"
                                        id={`edit-emp-${emp.employee_id}`}
                                        checked={employee_ids.includes(emp.employee_id)}
                                        onChange={() => toggleEmployee(emp.employee_id)}
                                        disabled={submitting}
                                        className="mb-2"
                                        label={
                                            <div>
                                                <div className="fw-medium">{emp.employee_full_name}</div>
                                                <small className="text-muted">
                                                    ID: {emp.employee_id}
                                                    {emp.employee_designation?.title
                                                        ? ` • ${emp.employee_designation.title}`
                                                        : ""}
                                                </small>
                                            </div>
                                        }
                                    />
                                ))
                            )}
                        </div>
                    </Form.Group>

                    <Alert variant="warning" className="mt-3 mb-0">
                        <small>
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                            Changes to signatories may affect pending approval workflows.
                        </small>
                    </Alert>
                </Form>
            </Modal.Body>

            <Modal.Footer>
                <Button variant="secondary" onClick={onHide} disabled={submitting}>
                    Cancel
                </Button>
                <Button variant="primary" onClick={onSubmit} disabled={submitting || !isValid}>
                    {submitting ? (
                        <><Spinner animation="border" size="sm" className="me-1" />Updating…</>
                    ) : (
                        <><IconifyIcon icon="solar:check-circle-broken" className="me-1" />Update Layer</>
                    )}
                </Button>
            </Modal.Footer>
        </Modal>
    );
};

export default EditLayerModal;