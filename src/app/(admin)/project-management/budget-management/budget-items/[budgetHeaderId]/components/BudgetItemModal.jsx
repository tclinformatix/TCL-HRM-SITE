'use client';

import { useState, useEffect, useMemo } from 'react';
import { Modal, Form, Alert, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { boqBudgetingLineApi } from '../../../utils/budgetApi';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import useOpt from '@/hooks/useOpt';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import { formatNumber } from '@/utils/numberFormatter';


const EMPTY_FORM = {
    boq_item: '',
    boq_item_type: '',
    planned_quantity: '',
    unit: '',
    planned_rate: '',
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
    remainingAmount,
}) => {
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [showExceedConfirm, setShowExceedConfirm] = useState(false);

    // ── Cascading selection state ─────────────────────────────────────────────
    const [selectedCategory, setSelectedCategory] = useState('');
    const [selectedSubCategory, setSelectedSubCategory] = useState('');
    const [subCategories, setSubCategories] = useState([]);
    const [modalItems, setModalItems] = useState([]);
    const [subCatLoading, setSubCatLoading] = useState(false);
    const [itemsLoading, setItemsLoading] = useState(false);

    // ── Derived: planned cost = qty × rate ───────────────────────────────────
    const plannedCost = useMemo(() => {
        const qty = parseFloat(formData.planned_quantity) || 0;
        const rate = parseFloat(formData.planned_rate) || 0;
        return (qty * rate).toFixed(3);
    }, [formData.planned_quantity, formData.planned_rate]);

    const showLimitWarning = useMemo(() => {
        const costVal = parseFloat(plannedCost) || 0;
        const currentItemCost = mode === 'edit' ? parseFloat(item?.planned_cost || 0) : 0;
        const limit = (remainingAmount || 0) + currentItemCost;
        return costVal > limit;
    }, [plannedCost, remainingAmount, mode, item]);

    const exceedAmountText = useMemo(() => {
        const costVal = parseFloat(plannedCost) || 0;
        const currentItemCost = mode === 'edit' ? parseFloat(item?.planned_cost || 0) : 0;
        const limit = (remainingAmount || 0) + currentItemCost;
        const diff = costVal - limit;
        if (diff <= 0) return '0.00';
        return formatNumber(diff, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
    }, [plannedCost, remainingAmount, mode, item]);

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
        setShowExceedConfirm(false);

        if (mode === 'create') {
            setFormData(EMPTY_FORM);
            setSelectedCategory('');
            setSelectedSubCategory('');
            setSubCategories([]);
            setModalItems([]);
        } else if (mode === 'edit' && item) {
            setFormData({
                boq_item: item.boq_item?.id ?? '',
                boq_item_type: item.boq_item_type ?? '',
                planned_quantity: item.planned_quantity ?? '',
                unit: item.unit?.id ?? '',
                planned_rate: item.planned_rate ?? '',
            });

            // Extract IDs from the API response
            const categoryId = item.boq_item?.category?.id;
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

    const handleConfirmSave = () => {
        onSave({
            boq_item: formData.boq_item,
            boq_item_type: formData.boq_item_type,
            planned_quantity: Number(formData.planned_quantity),
            unit: formData.unit,
            planned_rate: Number(formData.planned_rate),
            planned_cost: Number(plannedCost),
        });
        setShowExceedConfirm(false);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (showLimitWarning) {
            setShowExceedConfirm(true);
        } else {
            handleConfirmSave();
        }
    };

    const isEdit = mode === 'edit';
    const isBlocked = isEdit && canUpdateCheck && canUpdateCheck.can_update === false;

    const TITLE = {
        create: { icon: 'solar:add-circle-broken', label: 'Add Budget Item' },
        edit: { icon: 'solar:pen-2-broken', label: 'Edit Budget Item' },
    };
    const { icon, label } = TITLE[mode] ?? TITLE.create;

    const categoryOptions = useOpt(itemCategories, 'id', c => `${c.name} (${c.code})`);
    const subCategoryOptions = useOpt(subCategories, 'id', 'name');
    const itemOptions = useOpt(modalItems, 'id', i => `${i.name} (${i.sku})`);
    const unitOptions = useOpt(units, 'id', u => `${u.name} (${u.symbol})`);

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <>
            <Modal
                show={show}
                onHide={onHide}
                size="lg"
                centered
                backdrop={showExceedConfirm ? false : 'static'}
                dialogClassName={showExceedConfirm ? 'd-none' : ''}
            >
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
                            <AppButton variant="secondary" onClick={onHide}>Close</AppButton>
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
                                        <UniversalSearchableDropdown
                                            options={categoryOptions}
                                            value={selectedCategory}
                                            onChange={e => handleCategoryChange(e.target.value)}
                                            placeholder="Select Category"
                                            label={
                                                <span>
                                                    Item Category <span className="text-danger">*</span>
                                                </span>
                                            }
                                            required
                                            showIcon={false}
                                        />
                                    </Form.Group>
                                </Col>

                                {/* Item Sub-Category */}
                                <Col md={6} lg={4}>
                                    <Form.Group>
                                        <UniversalSearchableDropdown
                                            options={subCategoryOptions}
                                            value={selectedSubCategory}
                                            onChange={e => handleSubCategoryChange(e.target.value)}
                                            placeholder={subCatLoading ? 'Loading…' : 'Select Sub-Category'}
                                            label={
                                                <span>
                                                    Item Sub-Category <span className="text-danger">*</span>
                                                </span>
                                            }
                                            required
                                            disabled={!selectedCategory || subCatLoading}
                                            showIcon={false}
                                        />
                                    </Form.Group>
                                </Col>

                                {/* BOQ Item */}
                                <Col md={6} lg={4}>
                                    <Form.Group>
                                        <UniversalSearchableDropdown
                                            options={itemOptions}
                                            value={formData.boq_item}
                                            onChange={e => set('boq_item', e.target.value)}
                                            placeholder={itemsLoading ? 'Loading…' : 'Select Item'}
                                            label={
                                                <span>
                                                    Item <span className="text-danger">*</span>
                                                </span>
                                            }
                                            required
                                            disabled={!selectedSubCategory || itemsLoading}
                                            showIcon={false}
                                        />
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
                            <AppButton variant="secondary" onClick={onHide} disabled={submitting}>Cancel</AppButton>
                            <AppButton variant="primary" type="submit" disabled={submitting}>
                                {submitting
                                    ? <><IconifyIcon icon="solar:refresh-broken" className="" />Saving…</>
                                    : <><IconifyIcon icon="solar:diskette-broken" className="" />{isEdit ? 'Save Changes' : 'Add Item'}</>
                                }
                            </AppButton>
                        </Modal.Footer>
                    </Form>
                )}
            </Modal>

            <ActionConfirmModal
                show={showExceedConfirm}
                onHide={() => setShowExceedConfirm(false)}
                onConfirm={handleConfirmSave}
                actionName="Save"
                variant="danger"
                message={`It already exceeds the BOQ Estimated Cost by ${exceedAmountText}, are you sure?`}
                itemName={modalItems.find(i => i.id === formData.boq_item)?.name}
            />
        </>
    );
};

export default BudgetItemModal;
