'use client';

import { useState, useEffect } from 'react';
import { Modal, Button, Form, Alert, Row, Col } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatNumber } from '@/utils/numberFormatter';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import useOpt from '@/hooks/useOpt';

// ─────────────────────────────────────────────────────────────────────────────
const BoqItemModal = ({
    show,
    mode,               // 'create' | 'edit'
    item,               // full item from getById (edit only)
    onHide,
    onSave,
    submitting,
    error,
    workBreakdowns = [],
    units          = [],
}) => {
    const EMPTY = {
        work_breakdown:        '',
        item_name:             '',
        description:           '',
        unit:                  '',
        quantity:              '',
        rate:                  '',
        reference_to_client_BOQ: '',
    };

    const [formData, setFormData] = useState(EMPTY);

    // ── Seed on open ──────────────────────────────────────────────────────────
    useEffect(() => {
        if (!show) return;

        if (mode === 'create') {
            setFormData(EMPTY);
        } else if (mode === 'edit' && item) {
            setFormData({
                work_breakdown:          item.work_breakdown?.pk ?? item.work_breakdown ?? '',
                item_name:               item.item_name                                 ?? '',
                description:             item.description                               ?? '',
                unit:                    item.unit                                      ?? '',
                quantity:                item.quantity                                  ?? '',
                rate:                    item.rate                                      ?? '',
                reference_to_client_BOQ: item.reference_to_client_BOQ                  ?? '',
            });
        }
    }, [show, mode, item]); // eslint-disable-line react-hooks/exhaustive-deps

    const set = (key, val) => setFormData(f => ({ ...f, [key]: val }));

    const estimatedCost = (Number(formData.quantity) || 0) * (Number(formData.rate) || 0);
    const estimatedCostText = formatNumber(estimatedCost, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave({
            work_breakdown:          Number(formData.work_breakdown),
            item_name:               formData.item_name.trim(),
            description:             formData.description.trim(),
            unit:                    formData.unit,
            quantity:                Number(formData.quantity),
            rate:                    Number(formData.rate),
            estimated_cost:          estimatedCost,
            reference_to_client_BOQ: formData.reference_to_client_BOQ.trim() || undefined,
        });
    };

    useEffect(() => {
        if (error) window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [error]);

    const isEdit = mode === 'edit';
    const title  = isEdit ? 'Edit BOQ Item' : 'Add BOQ Item';
    const icon   = isEdit ? 'solar:pen-2-broken' : 'solar:add-circle-broken';

    const workBreakdownOptions = useOpt(workBreakdowns, 'pk', wb => `${wb.name} (${wb.code})`);
    const unitOptions          = useOpt(units, 'pk', u => `${u.name} (${u.symbol})`);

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

                        {/* Item Name */}
                        <Col md={12}>
                            <Form.Group>
                                <Form.Label>Item Name <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.item_name}
                                    onChange={e => set('item_name', e.target.value)}
                                    placeholder="Item name…"
                                    required
                                />
                            </Form.Group>
                        </Col>

                        {/* Work Breakdown */}
                        <Col md={6}>
                            <Form.Group>
                                <UniversalSearchableDropdown
                                    options={workBreakdownOptions}
                                    value={formData.work_breakdown}
                                    onChange={e => set('work_breakdown', e.target.value)}
                                    placeholder="Select Work Breakdown"
                                    label={
                                        <span>
                                            Work Breakdown <span className="text-danger">*</span>
                                        </span>
                                    }
                                    required
                                    showIcon={false}
                                />
                            </Form.Group>
                        </Col>

                        {/* Unit */}
                        <Col md={6}>
                            <Form.Group>
                                <UniversalSearchableDropdown
                                    options={unitOptions}
                                    value={formData.unit}
                                    onChange={e => set('unit', e.target.value)}
                                    placeholder="Select Unit"
                                    label={
                                        <span>
                                            Unit <span className="text-danger">*</span>
                                        </span>
                                    }
                                    required
                                    showIcon={false}
                                />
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
                                    type="text"
                                    value={estimatedCostText}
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

export default BoqItemModal;
