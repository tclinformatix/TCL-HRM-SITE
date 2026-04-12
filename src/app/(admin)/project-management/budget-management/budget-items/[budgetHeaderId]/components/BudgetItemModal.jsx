import { useState, useEffect, useMemo } from 'react';
import { Modal, Button, Form, Alert, Row, Col, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { boqBudgetingLineApi } from '@/utils/projectManagementApi';


const EMPTY_FORM = {
    boq_item:         '',
    boq_item_type:    '',
    planned_quantity: '',
    unit:             '',
    planned_rate:     '',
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
    itemTypes,          // { raw_material: "Raw Material", ... }
    itemCategories,     // item_category list from initial utils call
    units,              // units from initial utils call
    companyId,          // needed for cascading utils fetches
}) => {
    const [formData, setFormData] = useState(EMPTY_FORM);

    // ── Cascading selection state ─────────────────────────────────────────────
    const [selectedCategory,    setSelectedCategory]    = useState('');
    const [selectedSubCategory, setSelectedSubCategory] = useState('');
    const [subCategories,       setSubCategories]       = useState([]);
    const [modalItems,          setModalItems]          = useState([]);
    const [subCatLoading,       setSubCatLoading]       = useState(false);
    const [itemsLoading,        setItemsLoading]        = useState(false);

    // ── Derived: planned cost = qty × rate ───────────────────────────────────
    const plannedCost = useMemo(() => {
        const qty  = parseFloat(formData.planned_quantity) || 0;
        const rate = parseFloat(formData.planned_rate)     || 0;
        return (qty * rate).toFixed(2);
    }, [formData.planned_quantity, formData.planned_rate]);

    // ── Fetch sub-categories when category changes ────────────────────────────
    useEffect(() => {
        if (!selectedCategory || !companyId) {
            setSubCategories([]);
            return;
        }
        setSubCatLoading(true);
        boqBudgetingLineApi
            .getUtils({ companyId, itemCategoryPk: selectedCategory })
            .then(data => setSubCategories(data.item_sub_category || []))
            .catch(() => setSubCategories([]))
            .finally(() => setSubCatLoading(false));
    }, [selectedCategory, companyId]);

    // ── Fetch items when sub-category changes ─────────────────────────────────
    useEffect(() => {
        if (!selectedSubCategory || !companyId) {
            setModalItems([]);
            return;
        }
        setItemsLoading(true);
        boqBudgetingLineApi
            .getUtils({ companyId, itemCategoryPk: selectedCategory, itemSubcategoryPk: selectedSubCategory })
            .then(data => setModalItems(data.items || []))
            .catch(() => setModalItems([]))
            .finally(() => setItemsLoading(false));
    }, [selectedSubCategory, companyId]);

    // ── Seed on open ──────────────────────────────────────────────────────────
    useEffect(() => {
        if (!show) return;

        if (mode === 'create') {
            setFormData(EMPTY_FORM);
            setSelectedCategory('');
            setSelectedSubCategory('');
            setSubCategories([]);
            setModalItems([]);
        } else if (mode === 'edit' && item) {
            setFormData({
                boq_item:         item.boq_item?.id         ?? '',
                boq_item_type:    item.boq_item_type        ?? '',
                planned_quantity: item.planned_quantity      ?? '',
                unit:             item.unit?.id              ?? '',
                planned_rate:     item.planned_rate          ?? '',
            });

            // Extract IDs from the API response
            const categoryId    = item.boq_item?.category?.id;
            const subCategoryId = item.boq_item?.sub_category_detail?.id;

            // Set category and sub-category IDs
            if (categoryId) {
                setSelectedCategory(categoryId);
            }
            if (subCategoryId && categoryId) {
                setSelectedSubCategory(subCategoryId);

                // Fetch sub-categories and items with both category and sub-category IDs
                (async () => {
                    try {
                        const data = await boqBudgetingLineApi.getUtils({
                            companyId,
                            itemCategoryPk: categoryId,
                            itemSubcategoryPk: subCategoryId,
                        });
                        setSubCategories(data.item_sub_category || []);
                        setModalItems(data.items || []);
                    } catch (err) {
                        console.error('Failed to fetch cascading data in edit mode:', err);
                    }
                })();
            } else if (categoryId) {
                // If only category is present, fetch sub-categories
                (async () => {
                    try {
                        const data = await boqBudgetingLineApi.getUtils({
                            companyId,
                            itemCategoryPk: categoryId,
                        });
                        setSubCategories(data.item_sub_category || []);
                    } catch (err) {
                        console.error('Failed to fetch sub-categories in edit mode:', err);
                    }
                })();
            }
        }
    }, [show, mode, item, companyId]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (error) window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [error]);

    const set = (key, val) => setFormData(f => ({ ...f, [key]: val }));

    const handleCategoryChange = (categoryId) => {
        setSelectedCategory(categoryId);
        setSelectedSubCategory('');
        setSubCategories([]);
        setModalItems([]);
        setFormData(f => ({ ...f, boq_item: '' }));
    };

    const handleSubCategoryChange = (subCatId) => {
        setSelectedSubCategory(subCatId);
        setModalItems([]);
        setFormData(f => ({ ...f, boq_item: '' }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave({
            boq_item:         formData.boq_item,
            boq_item_type:    formData.boq_item_type,
            planned_quantity: Number(formData.planned_quantity),
            unit:             formData.unit,
            planned_rate:     Number(formData.planned_rate),
            planned_cost:     Number(plannedCost),
        });
    };

    const isEdit    = mode === 'edit';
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

                            {/* Item Category */}
                            <Col md={6} lg={4}>
                                <Form.Group>
                                    <Form.Label>Item Category <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={selectedCategory}
                                        onChange={e => handleCategoryChange(e.target.value)}
                                        required
                                    >
                                        <option value="">Select Category</option>
                                        {(itemCategories || []).map(c => (
                                            <option key={c.id} value={c.id}>
                                                {c.name} ({c.code})
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>

                            {/* Item Sub-Category */}
                            <Col md={6} lg={4}>
                                <Form.Group>
                                    <Form.Label>Item Sub-Category <span className="text-danger">*</span></Form.Label>
                                    <div className="position-relative">
                                        <Form.Select
                                            value={selectedSubCategory}
                                            onChange={e => handleSubCategoryChange(e.target.value)}
                                            disabled={!selectedCategory || subCatLoading}
                                            required
                                        >
                                            <option value="">
                                                {subCatLoading ? 'Loading…' : 'Select Sub-Category'}
                                            </option>
                                            {subCategories.map(s => (
                                                <option key={s.id} value={s.id}>{s.name}</option>
                                            ))}
                                        </Form.Select>
                                        {subCatLoading && (
                                            <Spinner animation="border" size="sm"
                                                className="position-absolute"
                                                style={{ right: 32, top: '50%', transform: 'translateY(-50%)' }}
                                            />
                                        )}
                                    </div>
                                </Form.Group>
                            </Col>

                            {/* BOQ Item */}
                            <Col md={6} lg={4}>
                                <Form.Group>
                                    <Form.Label>Item <span className="text-danger">*</span></Form.Label>
                                    <div className="position-relative">
                                        <Form.Select
                                            value={formData.boq_item}
                                            onChange={e => set('boq_item', e.target.value)}
                                            disabled={!selectedSubCategory || itemsLoading}
                                            required
                                        >
                                            <option value="">
                                                {itemsLoading ? 'Loading…' : 'Select Item'}
                                            </option>
                                            {modalItems.map(i => (
                                                <option key={i.id} value={i.id}>
                                                    {i.name} ({i.sku})
                                                </option>
                                            ))}
                                        </Form.Select>
                                        {itemsLoading && (
                                            <Spinner animation="border" size="sm"
                                                className="position-absolute"
                                                style={{ right: 32, top: '50%', transform: 'translateY(-50%)' }}
                                            />
                                        )}
                                    </div>
                                </Form.Group>
                            </Col>

                            {/* BOQ Item Type */}
                            <Col md={6} lg={6}>
                                <Form.Group>
                                    <Form.Label>BOQ Item Type <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={formData.boq_item_type}
                                        onChange={e => set('boq_item_type', e.target.value)}
                                        required
                                    >
                                        <option value="">Select BOQ Item Type</option>
                                        {Object.entries(itemTypes).map(([key, lbl]) => (
                                            <option key={key} value={key}>{lbl}</option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>

                            {/* Unit */}
                            <Col md={6} lg={6}>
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

                            {/* Planned Quantity */}
                            <Col md={6} lg={4}>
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

                            {/* Planned Rate */}
                            <Col md={6} lg={4}>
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

                            {/* Planned Cost — read-only, auto-calculated */}
                            <Col md={6} lg={4}>
                                <Form.Group>
                                    <Form.Label>Planned Cost</Form.Label>
                                    <Form.Control
                                        type="number"
                                        value={plannedCost}
                                        readOnly
                                        tabIndex={-1}
                                        className="bg-light"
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
