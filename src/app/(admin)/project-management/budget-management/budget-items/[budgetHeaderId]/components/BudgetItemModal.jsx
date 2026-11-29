'use client';

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Modal, Form, Alert, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { boqBudgetingLineApi } from '../../../utils/budgetApi';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import CreatableSearchSelect from '@/components/form/CreatableSearchSelect';
import useOpt from '@/hooks/useOpt';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import { formatNumber } from '@/utils/numberFormatter';
import { itemCategoryApi } from '@/app/(admin)/inventory-management/item-category/utils/itemCategoryApi';
import { itemSubcategoryApi } from '@/app/(admin)/inventory-management/item-sub-category/utils/itemSubcategoryApi';
import { itemApi } from '@/app/(admin)/inventory-management/item/utils/itemApi';
import CreateCategoryModal from '@/app/(admin)/inventory-management/item-category/modals/CreateCategoryModal';
import CreateItemModal from '@/app/(admin)/inventory-management/item/modals/CreateItemModal';
import { showToast } from '@/utils/toast';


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
    submittingAction,   // 'save' | 'saveAndNew' | null — which button triggered the current save
    resetToken,         // bumped by parent after a successful "Save and Add Another" to reset the form
    error,
    itemTypes,          // { raw_material: "Raw Material", ... }
    itemCategories,     // item_category list from initial utils call
    units,              // units from initial utils call
    companyId,          // needed for cascading utils fetches
    remainingAmount,
    canCreateCategory = false,
    canCreateSubCategory = false,
    canCreateItem = false,
    refreshCategories,  // reloads section-level itemCategories after a category create
}) => {
    const [formData, setFormData] = useState(EMPTY_FORM);
    // Selecting an item auto-fills Unit with that item's base UOM, but only until the
    // user picks a Unit themselves — after that their choice wins and is what gets saved.
    const unitTouchedRef = useRef(false);
    const [showExceedConfirm, setShowExceedConfirm] = useState(false);
    const [pendingAddNew, setPendingAddNew] = useState(false);

    // ── Cascading selection state ─────────────────────────────────────────────
    const [selectedCategory, setSelectedCategory] = useState('');
    const [selectedSubCategory, setSelectedSubCategory] = useState('');
    const [subCategories, setSubCategories] = useState([]);
    const [modalItems, setModalItems] = useState([]);
    const [subCatLoading, setSubCatLoading] = useState(false);
    const [itemsLoading, setItemsLoading] = useState(false);

    // ── Inline/modal create support (category / sub-category / item) ──────────
    const [createUtils, setCreateUtils] = useState(null);   // option lists for the Category/Item create modals
    const [creatingCategory, setCreatingCategory] = useState(false);
    const [creatingItem, setCreatingItem] = useState(false);

    // Lazily load (once) the option lists the heavy Category/Item create modals need.
    const ensureCreateUtils = useCallback(async () => {
        if (!companyId) return null;
        // Static choices only; the list pickers below page through item/item-category utils.
        const [catU, itemU] = await Promise.all([
            itemCategoryApi.getUtils({ static: 'true' }),
            itemApi.getUtils({ static: 'true' }),
        ]);
        const u = {
            valuationMethodOptions: Object.entries(catU?.valuation_method || {}).map(([value, label]) => ({ value, label })),
            itemValuationMethodOptions: Object.entries(itemU?.valuation_method || {}).map(([value, label]) => ({ value, label })),
        };
        setCreateUtils(u);
        return u;
    }, [companyId]);

    // Paginated, server-searchable pickers for the Category/Item create modals.
    const wantCreateLists = !!show && !!companyId && (canCreateCategory || canCreateItem);
    const createParams = { company_id: companyId };
    const accountField = useUtilsOptions(itemCategoryApi.getUtils, 'accounts', {
        params: createParams,
enabled: wantCreateLists,
        labelKey: (a) => (a.code ? `${a.name} (${a.code})` : a.name),
searchParam: 'account_search',
    });
    const itemCategoryField = useUtilsOptions(itemApi.getUtils, 'categories', {
        params: createParams, enabled: wantCreateLists, labelKey: 'name',
    });
    const uomField = useUtilsOptions(itemApi.getUtils, 'uom', {
        params: createParams,
enabled: wantCreateLists,
        labelKey: (x) => `${x.name} (${x.symbol})`,
searchParam: 'uom_search',
    });
    const warehouseField = useUtilsOptions(itemApi.getUtils, 'warehouse', {
        params: createParams, enabled: wantCreateLists, labelKey: 'name',
    });
    const taxCodeField = useUtilsOptions(itemApi.getUtils, 'tax_codes', {
        params: createParams, enabled: wantCreateLists, labelKey: 'name',
    });

    // Prefetch the create-modal option lists when the modal opens (only if allowed).
    useEffect(() => {
        if (show && companyId && !createUtils && (canCreateCategory || canCreateItem)) {
            ensureCreateUtils().catch(() => { });
        }
    }, [show, companyId, createUtils, canCreateCategory, canCreateItem, ensureCreateUtils]);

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
        unitTouchedRef.current = false;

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

    // ── Reset form after "Save and Add Another" ─────────────────────────────────
    useEffect(() => {
        if (!show || mode !== 'create' || !resetToken) return;
        setFormData(EMPTY_FORM);
        unitTouchedRef.current = false;
        setSelectedCategory('');
        setSelectedSubCategory('');
        setSubCategories([]);
        setModalItems([]);
        setShowExceedConfirm(false);
    }, [resetToken]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (error) window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [error]);

    const set = (key, val) => {
        if (key === 'unit') unitTouchedRef.current = true;
        setFormData(f => ({ ...f, [key]: val }));
    };

    // Item's base UOM, unless the user already chose a Unit for this form.
    const autoUnit = (selectedItem, currentUnit) =>
        unitTouchedRef.current ? currentUnit : (selectedItem?.base_uom ?? currentUnit);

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

    // ── Inline create: sub-category (parent = selected category) ──────────────
    const handleCreateSubCategory = async ({ name }) => {
        const created = await itemSubcategoryApi.create({ category: selectedCategory, name });
        const data = await boqBudgetingLineApi.getUtils({ companyId, itemCategoryPk: selectedCategory });
        setSubCategories(data.item_sub_category || []);
        return String(created.id ?? created.pk);   // component emits onChange → handleSubCategoryChange
    };

    // ── Modal create: category (reuses CreateCategoryModal) ───────────────────
    const handleCreateCategory = async (payload, onCreated) => {
        setCreatingCategory(true);
        try {
            const created = await itemCategoryApi.create(payload);
            if (refreshCategories) await refreshCategories();   // reload section-level itemCategories
            onCreated(String(created.id ?? created.pk));        // component selects → handleCategoryChange
        } catch (err) {
            showToast(err.message || 'Failed to create category.', 'danger');
        } finally {
            setCreatingCategory(false);
        }
    };

    // ── Modal create: item (reuses CreateItemModal) ───────────────────────────
    const handleCreateItem = async (payload, onCreated) => {
        setCreatingItem(true);
        try {
            const created = await itemApi.create(payload);
            const data = await boqBudgetingLineApi.getUtils({
                companyId,
                itemCategoryPk: selectedCategory,
                itemSubcategoryPk: selectedSubCategory,
            });
            setModalItems(data.items || []);
            const createdId = String(created.id ?? created.pk);
            const createdItem = (data.items || []).find(i => String(i.id) === createdId) ?? created;
            setFormData(f => ({ ...f, boq_item: createdId, unit: autoUnit(createdItem, f.unit) }));
            onCreated(createdId);        // component selects → set('boq_item')
        } catch (err) {
            showToast(err.message || 'Failed to create item.', 'danger');
        } finally {
            setCreatingItem(false);
        }
    };

    const handleItemChange = (itemId) => {
        const selectedItem = modalItems.find(i => String(i.id) === String(itemId));
        setFormData(f => ({ ...f, boq_item: itemId, unit: autoUnit(selectedItem, f.unit) }));
    };

    const handleConfirmSave = () => {
        onSave({
            boq_item: formData.boq_item,
            boq_item_type: formData.boq_item_type,
            planned_quantity: Number(formData.planned_quantity),
            unit: formData.unit,
            planned_rate: Number(formData.planned_rate),
            planned_cost: Number(plannedCost),
        }, { addNew: pendingAddNew });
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
    const itemTypeOptions = useOpt(itemTypes);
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
                                        <CreatableSearchSelect
                                            options={categoryOptions}
                                            value={selectedCategory}
                                            onChange={e => handleCategoryChange(e.target.value)}
                                            name="item_category"
                                            placeholder="Select Category"
                                            label="Item Category"
                                            required
                                            disabled={submitting}
                                            showIcon={false}
                                            canCreate={canCreateCategory}
                                            createTitle="Category"
                                            addButtonTitle="Add new category"
                                            entityLabel="category"
                                            renderCreateModal={({ show: showCat, onClose, onCreated }) => (
                                                <CreateCategoryModal
                                                    show={showCat}
                                                    onHide={onClose}
                                                    company={companyId}
                                                    parentCategoryOptions={categoryOptions}
                                                    valuationMethodOptions={createUtils?.valuationMethodOptions || []}
                                                    accountOptions={accountField.options}
                                                    accountDropdown={accountField.dropdownProps}
                                                    submitting={creatingCategory}
                                                    onSubmit={payload => handleCreateCategory(payload, onCreated)}
                                                />
                                            )}
                                        />
                                    </Form.Group>
                                </Col>

                                {/* Item Sub-Category */}
                                <Col md={6} lg={4}>
                                    <Form.Group>
                                        <CreatableSearchSelect
                                            options={subCategoryOptions}
                                            value={selectedSubCategory}
                                            onChange={e => handleSubCategoryChange(e.target.value)}
                                            name="item_sub_category"
                                            placeholder={subCatLoading ? 'Loading…' : 'Select Sub-Category'}
                                            label="Item Sub-Category"
                                            required
                                            disabled={!selectedCategory || subCatLoading || submitting}
                                            showIcon={false}
                                            canCreate={canCreateSubCategory}
                                            createTitle="Sub-category"
                                            addButtonTitle="Add new sub-category"
                                            entityLabel="sub-category"
                                            fields={[{ name: 'name', label: 'Name', placeholder: 'e.g. Cement' }]}
                                            onCreate={handleCreateSubCategory}
                                        />
                                    </Form.Group>
                                </Col>

                                {/* BOQ Item */}
                                <Col md={6} lg={4}>
                                    <Form.Group>
                                        <CreatableSearchSelect
                                            options={itemOptions}
                                            value={formData.boq_item}
                                            onChange={e => handleItemChange(e.target.value)}
                                            name="boq_item"
                                            placeholder={itemsLoading ? 'Loading…' : 'Select Item'}
                                            label="Item"
                                            required
                                            disabled={!selectedSubCategory || itemsLoading || submitting}
                                            showIcon={false}
                                            canCreate={canCreateItem}
                                            createTitle="Item"
                                            addButtonTitle="Add new item"
                                            entityLabel="item"
                                            renderCreateModal={({ show: showItem, onClose, onCreated }) => (
                                                <CreateItemModal
                                                    show={showItem}
                                                    onHide={onClose}
                                                    company={companyId}
                                                    categoryOptions={itemCategoryField.options.length ? itemCategoryField.options : categoryOptions}
                                                    categoryDropdown={itemCategoryField.options.length ? itemCategoryField.dropdownProps : {}}
                                                    uomOptions={uomField.options.length ? uomField.options : unitOptions}
                                                    uomDropdown={uomField.options.length ? uomField.dropdownProps : {}}
                                                    warehouseOptions={warehouseField.options}
                                                    warehouseDropdown={warehouseField.dropdownProps}
                                                    taxCodeOptions={taxCodeField.options}
                                                    taxCodeDropdown={taxCodeField.dropdownProps}
                                                    valuationMethodOptions={createUtils?.itemValuationMethodOptions || []}
                                                    submitting={creatingItem}
                                                    initialFilters={{ category_id: selectedCategory, sub_category_id: selectedSubCategory }}
                                                    onSubmit={payload => handleCreateItem(payload, onCreated)}
                                                />
                                            )}
                                        />
                                    </Form.Group>
                                </Col>

                                {/* BOQ Item Type */}
                                <Col md={6} lg={6}>
                                    <Form.Group>
                                        <UniversalSearchableDropdown
                                            options={itemTypeOptions}
                                            value={formData.boq_item_type}
                                            onChange={e => set('boq_item_type', e.target.value)}
                                            placeholder="Select BOQ Item Type"
                                            label="BOQ Item Type"
                                            required
                                            disabled={submitting}
                                            showIcon={false}
                                        />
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
                                            label="Unit"
                                            required
                                            disabled={submitting}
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
                                            disabled={submitting}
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
                                            disabled={submitting}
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
                            <AppButton variant="primary" type="submit" onClick={() => setPendingAddNew(false)} disabled={submitting}>
                                {submitting && submittingAction === 'save'
                                    ? <><IconifyIcon icon="solar:refresh-broken" className="" />Saving…</>
                                    : <><IconifyIcon icon="solar:diskette-broken" className="" />{isEdit ? 'Save Changes' : 'Save'}</>
                                }
                            </AppButton>
                            {!isEdit && (
                                <AppButton
                                    variant="outline-primary"
                                    type="submit"
                                    onClick={() => setPendingAddNew(true)}
                                    disabled={submitting}
                                >
                                    {submitting && submittingAction === 'saveAndNew'
                                        ? <><IconifyIcon icon="solar:refresh-broken" className="" />Saving…</>
                                        : <><IconifyIcon icon="solar:diskette-broken" className="" />Save and Add Another</>
                                    }
                                </AppButton>
                            )}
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
