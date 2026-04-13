'use client';

import { useState, useEffect } from 'react';
import { Modal, Button, Form, Alert, Row, Col, Spinner } from 'react-bootstrap';
import IconifyIcon      from '@/components/wrappers/IconifyIcon';
import { erpStore } from '@/store/erpStore';
import { projectManagementApi } from '@/store/modules/erp/projectManagementEndpoints';

// ─────────────────────────────────────────────────────────────────────────────
const BoqItemAllModal = ({
    show,
    mode,                   // 'create' | 'edit'
    item,                   // full item from getById (edit only)
    onHide,
    onSave,
    submitting,
    error,
    workBreakdowns   = [],
    units            = [],
    projects         = [],
    companyId        = '',
    initialProjectCode   = '',
    initialBoqHeaderPk   = '',
}) => {
    const EMPTY = {
        project_code:            '',
        boq_header:              '',
        work_breakdown:          '',
        description:             '',
        unit:                    '',
        quantity:                '',
        rate:                    '',
        reference_to_client_BOQ: '',
    };

    const [formData,         setFormData]         = useState(EMPTY);
    const [boqHeaders,       setBoqHeaders]       = useState([]);
    const [boqHeadersLoading, setBoqHeadersLoading] = useState(false);

    // ── Seed on open ──────────────────────────────────────────────────────────
    useEffect(() => {
        if (!show) return;

        if (mode === 'create') {
            setFormData({
                ...EMPTY,
                project_code: initialProjectCode || '',
                boq_header:   initialBoqHeaderPk  || '',
            });
            if (!initialProjectCode) setBoqHeaders([]);
        } else if (mode === 'edit' && item) {
            setFormData({
                project_code:            (item.project_code ?? initialProjectCode)      || '',
                boq_header:              item.boq_header_pk ?? item.boq_header         ?? '',
                work_breakdown:          item.work_breakdown?.pk ?? item.work_breakdown  ?? '',
                description:             item.description                                ?? '',
                unit:                    item.unit                                       ?? '',
                quantity:                item.quantity                                   ?? '',
                rate:                    item.rate                                       ?? '',
                reference_to_client_BOQ: item.reference_to_client_BOQ                   ?? '',
            });
        }
    }, [show, mode, item]); // eslint-disable-line react-hooks/exhaustive-deps

    const set = (key, val) => setFormData(f => ({ ...f, [key]: val }));

    // ── Load BOQ headers when project changes ─────────────────────────────────
    useEffect(() => {
        if (!formData.project_code || !companyId) {
            setBoqHeaders([]);
            return;
        }
        let cancelled = false;
        setBoqHeadersLoading(true);
        (async () => {
            try {
                const data = await erpStore.dispatch(
                    projectManagementApi.endpoints.getBoqLineItemUtils.initiate({
                        company_id: companyId,
                        project_code: formData.project_code,
                    }),
                ).unwrap();
                if (!cancelled) setBoqHeaders(data.boq_headers || []);
            } catch {
                // silently ignore – user will see empty list
            } finally {
                if (!cancelled) setBoqHeadersLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, [formData.project_code, companyId]);

    const handleProjectChange = (projectCode) => {
        setFormData(f => ({ ...f, project_code: projectCode, boq_header: '' }));
    };

    const estimatedCost = (Number(formData.quantity) || 0) * (Number(formData.rate) || 0);

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave({
            boq_header:              Number(formData.boq_header),
            work_breakdown:          Number(formData.work_breakdown),
            description:             formData.description.trim(),
            unit:                    formData.unit,
            quantity:                Number(formData.quantity),
            rate:                    Number(formData.rate),
            estimated_cost:          estimatedCost,
            reference_to_client_BOQ: formData.reference_to_client_BOQ.trim() || undefined,
        });
    };

    const isEdit = mode === 'edit';
    const title  = isEdit ? 'Edit BOQ Item' : 'Add BOQ Item';
    const icon   = isEdit ? 'solar:pen-2-broken' : 'solar:add-circle-broken';

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon={icon} className="me-2" />{title}
                </Modal.Title>
            </Modal.Header>

            <Form onSubmit={handleSubmit}>
                <Modal.Body>
                    {error && (
                        <Alert variant="danger" className="mb-3">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />{error}
                        </Alert>
                    )}

                    <Row className="g-3">

                        {/* Project */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Project <span className="text-danger">*</span></Form.Label>
                                <Form.Select
                                    value={formData.project_code}
                                    onChange={e => handleProjectChange(e.target.value)}
                                    required
                                >
                                    <option value="">Select Project</option>
                                    {projects.map(p => (
                                        <option key={p.pk} value={p.code}>
                                            {p.name} ({p.code})
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Col>

                        {/* BOQ Header */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>
                                    BOQ Header <span className="text-danger">*</span>
                                    {boqHeadersLoading && (
                                        <Spinner animation="border" size="sm" className="ms-2" />
                                    )}
                                </Form.Label>
                                <Form.Select
                                    value={formData.boq_header}
                                    onChange={e => set('boq_header', e.target.value)}
                                    required
                                    disabled={!formData.project_code || boqHeadersLoading}
                                >
                                    <option value="">
                                        {!formData.project_code
                                            ? 'Select a project first'
                                            : boqHeadersLoading
                                                ? 'Loading…'
                                                : 'Select BOQ Header'}
                                    </option>
                                    {boqHeaders.map(bh => (
                                        <option key={bh.pk} value={bh.pk}>
                                            {bh.code}{bh.title ? ` — ${bh.title}` : ''}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Col>

                        {/* Work Breakdown */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Work Breakdown <span className="text-danger">*</span></Form.Label>
                                <Form.Select
                                    value={formData.work_breakdown}
                                    onChange={e => set('work_breakdown', e.target.value)}
                                    required
                                >
                                    <option value="">Select Work Breakdown</option>
                                    {workBreakdowns.map(wb => (
                                        <option key={wb.pk} value={wb.pk}>
                                            {wb.name} ({wb.code})
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Col>

                        {/* Unit */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Unit <span className="text-danger">*</span></Form.Label>
                                <Form.Select
                                    value={formData.unit}
                                    onChange={e => set('unit', e.target.value)}
                                    required
                                >
                                    <option value="">Select Unit</option>
                                    {units.map(u => (
                                        <option key={u.pk} value={u.pk}>
                                            {u.name} ({u.symbol})
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Col>

                        {/* Description */}
                        <Col md={12}>
                            <Form.Group>
                                <Form.Label>Description <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={2}
                                    value={formData.description}
                                    onChange={e => set('description', e.target.value)}
                                    placeholder="Item description…"
                                    required
                                />
                            </Form.Group>
                        </Col>

                        {/* Quantity */}
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label>Quantity <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="number"
                                    min={0}
                                    step="any"
                                    value={formData.quantity}
                                    onChange={e => set('quantity', e.target.value)}
                                    placeholder="0"
                                    required
                                />
                            </Form.Group>
                        </Col>

                        {/* Rate */}
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label>Rate <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="number"
                                    min={0}
                                    step="any"
                                    value={formData.rate}
                                    onChange={e => set('rate', e.target.value)}
                                    placeholder="0.00"
                                    required
                                />
                            </Form.Group>
                        </Col>

                        {/* Estimated Cost */}
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label>Estimated Cost</Form.Label>
                                <Form.Control
                                    type="number"
                                    value={estimatedCost.toFixed(2)}
                                    readOnly
                                    className="bg-light"
                                />
                            </Form.Group>
                        </Col>

                        {/* Reference to Client BOQ */}
                        <Col md={12}>
                            <Form.Group>
                                <Form.Label>Reference to Client BOQ</Form.Label>
                                <Form.Control
                                    value={formData.reference_to_client_BOQ}
                                    onChange={e => set('reference_to_client_BOQ', e.target.value)}
                                    placeholder="e.g. Client BOQ ref…"
                                />
                            </Form.Group>
                        </Col>

                    </Row>
                </Modal.Body>

                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide} disabled={submitting}>Cancel</Button>
                    <Button variant="primary" type="submit" disabled={submitting}>
                        {submitting
                            ? <><IconifyIcon icon="solar:refresh-broken" className="me-1" />Saving…</>
                            : <><IconifyIcon icon="solar:diskette-broken" className="me-1" />{isEdit ? 'Save Changes' : 'Add Item'}</>
                        }
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default BoqItemAllModal;
