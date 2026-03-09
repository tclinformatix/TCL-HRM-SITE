import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { Alert, Badge, Button, Col, Form, Modal, Placeholder, Row, Spinner } from "react-bootstrap";
import EmployeeCheckbox from "./EmployeeCheckbox";

// ─── Component ────────────────────────────────────────────────────────────────

const EditLayerModal = ({
    show,
    onHide,
    layer,
    formData,
    onChange,
    employees,
    loadingEmployees,
    loadingDetail,      // true while API calls are in-flight after modal opens
    submitting,
    onSubmit,
    error
}) => {
    const { name, layer_number, employee_ids } = formData;

    const toggleEmployee = (empId) => {
        const updated = employee_ids.includes(empId)
            ? employee_ids.filter((id) => id !== empId)
            : [...employee_ids, empId];
        onChange({ employee_ids: updated });
    };

    const isValid = !loadingDetail && name?.trim() && layer_number && employee_ids.length > 0;

    return (
        <Modal show={show} onHide={onHide} size="lg" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                    Edit Signatory Layer
                    {loadingDetail && (
                        <Spinner animation="border" size="sm" className="ms-2 text-muted" />
                    )}
                </Modal.Title>
            </Modal.Header>

            <Modal.Body>
            {error != "" && 
                <Row>
                    <Col xl={12}>
                        <Alert
                            variant="danger"
                            //dismissible
                            //onClose={() => setMessage(EMPTY_MESSAGE)}
                            className="d-flex align-items-center gap-2"
                        >
                            <IconifyIcon
                                icon={"solar:danger-circle-broken"}
                                className="fs-18 flex-shrink-0"
                            />
                            {error}
                        </Alert>
                    </Col>
                </Row>
            }
                <Form>
                    {/* Context: read-only */}
                    <Row className="mb-3">
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Engine</Form.Label>
                                <Form.Control value={layer?.engine_name || ""} disabled readOnly />
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Current Layer #</Form.Label>
                                <Form.Control
                                    value={layer ? `Layer ${layer.layer_number}` : ""}
                                    disabled readOnly
                                />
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
                                    value={name || ""}
                                    onChange={(e) => onChange({ name: e.target.value })}
                                    placeholder="e.g. Journal Voucher Signatory Layer 1"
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
                                    value={layer_number || ""}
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

                    {/* Employee list */}
                    <Form.Group>
                        <div className="d-flex align-items-center justify-content-between mb-1">
                            <Form.Label className="mb-0">
                                Signatories <span className="text-danger">*</span>
                            </Form.Label>
                            {employee_ids.length > 0 && (
                                <Badge bg="primary">{employee_ids.length} selected</Badge>
                            )}
                        </div>

                        <Form.Control
                            type="text"
                            placeholder="Search by name or ID…"
                            onChange={(e) => onChange({ employeeSearch: e.target.value })}
                            value={formData.employeeSearch || ""}
                            className="mb-2"
                            disabled={submitting || loadingDetail}
                        />

                        <div className="border rounded p-2" style={{ maxHeight: 240, overflowY: "auto" }}>
                            {loadingDetail || loadingEmployees ? (
                                // Skeleton rows while loading
                                <Spinner animation="border" className="ms-2 text-muted" />
                            ) : employees.length === 0 ? (
                                <p className="text-muted text-center mb-0 py-2 small">No employees found.</p>
                            ) : (
                                <>
                                    {/* Visual separator between selected and unselected */}
                                    {employee_ids.length > 0 && employees.some(e => !employee_ids.includes(e.employee_id)) && (
                                        <>
                                            <div className="text-muted small px-1 mb-1 fw-semibold">
                                                <IconifyIcon icon="solar:check-circle-broken" className="me-1 text-success" />
                                                Selected ({employee_ids.length})
                                            </div>
                                            {employees
                                                .filter((e) => employee_ids.includes(e.employee_id))
                                                .map((emp) => <EmployeeCheckbox 
                                                                key={emp.employee_id} 
                                                                emp={emp} 
                                                                checked={true}  
                                                                onToggle={toggleEmployee} 
                                                                disabled={submitting} 
                                                                />)
                                            }
                                            <hr className="my-2" />
                                            <div className="text-muted small px-1 mb-1 fw-semibold">Others</div>
                                            {employees
                                                .filter((e) => !employee_ids.includes(e.employee_id))
                                                .map((emp) => <EmployeeCheckbox key={emp.employee_id} emp={emp} checked={false} onToggle={toggleEmployee} disabled={submitting} />)
                                            }
                                        </>
                                    )}
                                    {/* No selection yet or search active — show flat list */}
                                    {(employee_ids.length === 0 || !employees.some(e => !employee_ids.includes(e.employee_id))) &&
                                        employees.map((emp) => (
                                            <EmployeeCheckbox
                                                key={emp.employee_id}
                                                emp={emp}
                                                checked={employee_ids.includes(emp.employee_id)}
                                                onToggle={toggleEmployee}
                                                disabled={submitting}
                                            />
                                        ))
                                    }
                                </>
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