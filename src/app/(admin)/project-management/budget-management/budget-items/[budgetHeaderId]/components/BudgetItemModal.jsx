'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Form, Alert, Row, Col } from 'react-bootstrap';
import {
  CrudModal,
  AppModal,
  AppButton,
  ActionConfirmModal,
  RHFDropdown,
  RHFNumberInput,
  IconifyIcon,
  useDropdownSource,
  useFeaturePermissions,
  showToast,
} from '@/core';
import CreatableSearchSelect from '@/components/form/CreatableSearchSelect';
import { formatNumber } from '@/utils/numberFormatter';
import { itemCategoryApi } from '@/app/(admin)/inventory-management/item-category/utils/itemCategoryApi';
import { itemSubcategoryApi } from '@/app/(admin)/inventory-management/item-sub-category/utils/itemSubcategoryApi';
import { itemApi } from '@/app/(admin)/inventory-management/item/utils/itemApi';
import CreateCategoryModal from '@/app/(admin)/inventory-management/item-category/modals/CreateCategoryModal';
import CreateItemModal from '@/app/(admin)/inventory-management/item/modals/CreateItemModal';
import {
  budgetLineApi,
  isBudgetLineEditBlocked,
} from '../../../utils/budgetApi';
import {
  budgetItemSchema,
  BUDGET_ITEM_DEFAULT_VALUES,
  normalizeBudgetItemPayload,
} from '../../config/form.config';

const SUB_CATEGORY_CREATE_FIELDS = [
  { name: 'name', label: 'Name', placeholder: 'e.g. Cement', required: true },
];

