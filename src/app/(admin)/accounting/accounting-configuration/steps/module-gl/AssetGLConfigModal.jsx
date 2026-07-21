import { useState, useEffect } from 'react';
import { Modal, Form, Row, Col, Spinner, Alert } from 'react-bootstrap';
import Button from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AccountPicker from '@/components/form/AccountPicker';
import { ASSET_GL_FIELDS } from '../../utils/moduleGLApi';

const AssetGLConfigModal = ({ show, config, companyId, onHide, onSave, submitting, error = '' }) => {
    const [form, setForm] = useState({});
    const [fieldErr, setFieldErr] = useState('');

    useEffect(() => {
        if (!show) return;
        const next = {};
        ASSET_GL_FIELDS.forEach(([k]) => { next[k] = config?.[k] || ''; });
        setForm(next);
        setFieldErr('');
    }, [show, config]);

    const submit = (e) => {
        e.preventDefault();
        if (!form.asset_account) { setFieldErr('Asset / PPE account is required.'); return; }
        const payload = {};
        ASSET_GL_FIELDS.forEach(([k]) => { payload[k] = form[k] || null; });
        onSave(payload);
    };

    return (
        <Modal show={show} onHide={onHide} size="lg" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:buildings-3-broken" className="me-2" />
                    GL Accounts — {config?.category_name || 'Category'}
                </Modal.Title>
            </Modal.Header>
            <Form onSubmit={submit}>
                <Modal.Body>
                    {error && <Alert variant="danger">{error}</Alert>}
                    {fieldErr && <Alert variant="danger">{fieldErr}</Alert>}
                    <Row>
                        {ASSET_GL_FIELDS.map(([key, label, required]) => (
                            <Col md={6} key={key}>
                                <Form.Group className="mb-3">
                                    <Form.Label className="small">
                                        {label}{required && <span className="text-danger"> *</span>}
                                    </Form.Label>
                                    <AccountPicker
                                        companyId={companyId}
                                        value={form[key]}
                                        onChange={(id) => setForm((p) => ({ ...p, [key]: id }))}
                                        initialCode={config?.[`${key}_code`]}
                                        initialName={config?.[`${key}_name`]}
                                        placeholder={required ? 'Select account…' : '— none —'}
                                        required={required}
                                    />
                                </Form.Group>
                            </Col>
                        ))}
                    </Row>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide} disabled={submitting}>Cancel</Button>
                    <Button variant="primary" type="submit" disabled={submitting}>
                        {submitting ? <><Spinner animation="border" size="sm" className="" />Saving…</>
                            : <><IconifyIcon icon="solar:check-circle-broken" className="" />Save</>}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default AssetGLConfigModal;
