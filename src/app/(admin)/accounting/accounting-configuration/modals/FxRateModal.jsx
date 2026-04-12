import { useState, useEffect } from 'react';
import { Modal, Button, Form, Row, Col, Spinner, Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const FxRateModal = ({ show, mode, fxRate, currencies, onHide, onSave, submitting }) => {
    // Form State
    const [formData, setFormData] = useState({
        from_currency: '',
        to_currency: '',
        rate: '',
    });

    const [validationErrors, setValidationErrors] = useState({});
    const [modalError, setModalError] = useState('');

    // Reset form when modal opens/closes
    useEffect(() => {
        if (show) {
            if (mode === 'create') {
                setFormData({
                    from_currency: '',
                    to_currency: '',
                    rate: '',
                });
            } else if (fxRate) {
                setFormData({
                    from_currency: fxRate.from_currency || '',
                    to_currency: fxRate.to_currency || '',
                    rate: fxRate.rate || '',
                });
            }
            setValidationErrors({});
            setModalError('');
        }
    }, [show, mode, fxRate]);

    // Validation
    const validateForm = () => {
        const errors = {};

        if (!formData.from_currency) {
            errors.from_currency = 'From currency is required';
        }

        if (!formData.to_currency) {
            errors.to_currency = 'To currency is required';
        }

        if (formData.from_currency && formData.to_currency && formData.from_currency === formData.to_currency) {
            errors.to_currency = 'Cannot convert a currency to itself';
        }

        if (!formData.rate || parseFloat(formData.rate) <= 0) {
            errors.rate = 'Exchange rate must be a positive number';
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
    const modalTitle = mode === 'create' ? 'Add FX Rate' : mode === 'edit' ? 'Edit FX Rate' : 'FX Rate Details';

    // Calculate reverse rate
    const getReverseRate = () => {
        if (formData.rate && parseFloat(formData.rate) > 0) {
            return (1 / parseFloat(formData.rate)).toFixed(6);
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
                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    From Currency <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    value={formData.from_currency}
                                    onChange={(e) => handleChange('from_currency', e.target.value)}
                                    isInvalid={!!validationErrors.from_currency}
                                    disabled={isReadOnly || mode === 'edit'}
                                    required
                                >
                                    <option value="">Select currency</option>
                                    {currencies.map(currency => (
                                        <option key={currency.id} value={currency.id}>
                                            {currency.code} - {currency.name}
                                        </option>
                                    ))}
                                </Form.Select>
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.from_currency}
                                </Form.Control.Feedback>
                                {mode === 'edit' && (
                                    <Form.Text className="text-muted">
                                        Currencies cannot be changed after creation
                                    </Form.Text>
                                )}
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    To Currency <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    value={formData.to_currency}
                                    onChange={(e) => handleChange('to_currency', e.target.value)}
                                    isInvalid={!!validationErrors.to_currency}
                                    disabled={isReadOnly || mode === 'edit'}
                                    required
                                >
                                    <option value="">Select currency</option>
                                    {currencies.filter(c => c.id !== formData.from_currency).map(currency => (
                                        <option key={currency.id} value={currency.id}>
                                            {currency.code} - {currency.name}
                                        </option>
                                    ))}
                                </Form.Select>
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.to_currency}
                                </Form.Control.Feedback>
                                {mode === 'edit' && (
                                    <Form.Text className="text-muted">
                                        Currencies cannot be changed after creation
                                    </Form.Text>
                                )}
                            </Form.Group>
                        </Col>
                    </Row>

                    <Row>
                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Exchange Rate <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="number"
                                    step="0.000001"
                                    min="0"
                                    placeholder="e.g., 1.25"
                                    value={formData.rate}
                                    onChange={(e) => handleChange('rate', e.target.value)}
                                    isInvalid={!!validationErrors.rate}
                                    disabled={isReadOnly}
                                    required
                                />
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.rate}
                                </Form.Control.Feedback>
                                <Form.Text className="text-muted">
                                    How much 1 unit of &quot;From&quot; currency equals in &quot;To&quot; currency
                                </Form.Text>
                            </Form.Group>
                        </Col>
                    </Row>

                    {/* Exchange Rate Preview */}
                    {formData.from_currency && formData.to_currency && formData.rate && (
                        <Alert variant="info" className="mb-3">
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    <IconifyIcon icon="solar:transfer-horizontal-broken" className="me-2" />
                                    <strong>Forward Rate:</strong> 1 {currencies.find(c => c.id === formData.from_currency)?.code} = {parseFloat(formData.rate).toFixed(6)} {currencies.find(c => c.id === formData.to_currency)?.code}
                                </div>
                            </div>
                            <div className="mt-2">
                                <IconifyIcon icon="solar:transfer-horizontal-broken" className="me-2" />
                                <strong>Reverse Rate:</strong> 1 {currencies.find(c => c.id === formData.to_currency)?.code} = {getReverseRate()} {currencies.find(c => c.id === formData.from_currency)?.code}
                            </div>
                        </Alert>
                    )}

                    {/* Info Box */}
                    <Alert variant="info" className="mb-0">
                        <div className="d-flex align-items-start">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1" />
                            <div>
                                <strong>Guidelines:</strong>
                                <ul className="mb-0 mt-1">
                                    <li>Exchange rates are recorded with current date automatically</li>
                                    <li>Enter how much 1 unit of source currency equals in target currency</li>
                                    <li>Use at least 4 decimal places for accuracy</li>
                                    <li>Historical rates are preserved for reporting</li>
                                    <li>Once created, currencies cannot be changed (create new rate instead)</li>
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
                                    {mode === 'create' ? 'Create FX Rate' : 'Update FX Rate'}
                                </>
                            )}
                        </Button>
                    )}
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default FxRateModal;