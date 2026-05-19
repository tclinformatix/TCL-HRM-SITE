'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Modal, Button, Form, Row, Col, Alert, Spinner, Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

// Searchable Employee Dropdown Component
const SearchableEmployeeDropdown = ({
    employees,
    value,
    onChange,
    placeholder = "Select Employee",
    isInvalid = false,
    name = "employee",
    disabled = false
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedEmployee, setSelectedEmployee] = useState(null);

    useEffect(() => {
        if (value) {
            const employee = employees.find(emp => emp.employee_id.toString() === value.toString());
            setSelectedEmployee(employee);
        } else {
            setSelectedEmployee(null);
        }
    }, [value, employees]);

    const filteredEmployees = useMemo(() => {
        if (!searchTerm) return employees;
        return employees.filter(employee =>
            `${employee.employee_full_name}`
                .toLowerCase().includes(searchTerm.toLowerCase()) ||
            employee.employee_id?.toString().includes(searchTerm)
        );
    }, [employees, searchTerm]);

    const handleSelect = (employee) => {
        setSelectedEmployee(employee);
        onChange({
            target: {
                name: name,
                value: employee.employee_id
            }
        });
        setIsOpen(false);
        setSearchTerm('');
    };

    return (
        <div className="position-relative">
            <div
                className={`form-control d-flex align-items-center justify-content-between ${isInvalid ? 'is-invalid' : ''} ${disabled ? 'bg-light' : ''}`}
                style={{ cursor: disabled ? 'not-allowed' : 'pointer' }}
                onClick={() => !disabled && setIsOpen(!isOpen)}
            >
                <span className={selectedEmployee ? 'text-dark' : 'text-muted'}>
                    {selectedEmployee ?
                        `${selectedEmployee.employee_full_name} (ID: ${selectedEmployee.employee_id})` :
                        placeholder
                    }
                </span>
                <IconifyIcon icon={isOpen ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"} />
            </div>

            {isOpen && !disabled && (
                <div
                    className="dropdown-menu show w-100 shadow-lg"
                    style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        zIndex: 1050,
                        maxHeight: '350px',
                        overflow: 'auto'
                    }}
                >
                    <div className="p-2">
                        <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Search employees by name or ID..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            autoFocus
                        />
                    </div>

                    {filteredEmployees.length === 0 ? (
                        <div className="dropdown-item-text text-muted text-center py-3">
                            No employees found for this company
                        </div>
                    ) : (
                        filteredEmployees.map(employee => (
                            <button
                                key={employee.employee_id}
                                type="button"
                                className="dropdown-item d-flex align-items-center"
                                onClick={() => handleSelect(employee)}
                            >
                                <div className="me-2">
                                    <div className="avatar-xs bg-light rounded-circle d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:user-broken" className="text-muted fs-12" />
                                    </div>
                                </div>
                                <div className="flex-grow-1">
                                    <div className="fw-medium">
                                        {employee.employee_full_name}
                                    </div>
                                    <small className="text-muted">ID: {employee.employee_id}</small>
                                </div>
                            </button>
                        ))
                    )}
                </div>
            )}
        </div>
    );
};

