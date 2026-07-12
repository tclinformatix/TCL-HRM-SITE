'use client';

import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { Modal, Row, Col, Spinner, Alert, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';

/**
 * EditSignatoryModal Component
 * Modal for editing existing loan signatory layers
 */
const EditSignatoryModal = ({
    showEditModal,
    setShowEditModal,
    selectedLayer,
    handleLayerChange,
    formData,
    submitting,
    editEmployeeSearch,
    handleSearchChange,
    loadingEmployees,
    availableEmployees,
    filteredEditEmployees,
    handleEmployeeSelect,
    handleUpdateSignatoryLayer,
}) => {
    return (
        <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:users-group-rounded-broken" className="me-2" />
                    Edit Loan Signatory Layer
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {selectedLayer && (
                    <Form>
                        <Row>
                            {/* Company (Read-only) */}
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Company</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={selectedLayer.company_name}
                                        disabled
                                        readOnly
                                    />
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
                                        disabled={submitting}
                                        placeholder="Enter layer number"
                                        min="1"
                                        required
                                    />
                                    <Form.Text className="text-muted">
                                        Changing layer number may affect sequential order
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                        </Row>

                        {/* Employee Selection */}
                        <Form.Group className="mb-3">
                            <Form.Label>
                                Signatories <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Search employees by name or ID..."
                                value={editEmployeeSearch}
                                onChange={handleSearchChange} 
                                className="mb-2"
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
                                        <small className="text-muted">No available employees found</small>
                                    )}
                                    {filteredEditEmployees.map(employee => (
                                        <Form.Check
                                            key={employee.employee_id}
                                            type="checkbox"
                                            id={`emp-edit-${employee.employee_id}`}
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
                                            onChange={(e) => handleEmployeeSelect(e, employee)} 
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
                                <strong>Note:</strong> An employee can only be assigned to one signatory layer per company. Changing layer numbers may break sequential order.
                            </small>
                        </Alert>
                    </Form>
                )}
            </Modal.Body>
            <Modal.Footer>
                <AppButton 
                    variant="secondary" 
                    onClick={() => setShowEditModal(false)} 
                    disabled={submitting}
                >
                    Cancel
                </AppButton>
                <AppButton
                    variant="primary"
                    onClick={handleUpdateSignatoryLayer}
                    disabled={
                        submitting || 
                        !formData.signatory_layer || 
                        formData.employee_ids.length === 0
                    }
                >
                    {submitting ? (
                        <>
                            <Spinner animation="border" size="sm" className="me-1" />
                            Updating...
                        </>
                    ) : (
                        <>
                            <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                            Update Layer
                        </>
                    )}
                </AppButton>
            </Modal.Footer>
        </Modal>
    );
};

export default EditSignatoryModal;