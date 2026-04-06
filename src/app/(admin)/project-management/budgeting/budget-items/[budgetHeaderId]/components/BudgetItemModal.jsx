import { useState, useEffect } from 'react';
import { Modal, Button, Form, Alert, Row, Col } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';


const EMPTY_FORM = {
    boq_item:          '',
    boq_item_type:     '',
    planned_quantity:  '',
    unit:              '',
    planned_rate:      '',
    planned_cost:      '',
    consumption:       '',
};

// ─────────────────────────────────────────────────────────────────────────────
const BudgetItemModal = ({
    show,
    mode,               // 'create' | 'edit'
    item,               // full item object (edit mode)
    canUpdateCheck,     // null | { can_update: bool, message: string } — edit mode guard
    onHide,
    onSave,
    submitting,
    error,
    itemTypes,          // string[] — display labels e.g. ["Raw Material", "Service"]
    items,              // boq items from utils
    units,              // units from utils
}) => {
    const [formData, setFormData] = useState(EMPTY_FORM);

    // ── Seed on open ──────────────────────────────────────────────────────────
    useEffect(() => {
        if (!show) return;

        if (mode === 'create') {
            setFormData(EMPTY_FORM);
        } else if (mode === 'edit' && item) {
            setFormData({
                boq_item:         item.boq_item?.id         ?? '',
                boq_item_type:    item.boq_item_type        ?? '',
                planned_quantity: item.planned_quantity      ?? '',
                unit:             item.unit?.id              ?? '',
                planned_rate:     item.planned_rate          ?? '',
                planned_cost:     item.planned_cost          ?? '',
                consumption:      item.consumption           ?? '',
            });
        }
    }, [show, mode, item]);

    useEffect(() => {
        if (error) window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [error]);

    const set = (key, val) => setFormData(f => ({ ...f, [key]: val }));

    const handleSubmit = (e) => {
        e.preventDefault();
        if (mode === 'create') {
            onSave({
                boq_item:         formData.boq_item,
                boq_item_type:    formData.boq_item_type,
                planned_quantity: Number(formData.planned_quantity),
                unit:             formData.unit,
                planned_rate:     Number(formData.planned_rate),
                planned_cost:     Number(formData.planned_cost),
                consumption:      Number(formData.consumption),
            });
        } else {
            onSave({
                boq_item:         formData.boq_item,
                boq_item_type:    formData.boq_item_type,
                planned_quantity: Number(formData.planned_quantity),
                unit:             formData.unit,
                planned_rate:     Number(formData.planned_rate),
                planned_cost:     Number(formData.planned_cost),
                consumption:      Number(formData.consumption),
            });
        }
    };

    const isEdit   = mode === 'edit';
    const isBlocked = isEdit && canUpdateCheck && canUpdateCheck.can_update === false;

    const TITLE = {
        create: { icon: 'solar:add-circle-broken', label: 'Add Budget Item' },
        edit:   { icon: 'solar:pen-2-broken',       label: 'Edit Budget Item' },
    };
    const { icon, label } = TITLE[mode] ?? TITLE.create;

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon={icon} className="me-2" />{label}
                </Modal.Title>
            </Modal.Header>

            {isBlocked ? (
                <>
                    <Modal.Body>
                        <Alert variant="warning" className="mb-0">
                            <IconifyIcon icon="solar:lock-broken" className="me-2" />
                            {canUpdateCheck.message || 'This item cannot be edited at this time.'}
                        </Alert>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={onHide}>Close</Button>
                    </Modal.Footer>
                </>
            ) : (
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        {error && (
                            <Alert variant="danger" className="mb-3">
                                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />{error}
                            </Alert>
                        )}

                        <Row className="g-3">

                            {/* BOQ Item */}
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Item <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={formData.boq_item}
                                        onChange={e => set('boq_item', e.target.value)}
                                        required
                                    >
                                        <option value="">Select Item</option>
                                        {items.map(i => (
                                            <option key={i.id} value={i.id}>
                                                {i.name} ({i.sku})
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>

                            {/* Item Type */}
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Item Type <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={formData.boq_item_type}
                                        onChange={e => set('boq_item_type', e.target.value)}
                                        required
                                    >
                                        <option value="">Select Item Type</option>
                                        {Object.entries(itemTypes).map(([key, label]) => (
                                            <option key={key} value={key}>{label}</option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>

                            {/* Planned Quantity */}
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Planned Quantity <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={formData.planned_quantity}
                                        onChange={e => set('planned_quantity', e.target.value)}
                                        required
                                    />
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
                                            <option key={u.id} value={u.id}>{u.name} ({u.symbol})</option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>

                            {/* Planned Rate */}
                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label>Planned Rate <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={formData.planned_rate}
                                        onChange={e => set('planned_rate', e.target.value)}
                                        required
                                    />
                                </Form.Group>
                            </Col>

                            {/* Planned Cost */}
                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label>Planned Cost <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={formData.planned_cost}
                                        onChange={e => set('planned_cost', e.target.value)}
                                        required
                                    />
                                </Form.Group>
                            </Col>

                            {/* Consumption */}
                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label>Consumption <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={formData.consumption}
                                        onChange={e => set('consumption', e.target.value)}
                                        required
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
            )}
        </Modal>
    );
};

export default BudgetItemModal;
