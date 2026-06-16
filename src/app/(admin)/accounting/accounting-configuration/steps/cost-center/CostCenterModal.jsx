import { useState, useEffect } from 'react';
import { Modal, Form, Row, Col, Spinner, Alert } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const empty = { cost_center_name: '', short_name: '', cost_center_type: '', is_active: true };

const CostCenterModal = ({ show, mode, costCenter, types = [], onHide, onSave, submitting, error = '' }) => {
    const [formData, setFormData] = useState(empty);
    const [errors, setErrors] = useState({});

    useEffect(() => {
        if (!show) return;
        if (mode === 'edit' && costCenter) {
            setFormData({
                cost_center_name: costCenter.cost_center_name || '',
                short_name: costCenter.short_name || '',
                cost_center_type: costCenter.cost_center_type ?? '',
                is_active: costCenter.is_active ?? true,
            });
        } else {
            setFormData(empty);
        }
        setErrors({});
    }, [show, mode, costCenter]);

    const change = (field, value) => {
        setFormData((p) => ({ ...p, [field]: value }));
        if (errors[field]) setErrors((p) => { const n = { ...p }; delete n[field]; return n; });
    };

    const validate = () => {
        const e = {};
        if (!formData.cost_center_name.trim()) e.cost_center_name = 'Name is required';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const submit = (e) => {
        e.preventDefault();
        if (!validate()) return;
        onSave({
            ...formData,
            cost_center_type: formData.cost_center_type || null,
        });
    };

    const title = mode === 'create' ? 'Add Cost Center' : 'Edit Cost Center';

    return (
        <Modal show={show} onHide={onHide} size="lg" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:pie-chart-2-broken" className="me-2" />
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
                        <Col md={8}>
                            <Form.Group className="mb-3">
                                <Form.Label>Name <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="e.g., Head Office, Project Alpha"
                                    value={formData.cost_center_name}
                                    onChange={(e) => change('cost_center_name', e.target.value)}
                                    isInvalid={!!errors.cost_center_name}
                                    maxLength={100}
                                />
                                <Form.Control.Feedback type="invalid">{errors.cost_center_name}</Form.Control.Feedback>
                            </Form.Group>
                        </Col>
                        <Col md={4}>
                            <Form.Group className="mb-3">
                                <Form.Label>Short Name</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="e.g., HO"
                                    value={formData.short_name}
                                    onChange={(e) => change('short_name', e.target.value)}
                                    maxLength={50}
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                    <Row>
                        <Col md={8}>
                            <Form.Group className="mb-3">
                                <Form.Label>Type</Form.Label>
                                <Form.Select
                                    value={formData.cost_center_type}
                                    onChange={(e) => change('cost_center_type', e.target.value)}
                                >
                                    <option value="">-- No type --</option>
                                    {types.map((t) => <option key={t.id} value={t.id}>{t.type_name}</option>)}
                                </Form.Select>
                                <Form.Text className="text-muted">
                                    Manage the list of types from the “Types” button on the cost-center list.
                                </Form.Text>
                            </Form.Group>
                        </Col>
                        <Col md={4}>
                            <Form.Group className="mb-3">
                                <Form.Label>Status</Form.Label>
                                <Form.Check
                                    type="switch"
                                    id="cc-active-switch"
                                    label={formData.is_active ? 'Active' : 'Inactive'}
                                    checked={formData.is_active}
                                    onChange={(e) => change('is_active', e.target.checked)}
                                    className="mt-2"
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                </Modal.Body>
                <Modal.Footer>
                    <AppButton variant="secondary" onClick={onHide} disabled={submitting}>Cancel</AppButton>
                    <AppButton variant="primary" type="submit" disabled={submitting}>
                        {submitting ? (
                            <><Spinner animation="border" size="sm" className="me-1" />Saving…</>
                        ) : (
                            <><IconifyIcon icon="solar:check-circle-broken" className="me-1" />{mode === 'create' ? 'Create' : 'Update'}</>
                        )}
                    </AppButton>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default CostCenterModal;