export default function BudgetItemModal({
  show,
  mode = 'create',
  item = null,
  record = null,
  canUpdateCheck = null,
  onHide,
  onSave,
  submitting = false,
  submittingAction = null,
  resetToken = 0,
  companyId = '',
  remainingAmount = 0,
  canCreateCategory: propCanCreateCategory,
  canCreateSubCategory: propCanCreateSubCategory,
  canCreateItem: propCanCreateItem,
}) {
  const isEdit = mode === 'edit';
  const activeRecord = record || item;
  const isBlocked = isEdit && isBudgetLineEditBlocked(canUpdateCheck);
  const queryClient = useQueryClient();

  const { can: catPerm } = useFeaturePermissions(
    { featureName: 'item-category', isHrm: false },
    ['create']
  );
  const { can: subCatPerm } = useFeaturePermissions(
    { featureName: 'item-sub-category', isHrm: false },
    ['create']
  );
  const { can: itemPerm } = useFeaturePermissions(
    { featureName: 'item', isHrm: false },
    ['create']
  );

  const canCreateCategory =
    propCanCreateCategory !== undefined ? propCanCreateCategory : Boolean(catPerm?.create);
  const canCreateSubCategory =
    propCanCreateSubCategory !== undefined
      ? propCanCreateSubCategory
      : Boolean(subCatPerm?.create);
  const canCreateItem =
    propCanCreateItem !== undefined ? propCanCreateItem : Boolean(itemPerm?.create);

  const form = useForm({
    resolver: zodResolver(budgetItemSchema),
    defaultValues: BUDGET_ITEM_DEFAULT_VALUES,
  });

  const { reset, watch, setValue, control } = form;
  const unitTouchedRef = useRef(false);

  const watchedCategory = watch('item_category');
  const watchedSubCategory = watch('item_sub_category');
  const watchedItemId = watch('boq_item');
  const watchedQty = watch('planned_quantity');
  const watchedRate = watch('planned_rate');

  const [showExceedConfirm, setShowExceedConfirm] = useState(false);
  const [pendingValues, setPendingValues] = useState(null);
  const [pendingAddNew, setPendingAddNew] = useState(false);

  // Lazy-loaded options for heavy CreateCategoryModal / CreateItemModal
  const [createUtils, setCreateUtils] = useState(null);
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [creatingItem, setCreatingItem] = useState(false);

  const ensureCreateUtils = useCallback(async () => {
    if (!companyId) return null;
    const [catU, itemU] = await Promise.all([
      itemCategoryApi.getUtils(companyId),
      itemApi.getUtils(companyId),
    ]);
    const u = {
      valuationMethodOptions: Object.entries(catU?.valuation_method || {}).map(
        ([value, label]) => ({ value, label })
      ),
      accountOptions: (catU?.accounts || []).map((a) => ({
        value: String(a.id),
        label: a.code ? `${a.name} (${a.code})` : a.name,
      })),
      itemCategoryOptions: (itemU?.categories || []).map((c) => ({
        value: String(c.id),
        label: c.name,
      })),
      uomOptions: (itemU?.uom || []).map((x) => ({
        value: String(x.id),
        label: `${x.name} (${x.symbol})`,
      })),
      warehouseOptions: (itemU?.warehouses || []).map((x) => ({
        value: String(x.id),
        label: x.name,
      })),
      taxCodeOptions: (itemU?.tax_codes || []).map((x) => ({
        value: String(x.id),
        label: x.name,
      })),
      itemValuationMethodOptions: Object.entries(itemU?.valuation_method || {}).map(
        ([value, label]) => ({ value, label })
      ),
    };
    setCreateUtils(u);
    return u;
  }, [companyId]);

  useEffect(() => {
    if (show && companyId && !createUtils && (canCreateCategory || canCreateItem)) {
      ensureCreateUtils().catch(() => {});
    }
  }, [show, companyId, createUtils, canCreateCategory, canCreateItem, ensureCreateUtils]);

  // Dropdown sources backed by DROPDOWN_REGISTRY (MetadataBuilder flags)
  const categorySource = useDropdownSource('erp_budget_item_category', {
    utilsApi: budgetLineApi.getUtils,
    companyId,
    enabled: Boolean(show && companyId),
  });

  const subCategorySource = useDropdownSource('erp_budget_item_sub_category', {
    utilsApi: budgetLineApi.getUtils,
    companyId,
    dependencies: { item_category_pk: watchedCategory },
    enabled: Boolean(show && companyId && watchedCategory),
  });

  const itemSource = useDropdownSource('erp_budget_inventory_item', {
    utilsApi: budgetLineApi.getUtils,
    companyId,
    dependencies: { item_subcategory_pk: watchedSubCategory },
    enabled: Boolean(show && companyId && watchedSubCategory),
  });

  const unitSource = useDropdownSource('erp_budget_unit', {
    utilsApi: budgetLineApi.getUtils,
    companyId,
    enabled: Boolean(show && companyId && canCreateItem),
  });

  // Seed on open
  useEffect(() => {
    if (!show) {
      setShowExceedConfirm(false);
      setPendingValues(null);
      setPendingAddNew(false);
      return;
    }

    unitTouchedRef.current = false;
    setShowExceedConfirm(false);

    if (isEdit && activeRecord) {
      reset({
        item_category: activeRecord.boq_item?.category?.id
          ? String(activeRecord.boq_item.category.id)
          : '',
        item_sub_category: activeRecord.boq_item?.sub_category_detail?.id
          ? String(activeRecord.boq_item.sub_category_detail.id)
          : '',
        boq_item: activeRecord.boq_item?.id ? String(activeRecord.boq_item.id) : '',
        boq_item_type: activeRecord.boq_item_type || '',
        planned_quantity: activeRecord.planned_quantity ?? '',
        unit: activeRecord.unit?.id ? String(activeRecord.unit.id) : '',
        planned_rate: activeRecord.planned_rate ?? '',
      });
    } else {
      reset(BUDGET_ITEM_DEFAULT_VALUES);
    }
  }, [show, isEdit, activeRecord, reset]);

  // Reset after "Save and Add Another"
  useEffect(() => {
    if (!show || isEdit || !resetToken) return;
    reset(BUDGET_ITEM_DEFAULT_VALUES);
    unitTouchedRef.current = false;
    setShowExceedConfirm(false);
    setPendingValues(null);
    setPendingAddNew(false);
  }, [resetToken]); // eslint-disable-line react-hooks/exhaustive-deps

  const plannedCost = useMemo(() => {
    const qty = Number(watchedQty) || 0;
    const rate = Number(watchedRate) || 0;
    return Number((qty * rate).toFixed(3));
  }, [watchedQty, watchedRate]);

  const limitInfo = useMemo(() => {
    const currentItemCost = isEdit ? Number(activeRecord?.planned_cost || 0) : 0;
    const limit = (Number(remainingAmount) || 0) + currentItemCost;
    const diff = plannedCost - limit;
    return {
      exceeds: plannedCost > limit,
      exceedText:
        diff > 0
          ? formatNumber(diff, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
          : '0.000',
    };
  }, [plannedCost, remainingAmount, isEdit, activeRecord]);

  const applyAutoUnit = useCallback(
    (selectedItemRaw) => {
      if (!unitTouchedRef.current && selectedItemRaw?.base_uom) {
        setValue('unit', String(selectedItemRaw.base_uom), { shouldValidate: true });
      }
    },
    [setValue]
  );

  const handleCreateCategory = async (payload, onCreated) => {
    setCreatingCategory(true);
    try {
      const created = await itemCategoryApi.create(payload);
      await queryClient.invalidateQueries({ queryKey: ['dropdown'] });
      onCreated(String(created?.id ?? created?.pk ?? ''));
    } catch (err) {
      showToast(err?.message || 'Failed to create category.', 'danger');
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleCreateSubCategory = async ({ name }) => {
    const created = await itemSubcategoryApi.create({ category: watchedCategory, name });
    await queryClient.invalidateQueries({ queryKey: ['dropdown'] });
    return String(created?.id ?? created?.pk ?? '');
  };

  const handleCreateItem = async (payload, onCreated) => {
    setCreatingItem(true);
    try {
      const created = await itemApi.create(payload);
      await queryClient.invalidateQueries({ queryKey: ['dropdown'] });
      const createdId = String(created?.id ?? created?.pk ?? '');
      applyAutoUnit(created);
      onCreated(createdId);
    } catch (err) {
      showToast(err?.message || 'Failed to create item.', 'danger');
    } finally {
      setCreatingItem(false);
    }
  };

  const executeSave = (values) => {
    onSave?.(normalizeBudgetItemPayload(values), { addNew: pendingAddNew, form });
    setShowExceedConfirm(false);
    setPendingValues(null);
  };

  const handleFormSubmit = (values) => {
    if (limitInfo.exceeds) {
      setPendingValues(values);
      setShowExceedConfirm(true);
    } else {
      executeSave(values);
    }
  };

  if (isBlocked) {
    return (
      <AppModal
        show={show}
        onHide={onHide}
        title="Edit Budget Item"
        size="md"
        showSubmit={false}
        cancelLabel="Close"
      >
        <Alert variant="warning" className="mb-0">
          <IconifyIcon icon="solar:lock-broken" className="me-2" />
          {canUpdateCheck?.message || 'This budget item cannot be edited at this time.'}
        </Alert>
      </AppModal>
    );
  }

  const selectedItemLabel =
    itemSource.options.find((o) => String(o.value) === String(watchedItemId))?.label ||
    activeRecord?.boq_item?.name;

  return (
    <>
      <CrudModal
        show={show}
        onHide={onHide}
        title={isEdit ? 'Edit Budget Item' : 'Add Budget Item'}
        icon={isEdit ? 'solar:pen-2-broken' : 'solar:add-circle-broken'}
        size="lg"
        form={form}
        onSubmit={handleFormSubmit}
        submitting={submitting}
        showSubmit={false}
        backdrop={showExceedConfirm ? false : 'static'}
        dialogClassName={showExceedConfirm ? 'd-none' : ''}
        extraRight={
          <>
            <AppButton
              variant="primary"
              type="submit"
              onClick={() => setPendingAddNew(false)}
              disabled={submitting}
              loading={submitting && submittingAction === 'save'}
              icon="solar:diskette-broken"
            >
              {isEdit ? 'Save Changes' : 'Save'}
            </AppButton>
            {!isEdit && (
              <AppButton
                variant="outline-primary"
                type="submit"
                onClick={() => setPendingAddNew(true)}
                disabled={submitting}
                loading={submitting && submittingAction === 'saveAndNew'}
                icon="solar:diskette-broken"
              >
                Save and Add Another
              </AppButton>
            )}
          </>
        }
      >
        <Row className="g-3">
          {/* Item Category (with inline modal create) */}
          <Col md={6} lg={4}>
            <Controller
              name="item_category"
              control={control}
              render={({ field }) => (
                <CreatableSearchSelect
                  options={categorySource.options}
                  fetchOptions={categorySource.fetchOptions}
                  hasMore={categorySource.hasMore}
                  nextUrl={categorySource.nextUrl}
                  loading={categorySource.isLoading}
                  value={field.value ?? ''}
                  onChange={(e) => {
                    const val = e?.target ? e.target.value : e;
                    field.onChange(val);
                    setValue('item_sub_category', '', { shouldValidate: false });
                    setValue('boq_item', '', { shouldValidate: false });
                  }}
                  name="item_category"
                  placeholder="Select Category"
                  label="Item Category"
                  disabled={submitting}
                  canCreate={canCreateCategory}
                  createTitle="Category"
                  addButtonTitle="Add new category"
                  entityLabel="category"
                  renderCreateModal={({ show: showCat, onClose, onCreated }) => (
                    <CreateCategoryModal
                      show={showCat}
                      onHide={onClose}
                      company={companyId}
                      parentCategoryOptions={categorySource.options}
                      valuationMethodOptions={createUtils?.valuationMethodOptions || []}
                      accountOptions={createUtils?.accountOptions || []}
                      submitting={creatingCategory}
                      onSubmit={(payload) => handleCreateCategory(payload, onCreated)}
                    />
                  )}
                />
              )}
            />
          </Col>

          {/* Item Sub-Category (with inline quick-create) */}
          <Col md={6} lg={4}>
            <Controller
              name="item_sub_category"
              control={control}
              render={({ field }) => (
                <CreatableSearchSelect
                  options={subCategorySource.options}
                  fetchOptions={subCategorySource.fetchOptions}
                  hasMore={subCategorySource.hasMore}
                  nextUrl={subCategorySource.nextUrl}
                  loading={subCategorySource.isLoading}
                  value={field.value ?? ''}
                  onChange={(e) => {
                    const val = e?.target ? e.target.value : e;
                    field.onChange(val);
                    setValue('boq_item', '', { shouldValidate: false });
                  }}
                  name="item_sub_category"
                  placeholder="Select Sub-Category"
                  label="Item Sub-Category"
                  disabled={!watchedCategory || submitting}
                  canCreate={canCreateSubCategory}
                  createTitle="Sub-category"
                  addButtonTitle="Add new sub-category"
                  entityLabel="sub-category"
                  fields={SUB_CATEGORY_CREATE_FIELDS}
                  onCreate={handleCreateSubCategory}
                />
              )}
            />
          </Col>

          {/* Inventory Item (with inline modal create) */}
          <Col md={6} lg={4}>
            <Controller
              name="boq_item"
              control={control}
              render={({ field, fieldState: { error } }) => (
                <Form.Group>
                  <CreatableSearchSelect
                    options={itemSource.options}
                    fetchOptions={itemSource.fetchOptions}
                    hasMore={itemSource.hasMore}
                    nextUrl={itemSource.nextUrl}
                    loading={itemSource.isLoading}
                    value={field.value ?? ''}
                    onChange={(e) => {
                      const val = e?.target ? e.target.value : e;
                      field.onChange(val);
                      const matched = itemSource.options.find(
                        (o) => String(o.value) === String(val)
                      );
                      applyAutoUnit(matched?.raw);
                    }}
                    name="boq_item"
                    placeholder="Select Item"
                    label="Item"
                    required
                    disabled={!watchedSubCategory || submitting}
                    canCreate={canCreateItem}
                    createTitle="Item"
                    addButtonTitle="Add new item"
                    entityLabel="item"
                    renderCreateModal={({ show: showItem, onClose, onCreated }) => (
                      <CreateItemModal
                        show={showItem}
                        onHide={onClose}
                        company={companyId}
                        categoryOptions={
                          createUtils?.itemCategoryOptions || categorySource.options
                        }
                        uomOptions={createUtils?.uomOptions || unitSource.options}
                        warehouseOptions={createUtils?.warehouseOptions || []}
                        taxCodeOptions={createUtils?.taxCodeOptions || []}
                        valuationMethodOptions={
                          createUtils?.itemValuationMethodOptions || []
                        }
                        submitting={creatingItem}
                        initialFilters={{
                          category_id: watchedCategory,
                          sub_category_id: watchedSubCategory,
                        }}
                        onSubmit={(payload) => handleCreateItem(payload, onCreated)}
                      />
                    )}
                  />
                  {error?.message && (
                    <div className="text-danger small mt-1">{error.message}</div>
                  )}
                </Form.Group>
              )}
            />
          </Col>

          {/* BOQ Item Type */}
          <Col md={6}>
            <RHFDropdown
              name="boq_item_type"
              type="erp_budget_item_type"
              label="BOQ Item Type"
              required
              utilsApi={budgetLineApi.getUtils}
              disabled={submitting}
            />
          </Col>

          {/* Unit */}
          <Col md={6}>
            <RHFDropdown
              name="unit"
              type="erp_budget_unit"
              label="Unit"
              required
              utilsApi={budgetLineApi.getUtils}
              companyId={companyId}
              disabled={submitting}
              onValueChange={() => {
                unitTouchedRef.current = true;
              }}
            />
          </Col>

          {/* Planned Quantity */}
          <Col md={4}>
            <RHFNumberInput
              name="planned_quantity"
              label="Planned Quantity"
              required
              min={0}
              step="any"
              placeholder="0.000"
              disabled={submitting}
            />
          </Col>

          {/* Planned Rate */}
          <Col md={4}>
            <RHFNumberInput
              name="planned_rate"
              label="Planned Rate"
              required
              min={0}
              step="any"
              placeholder="0.000"
              disabled={submitting}
            />
          </Col>

          {/* Planned Cost (Read-only) */}
          <Col md={4}>
            <Form.Group>
              <Form.Label>Planned Cost</Form.Label>
              <Form.Control
                type="text"
                value={formatNumber(plannedCost, {
                  minimumFractionDigits: 3,
                  maximumFractionDigits: 3,
                })}
                readOnly
                tabIndex={-1}
                className="bg-light fw-semibold"
              />
            </Form.Group>
          </Col>
        </Row>
      </CrudModal>

      <ActionConfirmModal
        show={showExceedConfirm}
        onHide={() => setShowExceedConfirm(false)}
        onConfirm={() => pendingValues && executeSave(pendingValues)}
        title="Over Budget Warning"
        confirmLabel="Save Anyway"
        variant="danger"
        message={`This item exceeds the remaining BOQ Estimated Cost by ${limitInfo.exceedText}${selectedItemLabel ? ` (${selectedItemLabel})` : ''}. Are you sure you want to continue?`}
      />
    </>
  );
}
