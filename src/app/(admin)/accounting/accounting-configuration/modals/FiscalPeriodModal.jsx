
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { useState, useEffect } from 'react';
import { Modal, Form, Row, Col, Spinner, Alert } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDate from '@/utils/formatDate';

const FiscalPeriodModal = ({ show, mode, fiscalPeriod, fiscalYears, onHide, onSave, submitting, error }) => {
    const fyList = Array.isArray(fiscalYears) ? fiscalYears : (fiscalYears?.data ?? fiscalYears?.results ?? []);

    // Form State
    const [formData, setFormData] = useState({
        fiscal_year: '',
        name: '',
        start_date: '',
        end_date: '',
        status: 'OPEN',
    });

    const [validationErrors, setValidationErrors] = useState({});
    const [selectedFiscalYear, setSelectedFiscalYear] = useState(null);

    // Reset form when modal opens/closes
    useEffect(() => {
        if (show) {
            if (mode === 'create') {
                setFormData({
                    fiscal_year: '',
                    name: '',
                    start_date: '',
                    end_date: '',
                    status: 'OPEN',
                });
                setSelectedFiscalYear(null);
            } else if (fiscalPeriod) {
                setFormData({
                    fiscal_year: fiscalPeriod.fiscal_year || '',
                    name: fiscalPeriod.name || '',
                    start_date: fiscalPeriod.start_date || '',
                    end_date: fiscalPeriod.end_date || '',
                    status: fiscalPeriod.status || 'OPEN',
                });
                // Find fiscal year details
                const fy = fyList.find(y => y.id === fiscalPeriod.fiscal_year);
                setSelectedFiscalYear(fy);
            }
            setValidationErrors({});
        }
    }, [show, mode, fiscalPeriod, fyList]);

    // Update selected fiscal year when changed
    const handleFiscalYearChange = (fiscalYearId) => {
        const fy = fyList.find(y => y.id === fiscalYearId);
        setSelectedFiscalYear(fy);
        setFormData(prev => ({ ...prev, fiscal_year: fiscalYearId }));
    };

    // Validation
    const validateForm = () => {
        const errors = {};

        if (!formData.fiscal_year) {
            errors.fiscal_year = 'Fiscal year is required';
        }

        if (!formData.name || !formData.name.trim()) {
            errors.name = 'Period name is required';
        } else if (formData.name.length > 100) {
            errors.name = 'Name must be 100 characters or less';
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

            // Validate within fiscal year boundaries
            if (selectedFiscalYear) {
                const fyStart = new Date(selectedFiscalYear.start_date);
                const fyEnd = new Date(selectedFiscalYear.end_date);

                if (start < fyStart) {
                    errors.start_date = `Start date must be on or after ${formatDate(selectedFiscalYear.start_date)}`;
                }

                if (end > fyEnd) {
                    errors.end_date = `End date must be on or before ${formatDate(selectedFiscalYear.end_date)}`;
                }
            }
        }

        if (!formData.status) {
            errors.status = 'Status is required';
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

        if (!validateForm()) {
            return;
        }

        onSave(formData);
    };

    const isReadOnly = mode === 'view';
    const modalTitle = mode === 'create' ? 'Add Fiscal Period' : mode === 'edit' ? 'Edit Fiscal Period' : 'Fiscal Period Details';

    // Calculate period duration
    const getPeriodDuration = () => {
        if (formData.start_date && formData.end_date) {
            const start = new Date(formData.start_date);
            const end = new Date(formData.end_date);
            const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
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
                    {error && (
                        <Alert variant="danger" dismissible >
                            {error}
                        </Alert>
                    )}

                    <Row>
                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Fiscal Year <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    value={formData.fiscal_year}
                                    onChange={(e) => handleFiscalYearChange(e.target.value)}
                                    isInvalid={!!validationErrors.fiscal_year}
                                    disabled={isReadOnly || mode === 'edit'}
                                    required
                                >
                                    <option value="">Select Fiscal Year</option>
                                    {fyList.map(fy => (
                                        <option key={fy.id} value={fy.id}>
                                            {formatDate(fy.start_date)} to {formatDate(fy.end_date)}
                                            {fy.is_active && ' (Active)'}
                                        </option>
                                    ))}
                                </Form.Select>
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.fiscal_year}
                                </Form.Control.Feedback>
                                {mode === 'edit' && (
                                    <Form.Text className="text-muted">
                                        Fiscal year cannot be changed after creation
                                    </Form.Text>
                                )}
                            </Form.Group>
                        </Col>
                    </Row>

                    {/* Show fiscal year boundaries */}
                    {selectedFiscalYear && (
                        <Alert variant="info" className="mb-3">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            <strong>Fiscal Year Range:</strong> {formatDate(selectedFiscalYear.start_date)} to {formatDate(selectedFiscalYear.end_date)}
                        </Alert>
                    )}

                    <Row>
                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Period Name <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="e.g., January 2025, Q1 2025, Period 01"
                                    value={formData.name}
                                    onChange={(e) => handleChange('name', e.target.value)}
                                    isInvalid={!!validationErrors.name}
                                    disabled={isReadOnly}
                                    maxLength={100}
                                    required
                                />
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.name}
                                </Form.Control.Feedback>
                            </Form.Group>
                        </Col>
                    </Row>

                    <Row>
                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Start Date <span className="text-danger">*</span>
                                </Form.Label>
                                <UniversalDatePicker
                                    type="date"
                                    value={formData.start_date}
                                    onChange={(e) => handleChange('start_date', e.target.value)}
                                    isInvalid={!!validationErrors.start_date}
                                    disabled={isReadOnly || formData.status === 'LOCKED'}
                                    min={selectedFiscalYear?.start_date}
                                    max={selectedFiscalYear?.end_date}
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
                                <UniversalDatePicker
                                    type="date"
                                    value={formData.end_date}
                                    onChange={(e) => handleChange('end_date', e.target.value)}
                                    isInvalid={!!validationErrors.end_date}
                                    disabled={isReadOnly || formData.status === 'LOCKED'}
                                    min={formData.start_date || selectedFiscalYear?.start_date}
                                    max={selectedFiscalYear?.end_date}
                                    required
                                />
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.end_date}
                                </Form.Control.Feedback>
                            </Form.Group>
                        </Col>
                    </Row>

                    {/* Duration Display */}
                    {getPeriodDuration() && (
                        <Alert variant="info" className="mb-3">
                            <IconifyIcon icon="solar:clock-circle-broken" className="me-2" />
                            <strong>Duration:</strong> {getPeriodDuration()}
                        </Alert>
                    )}

                    <Row>
                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Status <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    value={formData.status}
                                    onChange={(e) => handleChange('status', e.target.value)}
                                    isInvalid={!!validationErrors.status}
                                    disabled={isReadOnly}
                                    required
                                >
                                    <option value="OPEN">Open</option>
                                    <option value="CLOSED">Closed</option>
                                    <option value="LOCKED">Locked</option>
                                </Form.Select>
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.status}
                                </Form.Control.Feedback>
                                <Form.Text className="text-muted">
                                    <strong>Open:</strong> Period is active for transactions.
                                    <strong> Closed:</strong> Period is closed but can be reopened.
                                    <strong> Locked:</strong> Period is permanently locked.
                                </Form.Text>
                            </Form.Group>
                        </Col>
                    </Row>

                    {/* Warning for locked period */}
                    {formData.status === 'LOCKED' && (
                        <Alert variant="warning">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            <strong>Warning:</strong> Locked periods cannot be edited or deleted. Use this status carefully.
                        </Alert>
                    )}

                    {/* Info Box */}
                    <Alert variant="info" className="mb-0">
                        <div className="d-flex align-items-start">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1" />
                            <div>
                                <strong>Guidelines:</strong>
                                <ul className="mb-0 mt-1">
                                    <li>Fiscal periods must be within the fiscal year boundaries</li>
                                    <li>Period name should be unique within the fiscal year</li>
                                    <li>Periods should not overlap within the same fiscal year</li>
                                    <li>Typical periods: months (January 2025) or quarters (Q1 2025)</li>
                                    <li>LOCKED periods cannot be modified or deleted</li>
                                </ul>
                            </div>
                        </div>
                    </Alert>
                </Modal.Body>

                <Modal.Footer>
                    <AppButton variant="secondary" onClick={onHide} disabled={submitting}>
                        {isReadOnly ? 'Close' : 'Cancel'}
                    </AppButton>
                    {!isReadOnly && (
                        <AppButton
                            variant="primary"
                            type="submit"
                            disabled={submitting || Object.keys(validationErrors).length > 0}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="" />
                                    {mode === 'create' ? 'Creating...' : 'Updating...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="" />
                                    {mode === 'create' ? 'Create Period' : 'Update Period'}
                                </>
                            )}
                        </AppButton>
                    )}
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default FiscalPeriodModal;