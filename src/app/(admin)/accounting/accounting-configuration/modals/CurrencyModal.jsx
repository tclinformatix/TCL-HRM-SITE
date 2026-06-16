import { useState, useEffect } from 'react';
import { Modal, Form, Row, Col, Spinner, Alert } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const CurrencyModal = ({ show, mode, currency, onHide, onSave, submitting, error = "" }) => {
    // Form State
    const [formData, setFormData] = useState({
        code: '',
        name: '',
        symbol: '',
        precision: 2,
    });

    const [validationErrors, setValidationErrors] = useState({});
    const [modalError, setModalError] = useState('');

    // Reset form when modal opens/closes
    useEffect(() => {
        if (show) {
            if (mode === 'create') {
                setFormData({
                    code: '',
                    name: '',
                    symbol: '',
                    precision: 2,
                });
            } else if (currency) {
                setFormData({
                    code: currency.code || '',
                    name: currency.name || '',
                    symbol: currency.symbol || '',
                    precision: currency.precision || 2,
                });
            }
            setValidationErrors({});
            setModalError('');
        }
    }, [show, mode, currency]);

    // Validation
    const validateForm = () => {
        const errors = {};

        if (!formData.code.trim()) {
            errors.code = 'Currency code is required';
        } else if (formData.code.length > 10) {
            errors.code = 'Code must be 10 characters or less';
        } else if (!/^[A-Z]+$/.test(formData.code)) {
            errors.code = 'Code must be uppercase letters only (e.g., USD, BDT)';
        }

        if (!formData.name.trim()) {
            errors.name = 'Currency name is required';
        } else if (formData.name.length > 50) {
            errors.name = 'Name must be 50 characters or less';
        }

        if (!formData.symbol.trim()) {
            errors.symbol = 'Currency symbol is required';
        } else if (formData.symbol.length > 10) {
            errors.symbol = 'Symbol must be 10 characters or less';
        }

        if (formData.precision < 0 || formData.precision > 10) {
            errors.precision = 'Precision must be between 0 and 10';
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
    const modalTitle = mode === 'create' ? 'Add Currency' : mode === 'edit' ? 'Edit Currency' : 'Currency Details';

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
                    {/* Add error alert */}
                    {error && (
                        <Alert variant="danger" dismissible onClose={() => { }} className="mb-3">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            {error}
                        </Alert>
                    )}

                    <Row>
                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Currency Code <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="e.g., USD, BDT, EUR"
                                    value={formData.code}
                                    onChange={(e) => handleChange('code', e.target.value.toUpperCase())}
                                    isInvalid={!!validationErrors.code}
                                    disabled={isReadOnly || mode === 'edit'}
                                    maxLength={10}
                                    required
                                />
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.code}
                                </Form.Control.Feedback>
                                {mode === 'edit' && (
                                    <Form.Text className="text-muted">
                                        Currency code cannot be changed after creation
                                    </Form.Text>
                                )}
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Currency Symbol <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="e.g., $, ৳, €"
                                    value={formData.symbol}
                                    onChange={(e) => handleChange('symbol', e.target.value)}
                                    isInvalid={!!validationErrors.symbol}
                                    disabled={isReadOnly}
                                    maxLength={10}
                                    required
                                />
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.symbol}
                                </Form.Control.Feedback>
                            </Form.Group>
                        </Col>
                    </Row>

                    <Row>
                        <Col md={8}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Currency Name <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="e.g., US Dollar, Bangladeshi Taka"
                                    value={formData.name}
                                    onChange={(e) => handleChange('name', e.target.value)}
                                    isInvalid={!!validationErrors.name}
                                    disabled={isReadOnly}
                                    maxLength={50}
                                    required
                                />
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.name}
                                </Form.Control.Feedback>
                            </Form.Group>
                        </Col>

                        <Col md={4}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Precision <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="number"
                                    min="0"
                                    max="10"
                                    value={formData.precision}
                                    onChange={(e) => handleChange('precision', parseInt(e.target.value) || 0)}
                                    isInvalid={!!validationErrors.precision}
                                    disabled={isReadOnly}
                                    required
                                />
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.precision}
                                </Form.Control.Feedback>
                                <Form.Text className="text-muted">
                                    Number of decimal places
                                </Form.Text>
                            </Form.Group>
                        </Col>
                    </Row>

                    {/* Info Box */}
                    <Alert variant="info" className="mb-0">
                        <div className="d-flex align-items-start">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1" />
                            <div>
                                <strong>Guidelines:</strong>
                                <ul className="mb-0 mt-1">
                                    <li>Currency code should follow ISO 4217 standard (e.g., USD, EUR, BDT)</li>
                                    <li>Code must be unique within the company</li>
                                    <li>Precision determines decimal places for amounts (typically 2)</li>
                                    <li>Once created, the currency code cannot be modified</li>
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
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    {mode === 'create' ? 'Creating...' : 'Updating...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    {mode === 'create' ? 'Create Currency' : 'Update Currency'}
                                </>
                            )}
                        </AppButton>
                    )}
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default CurrencyModal;