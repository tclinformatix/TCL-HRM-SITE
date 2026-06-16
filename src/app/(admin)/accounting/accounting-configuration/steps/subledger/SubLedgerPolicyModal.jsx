import { useState, useEffect } from 'react';
import { Modal, Form, Row, Col, Spinner, Alert } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { STRICTNESS_OPTIONS, SUBLEDGER_ENTITY_FLAGS } from '../../utils/subLedgerApi';

const buildEmpty = () => ({
    account: '',
    strictness: 'REQUIRED',
    is_active: true,
    ...Object.fromEntries(SUBLEDGER_ENTITY_FLAGS.map((f) => [f.key, false])),
});

const SubLedgerPolicyModal = ({ show, mode, policy, accounts = [], onHide, onSave, submitting, error = '' }) => {
    const [formData, setFormData] = useState(buildEmpty());
    const [errors, setErrors] = useState({});

    useEffect(() => {
        if (!show) return;
        if (mode === 'edit' && policy) {
            setFormData({
                account: policy.account ?? '',
                strictness: policy.strictness || 'REQUIRED',
                is_active: policy.is_active ?? true,
                ...Object.fromEntries(SUBLEDGER_ENTITY_FLAGS.map((f) => [f.key, !!policy[f.key]])),
            });
        } else {
            setFormData(buildEmpty());
        }
        setErrors({});
    }, [show, mode, policy]);

    const change = (field, value) => {
        setFormData((p) => ({ ...p, [field]: value }));
        if (errors[field]) setErrors((p) => { const n = { ...p }; delete n[field]; return n; });
    };

    const validate = () => {
        const e = {};
        if (!formData.account) e.account = 'Account is required';
        const anyAllowed = SUBLEDGER_ENTITY_FLAGS.some((f) => formData[f.key]);
        if (!anyAllowed) e.flags = 'Allow at least one entity type to tag this account with.';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const submit = (e) => {
        e.preventDefault();
        if (!validate()) return;
        onSave({ ...formData, account: Number(formData.account) });
    };

    const title = mode === 'create' ? 'Add Sub-ledger Policy' : 'Edit Sub-ledger Policy';

    return (
        <Modal show={show} onHide={onHide} size="lg" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:shield-check-broken" className="me-2" />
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
                        <Col md={7}>
                            <Form.Group className="mb-3">
                                <Form.Label>Control Account <span className="text-danger">*</span></Form.Label>
                                <Form.Select
                                    value={formData.account}
                                    onChange={(e) => change('account', e.target.value)}
                                    isInvalid={!!errors.account}
                                    disabled={mode === 'edit'}
                                >
                                    <option value="">-- Select account --</option>
                                    {accounts.map((a) => (
                                        <option key={a.id} value={a.id}>
                                            {a.code ? `${a.code} — ` : ''}{a.name}
                                        </option>
                                    ))}
                                </Form.Select>
                                <Form.Control.Feedback type="invalid">{errors.account}</Form.Control.Feedback>
                            </Form.Group>
                        </Col>
                        <Col md={5}>
                            <Form.Group className="mb-3">
                                <Form.Label>Strictness <span className="text-danger">*</span></Form.Label>
                                <Form.Select value={formData.strictness} onChange={(e) => change('strictness', e.target.value)}>
                                    {STRICTNESS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                                </Form.Select>
                            </Form.Group>
                        </Col>
                    </Row>

                    <Form.Label className="fw-semibold">Allowed entity types <span className="text-danger">*</span></Form.Label>
                    <div className="border rounded p-3 mb-2">
                        <Row>
                            {SUBLEDGER_ENTITY_FLAGS.map((f) => (
                                <Col md={4} key={f.key} className="mb-2">
                                    <Form.Check
                                        type="checkbox"
                                        id={`flag-${f.key}`}
                                        label={<span><IconifyIcon icon={f.icon} className="me-1 text-muted" />{f.label}</span>}
                                        checked={formData[f.key]}
                                        onChange={(e) => change(f.key, e.target.checked)}
                                    />
                                </Col>
                            ))}
                        </Row>
                    </div>
                    {errors.flags && <div className="text-danger small mb-2">{errors.flags}</div>}

                    <Form.Check
                        type="switch"
                        id="policy-active-switch"
                        label={formData.is_active ? 'Active' : 'Inactive'}
                        checked={formData.is_active}
                        onChange={(e) => change('is_active', e.target.checked)}
                        className="mt-2"
                    />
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

export default SubLedgerPolicyModal;