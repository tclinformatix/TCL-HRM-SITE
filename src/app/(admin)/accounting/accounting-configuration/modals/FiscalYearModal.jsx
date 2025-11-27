import { useState, useEffect } from 'react';
import { Modal, Button, Form, Row, Col, Spinner, Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const FiscalYearModal = ({ show, mode, fiscalYear, utilityData, onHide, onSave, submitting }) => {
    // Form State
    const [formData, setFormData] = useState({
        company: '',
        start_date: '',
        end_date: '',
        is_active: false,
        is_closed: false,
    });

    const [validationErrors, setValidationErrors] = useState({});
    const [modalError, setModalError] = useState('');

    // Reset form when modal opens/closes
    useEffect(() => {
        if (show) {
            if (mode === 'create') {
                setFormData({
                    company: '',
                    start_date: '',
                    end_date: '',
                    is_active: false,
                    is_closed: false,
                });
            } else if (fiscalYear) {
                setFormData({
                    company: fiscalYear.company || '',
                    start_date: fiscalYear.start_date || '',
                    end_date: fiscalYear.end_date || '',
                    is_active: fiscalYear.is_active || false,
                    is_closed: fiscalYear.is_closed || false,
                });
            }
            setValidationErrors({});
            setModalError('');
        }
    }, [show, mode, fiscalYear]);

    // Validation
    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }

        if (!formData.start_date) {
            errors.start_date = 'Start date is required';
        }

        if (!formData.end_date) {
            errors.end_date = 'End date is required';
        }

        // Validate date range
        if (formData.start_date && formData.end_date) {
            const start = new Date(formData.start_date);
            const end = new Date(formData.end_date);

            if (start >= end) {
                errors.end_date = 'End date must be after start date';
            }

            // Check if duration is reasonable (typically a fiscal year should be 365 days)
            const durationDays = (end - start) / (1000 * 60 * 60 * 24);
            if (durationDays < 28) {
                errors.end_date = 'Fiscal year must be at least 28 days';
            }
            if (durationDays > 400) {
                errors.end_date = 'Fiscal year cannot exceed 400 days';
            }
        }

        // Validate status consistency
        if (formData.is_closed && formData.is_active) {
            errors.is_active = 'A closed fiscal year cannot be active';
        }

        setValidationErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        // Clear error for this field
        if (validationErrors[field]) {
            setValidationErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[field];
                return newErrors;
            });
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setModalError('');

        if (!validateForm()) {
            return;
        }

        onSave(formData);
    };

    const isReadOnly = mode === 'view';
    const modalTitle = mode === 'create' ? 'Add Fiscal Year' : mode === 'edit' ? 'Edit Fiscal Year' : 'Fiscal Year Details';

    // Calculate fiscal year duration
    const getFiscalYearDuration = () => {
        if (formData.start_date && formData.end_date) {
            const start = new Date(formData.start_date);
            const end = new Date(formData.end_date);
            const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
            return days > 0 ? `${days} days` : '';
        }
        return '';
    };

    return (
        <Modal show={show} onHide={onHide} size="lg" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon 
                        icon={mode === 'create' ? 'solar:add-circle-broken' : mode === 'edit' ? 'solar:pen-2-broken' : 'solar:eye-broken'} 
                        className="me-2" 
                    />
                    {modalTitle}
                </Modal.Title>
            </Modal.Header>

            <Form onSubmit={handleSubmit}>
                <Modal.Body>
                    {modalError && (
                        <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                            {modalError}
                        </Alert>
                    )}

                    <Row>
                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Company <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    value={formData.company}
                                    onChange={(e) => handleChange('company', e.target.value)}
                                    isInvalid={!!validationErrors.company}
                                    disabled={isReadOnly || mode === 'edit'}
                                    required
                                >
                                    <option value="">Select Company</option>
                                    {utilityData?.companies?.map(company => (
                                        <option key={company.id} value={company.id}>
                                            {company.company_name}
                                        </option>
                                    ))}
                                </Form.Select>
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.company}
                                </Form.Control.Feedback>
                                {mode === 'edit' && (
                                    <Form.Text className="text-muted">
                                        Company cannot be changed after creation
                                    </Form.Text>
                                )}
                            </Form.Group>
                        </Col>
                    </Row>

                    <Row>
                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Start Date <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="date"
                                    value={formData.start_date}
                                    onChange={(e) => handleChange('start_date', e.target.value)}
                                    isInvalid={!!validationErrors.start_date}
                                    disabled={isReadOnly || formData.is_closed}
                                    required
                                />
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.start_date}
                                </Form.Control.Feedback>
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    End Date <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="date"
                                    value={formData.end_date}
                                    onChange={(e) => handleChange('end_date', e.target.value)}
                                    isInvalid={!!validationErrors.end_date}
                                    disabled={isReadOnly || formData.is_closed}
                                    min={formData.start_date}
                                    required
                                />
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.end_date}
                                </Form.Control.Feedback>
                            </Form.Group>
                        </Col>
                    </Row>

                    {/* Duration Display */}
                    {getFiscalYearDuration() && (
                        <Alert variant="info" className="mb-3">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            <strong>Duration:</strong> {getFiscalYearDuration()}
                        </Alert>
                    )}

                    <Row>
                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Check
                                    type="checkbox"
                                    label="Active Fiscal Year"
                                    checked={formData.is_active}
                                    onChange={(e) => handleChange('is_active', e.target.checked)}
                                    disabled={isReadOnly || formData.is_closed}
                                    isInvalid={!!validationErrors.is_active}
                                />
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.is_active}
                                </Form.Control.Feedback>
                                <Form.Text className="text-muted">
                                    Only one fiscal year can be active per company
                                </Form.Text>
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Check
                                    type="checkbox"
                                    label="Closed Fiscal Year"
                                    checked={formData.is_closed}
                                    onChange={(e) => handleChange('is_closed', e.target.checked)}
                                    disabled={isReadOnly}
                                />
                                <Form.Text className="text-muted">
                                    Closed fiscal years cannot be modified
                                </Form.Text>
                            </Form.Group>
                        </Col>
                    </Row>

                    {/* Warning for closed fiscal year */}
                    {formData.is_closed && mode === 'edit' && (
                        <Alert variant="warning">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            <strong>Warning:</strong> This fiscal year is closed. Dates cannot be modified.
                        </Alert>
                    )}

                    {/* Info Box */}
                    <Alert variant="info" className="mb-0">
                        <div className="d-flex align-items-start">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1" />
                            <div>
                                <strong>Guidelines:</strong>
                                <ul className="mb-0 mt-1">
                                    <li>Fiscal years should not overlap within the same company</li>
                                    <li>Only one fiscal year can be active at a time per company</li>
                                    <li>A typical fiscal year is 365 days (12 months)</li>
                                    <li>Closed fiscal years cannot be edited or deleted</li>
                                    <li>Active fiscal years cannot be deleted</li>
                                </ul>
                            </div>
                        </div>
                    </Alert>
                </Modal.Body>

                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide} disabled={submitting}>
                        {isReadOnly ? 'Close' : 'Cancel'}
                    </Button>
                    {!isReadOnly && (
                        <Button
                            variant="primary"
                            type="submit"
                            disabled={submitting || Object.keys(validationErrors).length > 0}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    {mode === 'create' ? 'Creating...' : 'Updating...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    {mode === 'create' ? 'Create Fiscal Year' : 'Update Fiscal Year'}
                                </>
                            )}
                        </Button>
                    )}
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default FiscalYearModal;