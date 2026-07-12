import { useState, useEffect } from 'react';
import { Modal, Form, Row, Col, Spinner, Alert } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { TAX_TYPES } from '../../utils/taxCodeApi';

const empty = {
 code: '',
name: '',
tax_type: 'VAT_INPUT',
rate: '',
gl_account: '',
is_active: true 
};

const TaxCodeModal = ({ show, mode, taxCode, accounts = [], onHide, onSave, submitting, error = '' }) => {
    const [formData, setFormData] = useState(empty);
    const [errors, setErrors] = useState({});

    useEffect(() => {
        if (!show) return;
        if (mode === 'edit' && taxCode) {
            setFormData({
                code: taxCode.code || '',
                name: taxCode.name || '',
                tax_type: taxCode.tax_type || 'VAT_INPUT',
                rate: taxCode.rate ?? '',
                gl_account: taxCode.gl_account ?? '',
                is_active: taxCode.is_active ?? true,
            });
        } else {
            setFormData(empty);
        }
        setErrors({});
    }, [show, mode, taxCode]);

    const change = (field, value) => {
        setFormData((p) => ({
 ...p,
[field]: value 
}));
        if (errors[field]) setErrors((p) => { const n = { ...p }; delete n[field]; return n; });
    };

    const validate = () => {
        const e = {};
        if (!formData.code.trim()) e.code = 'Code is required';
        if (!formData.name.trim()) e.name = 'Name is required';
        if (!formData.tax_type) e.tax_type = 'Tax type is required';
        if (formData.rate === '' || formData.rate === null) e.rate = 'Rate is required';
        else if (Number(formData.rate) < 0 || Number(formData.rate) > 100) e.rate = 'Rate must be between 0 and 100';
        if (!formData.gl_account) e.gl_account = 'GL account is required';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const submit = (e) => {
        e.preventDefault();
        if (!validate()) return;
        onSave({
 ...formData,
rate: Number(formData.rate),
gl_account: Number(formData.gl_account) 
});
    };

    const title = mode === 'create' ? 'Add Tax Code' : 'Edit Tax Code';

    return (
        <Modal show={show} onHide={onHide} size="lg" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:tag-price-broken" className="me-2" />
                    {title}
                </Modal.Title>
            </Modal.Header>
            <Form onSubmit={submit}>
                <Modal.Body>
                    {error && (
                        <Alert variant="danger" className="mb-3">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            {error}
                        </Alert>
                    )}
                    <Row>
                        <Col md={4}>
                            <Form.Group className="mb-3">
                                <Form.Label>Code <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="e.g., VAT15"
                                    value={formData.code}
                                    onChange={(e) => change('code', e.target.value.toUpperCase())}
                                    isInvalid={!!errors.code}
                                    disabled={mode === 'edit'}
                                    maxLength={20}
                                />
                                <Form.Control.Feedback type="invalid">{errors.code}</Form.Control.Feedback>
                            </Form.Group>
                        </Col>
                        <Col md={8}>
                            <Form.Group className="mb-3">
                                <Form.Label>Name <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="e.g., Input VAT 15%"
                                    value={formData.name}
                                    onChange={(e) => change('name', e.target.value)}
                                    isInvalid={!!errors.name}
                                />
                                <Form.Control.Feedback type="invalid">{errors.name}</Form.Control.Feedback>
                            </Form.Group>
                        </Col>
                    </Row>
                    <Row>
                        <Col md={5}>
                            <Form.Group className="mb-3">
                                <Form.Label>Tax Type <span className="text-danger">*</span></Form.Label>
                                <Form.Select
                                    value={formData.tax_type}
                                    onChange={(e) => change('tax_type', e.target.value)}
                                    isInvalid={!!errors.tax_type}
                                >
                                    {TAX_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                                </Form.Select>
                                <Form.Control.Feedback type="invalid">{errors.tax_type}</Form.Control.Feedback>
                            </Form.Group>
                        </Col>
                        <Col md={3}>
                            <Form.Group className="mb-3">
                                <Form.Label>Rate (%) <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="number"
                                    step="0.001"
                                    min="0"
                                    max="100"
                                    placeholder="15"
                                    value={formData.rate}
                                    onChange={(e) => change('rate', e.target.value)}
                                    isInvalid={!!errors.rate}
                                />
                                <Form.Control.Feedback type="invalid">{errors.rate}</Form.Control.Feedback>
                            </Form.Group>
                        </Col>
                        <Col md={4}>
                            <Form.Group className="mb-3">
                                <Form.Label>Status</Form.Label>
                                <Form.Check
                                    type="switch"
                                    id="tax-active-switch"
                                    label={formData.is_active ? 'Active' : 'Inactive'}
                                    checked={formData.is_active}
                                    onChange={(e) => change('is_active', e.target.checked)}
                                    className="mt-2"
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                    <Form.Group className="mb-3">
                        <Form.Label>GL Account <span className="text-danger">*</span></Form.Label>
                        <Form.Select
                            value={formData.gl_account}
                            onChange={(e) => change('gl_account', e.target.value)}
                            isInvalid={!!errors.gl_account}
                        >
                            <option value="">-- Select GL account --</option>
                            {accounts.map((a) => (
                                <option key={a.id} value={a.id}>
                                    {a.code ? `${a.code} — ` : ''}{a.name}
                                </option>
                            ))}
                        </Form.Select>
                        <Form.Control.Feedback type="invalid">{errors.gl_account}</Form.Control.Feedback>
                        <Form.Text className="text-muted">
                            Input VAT routes to a recoverable asset; withholding AIT routes to a liability.
                        </Form.Text>
                    </Form.Group>
                </Modal.Body>
                <Modal.Footer>
                    <AppButton variant="secondary" onClick={onHide} disabled={submitting}>Cancel</AppButton>
                    <AppButton variant="primary" type="submit" disabled={submitting}>
                        {submitting ? (
                            <><Spinner animation="border" size="sm" className="" />Saving…</>
                        ) : (
                            <><IconifyIcon icon="solar:check-circle-broken" className="" />{mode === 'create' ? 'Create' : 'Update'}</>
                        )}
                    </AppButton>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default TaxCodeModal;