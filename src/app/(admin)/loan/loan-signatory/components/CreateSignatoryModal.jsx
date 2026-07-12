'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Alert, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';

/**
 * CreateSignatoryModal Component
 * Modal for creating new loan signatory layers
 */
const CreateSignatoryModal = ({
    showCreateModal,
    setShowCreateModal,
    formData,
    handleCompanyChange,
    submitting,
    companies,
    handleLayerChange,
    employeeSearch,
    handleEmployeeSearch,
    loadingEmployees,
    availableEmployees,
    filteredCreateEmployees,
    handleEmployeeCheck,
    createSignatoryLayer
}) => {
    return (
        <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:users-group-rounded-broken" className="me-2" />
                    Add Loan Signatory Layer
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <Form>
                    <Row>
                        {/* Company Selection */}
                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Company <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    value={formData.company_id}
                                    onChange={handleCompanyChange}
                                    disabled={submitting}
                                >
                                    <option value="">Select Company</option>
                                    {companies.map(company => (
                                        <option key={company.id} value={company.id}>
                                            {company.name}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Col>

                        {/* Layer Number */}
                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Layer Number <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="number"
                                    value={formData.signatory_layer}
                                    onChange={handleLayerChange}
                                    disabled={submitting || !formData.company_id}
                                    placeholder="Enter layer number (1, 2, 3...)"
                                    min="1"
                                    required
                                />
                                <Form.Text className="text-muted">
                                    Layer 1 approves first, then Layer 2, and so on. Layers must be sequential.
                                </Form.Text>
                            </Form.Group>
                        </Col>
                    </Row>

                    {/* Employee Selection */}
                    <Form.Group className="mb-3">
                        <Form.Label>
                            Signatories <span className="text-danger">*</span>
                        </Form.Label>
                        {!formData.company_id && (
                            <Alert variant="info">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                Please select a company first to see available employees.
                            </Alert>
                        )}
                        <Form.Control
                            type="text"
                            placeholder="Search employees by name or ID..."
                            value={employeeSearch}
                            onChange={handleEmployeeSearch}
                            className="mb-2"
                            disabled={!formData.company_id}
                        />
                        {loadingEmployees ? (
                            <div className="text-center py-3">
                                <Spinner animation="border" size="sm" />
                                <span className="ms-2">Loading employees...</span>
                            </div>
                        ) : (
                            <div style={{
 maxHeight: '200px',
overflowY: 'auto' 
}} className="border rounded p-2">
                                {availableEmployees.length === 0 && formData.company_id && (
                                    <small className="text-muted">No available employees found for selected company</small>
                                )}
                                {filteredCreateEmployees.map(employee => (
                                    <Form.Check
                                        key={employee.employee_id}
                                        type="checkbox"
                                        id={`emp-create-${employee.employee_id}`}
                                        label={
                                            <div>
                                                <div className="fw-medium">{employee.employee_full_name}</div>
                                                <small className="text-muted">
                                                    ID: {employee.employee_id} • {employee.employee_designation?.title || employee.employee_designation_name || 'No Designation'}
                                                </small>
                                            </div>
                                        }
                                        checked={formData.employee_ids.includes(employee.employee_id)}
                                        disabled={employee.isDisabled || submitting}
                                        onChange={(e) => handleEmployeeCheck(e, employee)}
                                        className="mb-2"
                                    />
                                ))}
                            </div>
                        )}
                        <Form.Text className="text-muted">
                            Selected: {formData.employee_ids.length} employee{formData.employee_ids.length !== 1 ? 's' : ''}
                        </Form.Text>
                    </Form.Group>

                    {/* Warning Note */}
                    <Alert variant="warning" className="mb-0">
                        <small>
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                            <strong>Note:</strong> An employee can only be assigned to one signatory layer per company. Layers must be sequential (1, 2, 3...).
                        </small>
                    </Alert>
                </Form>
            </Modal.Body>
            <Modal.Footer>
                <AppButton 
                    variant="secondary" 
                    onClick={() => setShowCreateModal(false)} 
                    disabled={submitting}
                >
                    Cancel
                </AppButton>
                <AppButton
                    variant="primary"
                    onClick={createSignatoryLayer}
                    disabled={
                        submitting || 
                        !formData.company_id || 
                        !formData.signatory_layer || 
                        formData.employee_ids.length === 0
                    }
                >
                    {submitting ? (
                        <>
                            <Spinner animation="border" size="sm" className="me-1" />
                            Creating...
                        </>
                    ) : (
                        <>
                            <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                            Create Layer
                        </>
                    )}
                </AppButton>
            </Modal.Footer>
        </Modal>
    );
};

export default CreateSignatoryModal;