import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { Alert, Badge, Button, Col, Form, Modal, Row, Spinner } from "react-bootstrap";
import EmployeeCheckbox from "./EmployeeCheckbox";

// ─── Component ────────────────────────────────────────────────────────────────

const CreateLayerModal = ({
    show,
    onHide,
    selectedCompany,
    selectedEngine,
    formData,
    onChange,
    employees,
    loadingEmployees,
    submitting,
    onSubmit,
    error = "",
}) => {
    const { name, layer_number, employee_ids } = formData;

    const toggleEmployee = (empId) => {
        const updated = employee_ids.includes(empId)
            ? employee_ids.filter((id) => id !== empId)
            : [...employee_ids, empId];
        onChange({ employee_ids: updated });
    };

    const hasSelected   = employee_ids.length > 0;
    const hasUnselected = employees.some((e) => !employee_ids.includes(e.employee_id));
    const showGroups    = hasSelected && hasUnselected && !formData.employeeSearch;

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
                                <Form.Label>Company</Form.Label>
                                <Form.Control value={selectedCompany?.company_name || ""} disabled readOnly />
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Engine</Form.Label>
                                <Form.Control value={selectedEngine?.name || ""} disabled readOnly />
                            </Form.Group>
                        </Col>
                    </Row>

                    {/* Layer Name & Number */}
                    <Row >
                        <Col md={8}>
                            <Form.Group>
                                <Form.Label>
                                    Layer Name <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    value={name}
                                    onChange={(e) => onChange({ name: e.target.value })}
                                    placeholder="e.g. Journal Voucher Signatory Layer 1"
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
                                    min={1}
                                    value={layer_number}
                                    onChange={(e) => onChange({ layer_number: e.target.value })}
                                    placeholder="e.g. 1"
                                    disabled={submitting}
                                    required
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

                    {/* Employee Search & Select */}
                    <Form.Group>
                        <div className="d-flex align-items-center justify-content-between mb-1">
                            <Form.Label className="mb-0">
                                Signatories <span className="text-danger">*</span>
                            </Form.Label>
                            {hasSelected && (
                                <Badge bg="primary">{employee_ids.length} selected</Badge>
                            )}
                        </div>

                        <Form.Control
                            type="text"
                            placeholder="Search by name or ID…"
                            onChange={(e) => onChange({ employeeSearch: e.target.value })}
                            value={formData.employeeSearch || ""}
                            className="mb-2"
                            disabled={submitting}
                        />

                        <div className="border rounded p-2" style={{ maxHeight: 240, overflowY: "auto" }}>
                            {loadingEmployees ? (
                                <div className="text-center py-3">
                                    <Spinner animation="border" size="sm" />
                                    <span className="ms-2 text-muted small">Loading employees…</span>
                                </div>
                            ) : employees.length === 0 ? (
                                <p className="text-muted text-center mb-0 py-2 small">No employees found.</p>
                            ) : showGroups ? (
                                // ── Grouped view: selected pinned to top ──
                                <>
                                    <div className="text-muted small px-1 mb-1 fw-semibold">
                                        <IconifyIcon icon="solar:check-circle-broken" className="me-1 text-success" />
                                        Selected ({employee_ids.length})
                                    </div>
                                    {employees
                                        .filter((e) => employee_ids.includes(e.employee_id))
                                        .map((emp) => (
                                            <EmployeeCheckbox
                                                key={emp.employee_id}
                                                emp={emp}
                                                checked={true}
                                                onToggle={toggleEmployee}
                                                disabled={submitting}
                                            />
                                        ))
                                    }
                                    <hr className="my-2" />
                                    <div className="text-muted small px-1 mb-1 fw-semibold">Others</div>
                                    {employees
                                        .filter((e) => !employee_ids.includes(e.employee_id))
                                        .map((emp) => (
                                            <EmployeeCheckbox
                                                key={emp.employee_id}
                                                emp={emp}
                                                checked={false}
                                                onToggle={toggleEmployee}
                                                disabled={submitting}
                                            />
                                        ))
                                    }
                                </>
                            ) : (
                                // ── Flat view: no selection yet, or searching ──
                                employees.map((emp) => (
                                    <EmployeeCheckbox
                                        key={emp.employee_id}
                                        emp={emp}
                                        checked={employee_ids.includes(emp.employee_id)}
                                        onToggle={toggleEmployee}
                                        disabled={submitting}
                                    />
                                ))
                            )}
                        </div>
                    </Form.Group>

                    <Alert variant="info" className="mt-3 mb-0">
                        <small>
                            <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                            Layers are numbered sequentially — Layer 1 approves first, then Layer 2, and so on.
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
                        <><Spinner animation="border" size="sm" className="me-1" />Creating…</>
                    ) : (
                        <><IconifyIcon icon="solar:check-circle-broken" className="me-1" />Create Layer</>
                    )}
                </Button>
            </Modal.Footer>
        </Modal>
    );
};

export default CreateLayerModal;