'use client';

import { useState, useEffect } from 'react';
import { Modal, Button, Form, Alert, Row, Col, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { assetCategoryApi } from '@/utils/assetManagementApi';

// ─── Fallback map used when utils haven't loaded yet ─────────────────────────
const FALLBACK_METHODS = {
    STRAIGHT_LINE: 'Straight Line',
    DIMINISHING: 'Diminishing / Reducing Balance',
    STRAIGHT_LINE_PERCENT: 'Straight Line (rate of cost)',
};

const EMPTY_FORM = {
    name: '',
    description: '',
    default_useful_life_months: 60,
    default_residual_value: '',
    depreciation_method: 'STRAIGHT_LINE',
    depreciation_rate_annual: '',
};

// ─────────────────────────────────────────────────────────────────────────────
const AssetCategoryModal = ({
    show,
    mode,                   // 'create' | 'edit' | 'view'
    item,                   // row from list (has id, name, code_prefix, depreciation_method)
    onHide,
    onSave,
    submitting,
    error,
    depreciationMethods = {},  // { STRAIGHT_LINE: 'Straight Line', … } from utils API
    company,               // company id (required for create)
}) => {
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState('');

    const methods = Object.keys(depreciationMethods).length > 0 ? depreciationMethods : FALLBACK_METHODS;

    // ── Seed form on open ─────────────────────────────────────────────────────
    useEffect(() => {
        if (!show) {
            setLoadError('');
            return;
        }

        if (mode === 'create') {
            setFormData(EMPTY_FORM);
            setLoadError('');
            return;
        }

        if (item?.id) loadDetails(item.id);
    }, [show, mode, item]); // eslint-disable-line react-hooks/exhaustive-deps

    const loadDetails = async (id) => {
        setLoading(true);
        setLoadError('');
        try {
            const data = await assetCategoryApi.getById(id);
            setFormData({
                name: data.name ?? '',
                description: data.description ?? '',
                default_useful_life_months: data.default_useful_life_months ?? 60,
                default_residual_value: data.default_residual_value ?? '',
                depreciation_method: data.depreciation_method || 'STRAIGHT_LINE',
                depreciation_rate_annual: data.depreciation_rate_annual ?? '',
            });
        } catch (err) {
            setLoadError(err.message || 'Failed to load category details.');
        } finally {
            setLoading(false);
        }
    };

    const set = (key, val) => setFormData(f => ({ ...f, [key]: val }));

    const handleSubmit = (e) => {
        e.preventDefault();
        const payload = {
            name: formData.name.trim(),
            description: formData.description.trim(),
            depreciation_method: formData.depreciation_method,
        };
        if (formData.default_useful_life_months !== '')
            payload.default_useful_life_months = Number(formData.default_useful_life_months);
        if (formData.default_residual_value !== '')
            payload.default_residual_value = formData.default_residual_value;
        if (formData.depreciation_rate_annual !== '')
            payload.depreciation_rate_annual = formData.depreciation_rate_annual;
        if (mode === 'create')
            payload.company = company;
        onSave(payload);
    };

    const isView = mode === 'view';
    const isEdit = mode === 'edit';
    const isCreate = mode === 'create';

    const TITLE = {
        create: { icon: 'solar:add-circle-broken', label: 'Create Asset Category' },
        edit: { icon: 'solar:pen-2-broken', label: 'Edit Asset Category' },
        view: { icon: 'solar:eye-broken', label: 'View Asset Category' },
    };
    const { icon, label } = TITLE[mode] ?? TITLE.view;

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon={icon} className="me-2" />{label}
                </Modal.Title>
            </Modal.Header>

            {/* Loading state */}
            {loading && (
                <Modal.Body className="text-center py-5">
                    <Spinner animation="border" variant="primary" />
                    <p className="mt-3 text-muted">Loading details…</p>
                </Modal.Body>
            )}

            {/* Load error */}
            {!loading && loadError && (
                <Modal.Body>
                    <Alert variant="danger">
                        <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />{loadError}
                    </Alert>
                </Modal.Body>
            )}

            {/* Form */}
            {!loading && !loadError && (
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        {error && (
                            <Alert variant="danger" className="mb-3">
                                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />{error}
                            </Alert>
                        )}

                        <Row className="g-3">

                            {/* Code Prefix — view / edit only (auto-generated) */}
                            {!isCreate && item?.code_prefix && (
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Code Prefix</Form.Label>
                                        <Form.Control value={item.code_prefix} disabled />
                                        <Form.Text className="text-muted">Auto-generated, cannot be changed.</Form.Text>
                                    </Form.Group>
                                </Col>
                            )}

                            {/* Name */}
                            <Col md={isCreate ? 12 : 6}>
                                <Form.Group>
                                    <Form.Label>Name {!isView && <span className="text-danger">*</span>}</Form.Label>
                                    <Form.Control
                                        value={formData.name}
                                        onChange={e => set('name', e.target.value)}
                                        placeholder="e.g. Heavy Equipment"
                                        required={!isView}
                                        disabled={isView}
                                    />
                                </Form.Group>
                            </Col>

                            {/* Description */}
                            <Col md={12}>
                                <Form.Group>
                                    <Form.Label>Description</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={2}
                                        value={formData.description}
                                        onChange={e => set('description', e.target.value)}
                                        placeholder="Optional description"
                                        disabled={isView}
                                    />
                                </Form.Group>
                            </Col>

                            {/* Default Useful Life */}
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Default Useful Life (months)</Form.Label>
                                    <Form.Control
                                        type="number"
                                        min={1}
                                        value={formData.default_useful_life_months}
                                        onChange={e => set('default_useful_life_months', e.target.value)}
                                        placeholder="e.g. 60"
                                        disabled={isView}
                                    />
                                </Form.Group>
                            </Col>

                            {/* Default Residual Value */}
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Default Residual Value</Form.Label>
                                    <Form.Control
                                        type="number"
                                        min={0}
                                        step="0.01"
                                        value={formData.default_residual_value}
                                        onChange={e => set('default_residual_value', e.target.value)}
                                        placeholder="e.g. 5000"
                                        disabled={isView}
                                    />
                                </Form.Group>
                            </Col>

                            {/* Depreciation Method */}
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Depreciation Method</Form.Label>
                                    {isView ? (
                                        <Form.Control
                                            value={methods[formData.depreciation_method] ?? formData.depreciation_method ?? '—'}
                                            disabled
                                        />
                                    ) : (
                                        <Form.Select
                                            value={formData.depreciation_method}
                                            onChange={e => set('depreciation_method', e.target.value)}
                                        >
                                            {Object.entries(methods).map(([key, display]) => (
                                                <option key={key} value={key}>{display}</option>
                                            ))}
                                        </Form.Select>
                                    )}
                                </Form.Group>
                            </Col>

                            {/* Depreciation Rate Annual */}
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Depreciation Rate Annual (%)</Form.Label>
                                    <Form.Control
                                        type="number"
                                        min={0}
                                        step="0.01"
                                        value={formData.depreciation_rate_annual}
                                        onChange={e => set('depreciation_rate_annual', e.target.value)}
                                        placeholder="e.g. 10"
                                        disabled={isView}
                                    />
                                </Form.Group>
                            </Col>

                        </Row>

                        {isCreate && (
                            <Alert variant="info" className="mb-0 mt-3">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                <small><strong>Note:</strong> Category code prefix is auto-generated by the system.</small>
                            </Alert>
                        )}
                    </Modal.Body>

                    <Modal.Footer>
                        <Button variant="secondary" onClick={onHide} disabled={submitting}>
                            {isView ? 'Close' : 'Cancel'}
                        </Button>
                        {!isView && (
                            <Button variant="primary" type="submit" disabled={submitting}>
                                {submitting
                                    ? <><IconifyIcon icon="solar:refresh-broken" className="me-1" />Saving…</>
                                    : <><IconifyIcon icon="solar:diskette-broken" className="me-1" />{isEdit ? 'Save Changes' : 'Create'}</>
                                }
                            </Button>
                        )}
                    </Modal.Footer>
                </Form>
            )}

            {/* View mode footer when no form is shown (load error case) */}
            {!loading && loadError && (
                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide}>Close</Button>
                </Modal.Footer>
            )}
        </Modal>
    );
};

export default AssetCategoryModal;