export const HrLeaveRequestFormModal = ({
    show,
    onHide,
    modalMode,
    formData,
    setFormData,
    submitting,
    modalDataLoading,
    modalError,
    setModalError,
    companies,
    filteredEmployees,
    filteredLeavePolicies,
    isEarnedLeaveEligible,
    validationErrors,
    setValidationErrors,
    handleLeavePolicyChange,
    calculateLeaveDays,
    existingDocuments,
    documents,
    setDocuments,
    handleRemoveExistingDocument,
    handleRemoveNewDocument,
    handleSubmit
}) => {
    return (
        <Modal show={show} onHide={onHide} size="lg" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:calendar-add-broken" className="me-2" />
                    {modalMode === 'create' ? 'Create Leave Request' : 'Edit Leave Request'}
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {modalError.show && (
                    <Alert
                        variant="danger"
                        dismissible
                        onClose={() => setModalError({ show: false, message: '' })}
                        className="mb-3"
                    >
                        {modalError.message}
                    </Alert>
                )}
                {modalDataLoading ? (
                    <div className="text-center py-5">
                        <Spinner animation="border" variant="primary" />
                        <p className="mt-2">Loading request details...</p>
                    </div>
                ) : (
                    <Form>
                        <Form.Group className="mb-3">
                            <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                            <Form.Select
                                value={formData.company}
                                onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                                disabled={modalMode === 'edit' || submitting}
                                required
                            >
                                <option value="">Select Company</option>
                                {companies.map(company => (
                                    <option key={company.id} value={company.id}>
                                        {company.name}
                                    </option>
                                ))}
                            </Form.Select>
                            {modalMode === 'edit' && (
                                <Form.Text className="text-muted">
                                    Company cannot be changed in edit mode
                                </Form.Text>
                            )}
                        </Form.Group>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                    <SearchableEmployeeDropdown
                                        employees={filteredEmployees}
                                        value={formData.employee}
                                        onChange={(e) => setFormData({ ...formData, employee: e.target.value })}
                                        placeholder={formData.company ? "Select Employee" : "Select Company First"}
                                        isInvalid={false}
                                        disabled={modalMode === 'edit' || !formData.company || submitting}
                                    />
                                    {modalMode === 'edit' && (
                                        <Form.Text className="text-muted">
                                            Employee cannot be changed in edit mode
                                        </Form.Text>
                                    )}
                                    {!formData.company && (
                                        <Form.Text className="text-muted">
                                            Please select a company first to see employees
                                        </Form.Text>
                                    )}
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Leave Policy <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="leave_policy"
                                        value={formData.leave_policy}
                                        onChange={(e) => handleLeavePolicyChange(e.target.value)}
                                        isInvalid={!!validationErrors.leave_policy}
                                        disabled={modalMode === 'edit' || !formData.employee}
                                    >
                                        <option value="">Select Leave Type</option>
                                        {filteredLeavePolicies
                                            .filter(policy => isEarnedLeaveEligible ? true : !policy.include_earned_leave)
                                            .map(policy => (
                                                <option key={policy.id} value={policy.id}>
                                                    {policy.leave_type}
                                                </option>
                                            ))}
                                    </Form.Select>
                                    {validationErrors.leave_policy && (
                                        <Form.Control.Feedback type="invalid">
                                            {validationErrors.leave_policy}
                                        </Form.Control.Feedback>
                                    )}
                                    {modalMode === 'edit' && (
                                        <Form.Text className="text-muted">
                                            Leave policy cannot be changed in edit mode
                                        </Form.Text>
                                    )}
                                    {!formData.company && (
                                        <Form.Text className="text-muted">
                                            Please select a company first to see leave policies
                                        </Form.Text>
                                    )}
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Start Date <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="date"
                                        value={formData.leave_start_date}
                                        onChange={(e) => {
                                            setFormData({ ...formData, leave_start_date: e.target.value });
                                            if (validationErrors.leave_start_date) {
                                                setValidationErrors({ ...validationErrors, leave_start_date: null });
                                            }
                                        }}
                                        isInvalid={!!validationErrors.leave_start_date}
                                        disabled={submitting}
                                        required
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {validationErrors.leave_start_date}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>End Date <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="date"
                                        value={formData.leave_end_date}
                                        onChange={(e) => {
                                            setFormData({ ...formData, leave_end_date: e.target.value });
                                            if (validationErrors.leave_end_date) {
                                                setValidationErrors({ ...validationErrors, leave_end_date: null });
                                            }
                                        }}
                                        min={formData.leave_start_date}
                                        isInvalid={!!validationErrors.leave_end_date}
                                        disabled={submitting}
                                        required
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {validationErrors.leave_end_date}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        {formData.leave_policy && formData.employee && (
                            <div className="bg-light p-3 rounded mb-2">
                                <h6>Leave Policy Information</h6>
                                {(() => {
                                    const policy = filteredLeavePolicies.find(p => p.id.toString() === formData.leave_policy.toString());

                                    if (policy) {
                                        const isEarnedLeave = policy.include_earned_leave || false;
                                        const requestedDays = calculateLeaveDays();

                                        return (
                                            <div className="small">
                                                <div>
                                                    <strong>Leave Type: </strong>
                                                    {policy.leave_type}
                                                    {isEarnedLeave && <Badge bg="info" className="ms-2">Earned Leave</Badge>}
                                                    {policy.is_special_leave && <Badge bg="warning" className="ms-2">Special Leave</Badge>}
                                                </div>
                                                {!isEarnedLeave && !policy.is_special_leave && (
                                                    <div>
                                                        <strong>Annual Allocation: </strong>
                                                        {policy.leave_days_per_year} days
                                                    </div>
                                                )}
                                                {isEarnedLeave && (
                                                    <div className="text-info mt-2">
                                                        <IconifyIcon icon="solar:star-bold" className="me-1" />
                                                        This is an earned leave policy. Leave balance is calculated based on work days.
                                                    </div>
                                                )}
                                                <div><strong>Requesting:</strong> {requestedDays} days</div>
                                                <div className="text-muted mt-2">
                                                    {policy.is_paid ? 'Paid leave' : 'Unpaid leave'} •
                                                    {policy.include_holidays ? ' Includes holidays' : ' Excludes holidays'}
                                                </div>
                                            </div>
                                        );
                                    }
                                    return null;
                                })()}
                            </div>
                        )}

                        <Form.Group className="mb-3">
                            <Form.Label>Reason</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                value={formData.leave_reason}
                                onChange={(e) => setFormData({ ...formData, leave_reason: e.target.value })}
                                disabled={submitting}
                                placeholder="Enter reason for leave..."
                            />
                        </Form.Group>

                        {/* Existing Documents Section */}
                        {modalMode === 'edit' && existingDocuments && existingDocuments.length > 0 && (
                            <div className="mb-3">
                                <Form.Label>Existing Documents</Form.Label>
                                <div className="border rounded p-3">
                                    {existingDocuments.map((doc, index) => (
                                        <div key={doc.id} className="d-flex align-items-center justify-content-between mb-2 p-2 bg-light rounded">
                                            <div className="d-flex align-items-center">
                                                <IconifyIcon icon="solar:document-text-bold" className="text-primary fs-20 me-2" />
                                                <div>
                                                    <a
                                                        href={doc.document}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-primary text-decoration-none"
                                                    >
                                                        Document {index + 1}
                                                    </a>
                                                    <div className="small text-muted">
                                                        {new Date(doc.uploaded_at).toLocaleDateString()}
                                                    </div>
                                                </div>
                                            </div>
                                            <Button
                                                variant="soft-danger"
                                                size="sm"
                                                onClick={() => handleRemoveExistingDocument(doc.id)}
                                                disabled={submitting}
                                                title="Remove document"
                                            >
                                                <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* New Documents to Upload */}
                        {filteredLeavePolicies.find(p => p.id.toString() === formData.leave_policy?.toString())?.allow_document_upload && (
                            <div className="mb-4">
                                <div className="d-flex align-items-center justify-content-between mb-2">
                                    <div className="d-flex align-items-center">
                                        <IconifyIcon icon="solar:document-add-bold-duotone" className="text-primary fs-24 me-2" />
                                        <h6 className="mb-0">
                                            {modalMode === 'edit' ? 'Add New Documents' : 'Supporting Documents'}
                                        </h6>
                                        <Badge bg="info" className="ms-2">Optional</Badge>
                                    </div>
                                    <Badge bg="secondary">
                                        {documents.length + existingDocuments.length} / 5
                                    </Badge>
                                </div>

                                {/* Show selected new files */}
                                {documents.length > 0 && (
                                    <div className="border rounded p-3 mb-2">
                                        <small className="text-muted d-block mb-2">New files to upload:</small>
                                        {documents.map((file, index) => (
                                            <div key={index} className="d-flex align-items-center justify-content-between mb-2 p-2 bg-light rounded">
                                                <div className="d-flex align-items-center">
                                                    <IconifyIcon icon="solar:file-broken" className="text-success fs-20 me-2" />
                                                    <div>
                                                        <div className="small">{file.name}</div>
                                                        <div className="small text-muted">
                                                            {(file.size / 1024).toFixed(2)} KB
                                                        </div>
                                                    </div>
                                                </div>
                                                <Button
                                                    variant="soft-danger"
                                                    size="sm"
                                                    onClick={() => handleRemoveNewDocument(index)}
                                                    disabled={submitting}
                                                    title="Remove file"
                                                >
                                                    <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* File upload input - only show if not at limit */}
                                {(documents.length + existingDocuments.length) < 5 && (
                                    <div>
                                        <Form.Control
                                            type="file"
                                            multiple
                                            onChange={(e) => {
                                                const files = Array.from(e.target.files);
                                                const remainingSlots = 5 - (documents.length + existingDocuments.length);
                                                const filesToAdd = files.slice(0, remainingSlots);
                                                setDocuments([...documents, ...filesToAdd]);
                                                e.target.value = ''; // Reset input
                                            }}
                                            disabled={submitting}
                                            accept="image/*,application/pdf,.doc,.docx"
                                        />
                                        <Form.Text className="text-muted">
                                            Upload supporting documents (Medical certificates, travel documents, etc.)
                                            Maximum {5 - (documents.length + existingDocuments.length)} more file(s) allowed.
                                        </Form.Text>
                                    </div>
                                )}

                                {(documents.length + existingDocuments.length) >= 5 && (
                                    <Alert variant="warning" className="mb-0 mt-2">
                                        <small>
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                            Maximum 5 documents allowed. Remove existing documents to add new ones.
                                        </small>
                                    </Alert>
                                )}
                            </div>
                        )}
                    </Form>
                )}
            </Modal.Body>
            <Modal.Footer>
                <Button variant="secondary" onClick={onHide} disabled={submitting || modalDataLoading}>
                    Cancel
                </Button>
                <Button
                    variant="primary"
                    onClick={handleSubmit}
                    disabled={submitting || modalDataLoading || !formData.company || !formData.employee || !formData.leave_policy || !formData.leave_start_date || !formData.leave_end_date}
                >
                    {submitting ? (
                        <>
                            <Spinner animation="border" size="sm" className="me-1" />
                            Submitting...
                        </>
                    ) : (
                        modalMode === 'create' ? 'Create' : 'Save Changes'
                    )}
                </Button>
            </Modal.Footer>
        </Modal>
    );
};
