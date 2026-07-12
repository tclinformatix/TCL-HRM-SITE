import { useState, useEffect } from 'react';
import { Modal, Form, Row, Col, Spinner, Alert } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const empty = {
 entity_type: '',
code: '',
display_name: '',
is_active: true 
};

const SubsidiaryEntityModal = ({ show, mode, entity, entityTypes = [], onHide, onSave, submitting, error = '' }) => {
    const [formData, setFormData] = useState(empty);
    const [errors, setErrors] = useState({});

    useEffect(() => {
        if (!show) return;
        if (mode === 'edit' && entity) {
            setFormData({
                entity_type: entity.entity_type || '',
                code: entity.code || '',
                display_name: entity.display_name || '',
                is_active: entity.is_active ?? true,
            });
        } else {
            setFormData({
 ...empty,
entity_type: entityTypes[0]?.value || '' 
});
        }
        setErrors({});
    }, [show, mode, entity, entityTypes]);

    const change = (field, value) => {
        setFormData((p) => ({
 ...p,
[field]: value 
}));
        if (errors[field]) setErrors((p) => { const n = { ...p }; delete n[field]; return n; });
    };

    const validate = () => {
        const e = {};
        if (!formData.entity_type) e.entity_type = 'Entity type is required';
        if (!formData.code.trim()) e.code = 'Code is required';
        if (!formData.display_name.trim()) e.display_name = 'Name is required';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const submit = (e) => {
        e.preventDefault();
        if (!validate()) return;
        onSave(formData);
    };

    const title = mode === 'create' ? 'Add Subsidiary Entity' : 'Edit Subsidiary Entity';

    return (
        <Modal show={show} onHide={onHide} size="lg" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:users-group-rounded-broken" className="me-2" />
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
                    <Alert variant="info" className="d-flex align-items-start gap-2">
                        <IconifyIcon icon="solar:info-circle-broken" className="mt-1" />
                        <div>Suppliers and customers are usually registered automatically. Create entries here only for manual sub-ledger targets.</div>
                    </Alert>
                    <Row>
                        <Col md={5}>
                            <Form.Group className="mb-3">
                                <Form.Label>Entity Type <span className="text-danger">*</span></Form.Label>
                                <Form.Select
                                    value={formData.entity_type}
                                    onChange={(e) => change('entity_type', e.target.value)}
                                    isInvalid={!!errors.entity_type}
                                    disabled={mode === 'edit'}
                                >
                                    <option value="">-- Select type --</option>
                                    {entityTypes.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                                </Form.Select>
                                <Form.Control.Feedback type="invalid">{errors.entity_type}</Form.Control.Feedback>
                            </Form.Group>
                        </Col>
                        <Col md={7}>
                            <Form.Group className="mb-3">
                                <Form.Label>Code <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="e.g., SUP-001"
                                    value={formData.code}
                                    onChange={(e) => change('code', e.target.value)}
                                    isInvalid={!!errors.code}
                                />
                                <Form.Control.Feedback type="invalid">{errors.code}</Form.Control.Feedback>
                            </Form.Group>
                        </Col>
                    </Row>
                    <Form.Group className="mb-3">
                        <Form.Label>Display Name <span className="text-danger">*</span></Form.Label>
                        <Form.Control
                            type="text"
                            placeholder="e.g., ACME Supplies Ltd."
                            value={formData.display_name}
                            onChange={(e) => change('display_name', e.target.value)}
                            isInvalid={!!errors.display_name}
                        />
                        <Form.Control.Feedback type="invalid">{errors.display_name}</Form.Control.Feedback>
                    </Form.Group>
                    <Form.Check
                        type="switch"
                        id="entity-active-switch"
                        label={formData.is_active ? 'Active' : 'Inactive'}
                        checked={formData.is_active}
                        onChange={(e) => change('is_active', e.target.checked)}
                    />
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

export default SubsidiaryEntityModal;