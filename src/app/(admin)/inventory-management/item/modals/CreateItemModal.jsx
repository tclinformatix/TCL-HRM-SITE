'use client';

import { useEffect, useState } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import {
  CrudModal,
  FEATURE_KEYS,
  IconifyIcon,
  RHFCompanyField,
  RHFDropdown,
  RHFNumberInput,
  RHFSwitch,
  RHFTextInput,
  RHFTextarea,
  showToast,
  useDropdownSource,
  useFeaturePermissions,
} from '@/core';
import CreatableSearchSelect from '@/components/form/CreatableSearchSelect';
import { itemCategoryApi } from '../../item-category/utils/itemCategoryApi';
import { itemSubcategoryApi } from '../../item-sub-category/utils/itemSubcategoryApi';
import CreateCategoryModal from '../../item-category/modals/CreateCategoryModal';
import { itemApi } from '../utils/itemApi';
import {
  itemCreateSchema,
  itemEditSchema,
  getDefaultItemValues,
  normalizeItemPayload,
} from '../config/form.config';

export default function CreateItemModal({
  show,
  onHide,
  record = null,
  company = '',
  companyId = '',
  initialFilters = {},
  onSubmit,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(record?.id);
  const resolvedCompanyId = companyId || company || '';
  const queryClient = useQueryClient();

  const { can: categoryPerm } = useFeaturePermissions(FEATURE_KEYS.ITEM_CATEGORY, ['create']);
  const { can: subCategoryPerm } = useFeaturePermissions(FEATURE_KEYS.ITEM_SUB_CATEGORY, ['create']);

  const [creatingCategory, setCreatingCategory] = useState(false);

  const form = useForm({
    resolver: zodResolver(isEdit ? itemEditSchema : itemCreateSchema),
    defaultValues: getDefaultItemValues(record, resolvedCompanyId, initialFilters),
  });

  const { control, watch, setValue, formState: { errors } } = form;

  const watchedCompany = watch('company');
  const watchedCategory = watch('category');
  const watchedStock = watch('is_stock_item');
  const watchedService = watch('is_service');
  const watchedProducible = watch('is_producible');
  const watchedTool = watch('is_tool');
  const watchedConsumable = watch('is_consumable');

  const activeCompanyId = watchedCompany || resolvedCompanyId;

  useEffect(() => {
    if (show) {
      form.reset(getDefaultItemValues(record, resolvedCompanyId, initialFilters));
    }
  }, [show, record, resolvedCompanyId, initialFilters, form]);

  const categorySource = useDropdownSource('erp_inv_item_category', {
    utilsApi: itemApi.getUtils,
    companyId: activeCompanyId,
    enabled: Boolean(show && activeCompanyId),
  });

  const subCategorySource = useDropdownSource('erp_inv_item_sub_category', {
    utilsApi: itemApi.getUtils,
    companyId: activeCompanyId,
    dependencies: { category_id: watchedCategory },
    enabled: Boolean(show && activeCompanyId && watchedCategory),
  });

  const hasTypeFlag = Boolean(
    watchedStock || watchedService || watchedProducible || watchedTool || watchedConsumable
  );

  const handleItemTypeRadio = (type) => {
    setValue('is_stock_item', type === 'stock', { shouldValidate: true, shouldDirty: true });
    setValue('is_service', type === 'service', { shouldValidate: true, shouldDirty: true });
  };

  const handleCategoryCreated = async (payload, onCreated) => {
    setCreatingCategory(true);
    try {
      const created = await itemCategoryApi.create(payload);
      const createdId = created?.id ?? created?.pk;
      if (createdId !== undefined && createdId !== null) {
        const idStr = String(createdId);
        await queryClient.invalidateQueries({ queryKey: ['dropdown'] });
        setValue('category', idStr, { shouldValidate: true, shouldDirty: true });
        setValue('sub_category', '', { shouldValidate: false, shouldDirty: true });
        onCreated?.(idStr);
        showToast('Item category created successfully.', 'success');
      }
    } catch (err) {
      showToast(err?.message || 'Failed to create item category.', 'danger');
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleSubCategoryCreated = async ({ name }) => {
    if (!watchedCategory) {
      throw new Error('Select a category first.');
    }
    const created = await itemSubcategoryApi.create({
      category: Number(watchedCategory) || watchedCategory,
      name: String(name || '').trim(),
    });
    const createdId = created?.id ?? created?.pk;
    if (createdId === undefined || createdId === null) {
      throw new Error('Failed to create item subcategory.');
    }
    const idStr = String(createdId);
    await queryClient.invalidateQueries({ queryKey: ['dropdown'] });
    setValue('sub_category', idStr, { shouldValidate: true, shouldDirty: true });
    showToast('Item subcategory created successfully.', 'success');
    return idStr;
  };

  const handleValidSubmit = (values) => {
    const payload = normalizeItemPayload(values, { isEdit });
    onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Item' : 'Create Item'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:box-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Item'}
      size="lg"
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={12}>
          <h6 className="text-primary border-bottom pb-1 mb-0">Core Information</h6>
        </Col>

        {isEdit ? (
          <RHFCompanyField
            name="company"
            col={12}
            isEdit={true}
            record={record}
            companyName={record?.company_name || record?.company?.company_name}
            utilsApi={itemApi.getUtils}
          />
        ) : (
          <RHFCompanyField
            name="company"
            col={12}
            utilsApi={itemApi.getUtils}
            required
            disabled={submitting}
            resetFieldsOnChange={[
              'category',
              'sub_category',
              'base_uom',
              'purchase_uom',
              'sale_uom',
              'weight_uom',
              'default_warehouse',
              'default_tax_code',
            ]}
          />
        )}

        {/* Category (Creatable) */}
        <Col lg={6}>
          <Controller
            name="category"
            control={control}
            render={({ field, fieldState: { error } }) => (
              <Form.Group>
                <CreatableSearchSelect
                  label="Category"
                  required={!isEdit}
                  name="category"
                  options={categorySource.options}
                  fetchOptions={categorySource.fetchOptions}
                  hasMore={categorySource.hasMore}
                  nextUrl={categorySource.nextUrl}
                  loading={categorySource.isLoading}
                  value={field.value || ''}
                  onChange={(e) => {
                    const val = e?.target ? e.target.value : e;
                    field.onChange(val);
                    setValue('sub_category', '', { shouldValidate: false, shouldDirty: true });
                  }}
                  disabled={submitting || !activeCompanyId}
                  placeholder="Select category…"
                  showIcon={false}
                  canCreate={Boolean(categoryPerm?.create && activeCompanyId)}
                  createTitle="New Item Category"
                  addButtonTitle="Create category"
                  entityLabel="category"
                  renderCreateModal={({ show: showCategory, onClose, onCreated }) => (
                    <CreateCategoryModal
                      show={showCategory}
                      onHide={onClose}
                      companyId={activeCompanyId}
                      submitting={creatingCategory}
                      onSubmit={(payload) => handleCategoryCreated(payload, onCreated)}
                    />
                  )}
                />
                {error?.message && <div className="text-danger small mt-1">{error.message}</div>}
              </Form.Group>
            )}
          />
        </Col>

        {/* Sub-Category (Creatable) */}
        <Col lg={6}>
          <Controller
            name="sub_category"
            control={control}
            render={({ field, fieldState: { error } }) => (
              <Form.Group>
                <CreatableSearchSelect
                  label="Sub-Category"
                  required
                  name="sub_category"
                  options={subCategorySource.options}
                  fetchOptions={subCategorySource.fetchOptions}
                  hasMore={subCategorySource.hasMore}
                  nextUrl={subCategorySource.nextUrl}
                  loading={subCategorySource.isLoading}
                  value={field.value || ''}
                  onChange={(e) => {
                    const val = e?.target ? e.target.value : e;
                    field.onChange(val);
                  }}
                  disabled={submitting || !activeCompanyId || !watchedCategory}
                  placeholder="Select sub-category…"
                  showIcon={false}
                  canCreate={Boolean(subCategoryPerm?.create && watchedCategory)}
                  createTitle="New Item Subcategory"
                  addButtonTitle="Create subcategory"
                  entityLabel="subcategory"
                  fields={[
                    { name: 'name', label: 'Name', placeholder: 'e.g. Raw Materials', required: true },
                  ]}
                  onCreate={handleSubCategoryCreated}
                />
                {error?.message && <div className="text-danger small mt-1">{error.message}</div>}
              </Form.Group>
            )}
          />
        </Col>

        <Col md={12}>
          <RHFTextInput
            control={control}
            name="name"
            label="Item Name"
            required
            placeholder="e.g. 10mm Steel Rod"
            disabled={submitting}
          />
        </Col>

        <Col lg={4}>
          <RHFDropdown
            name="base_uom"
            type="erp_inv_uom"
            label="Base UOM"
            required
            utilsApi={itemApi.getUtils}
            companyId={activeCompanyId}
            disabled={submitting || !activeCompanyId}
            onValueChange={(val) => {
              if (val && !form.getValues('purchase_uom')) {
                setValue('purchase_uom', val, { shouldValidate: true });
              }
              if (val && !form.getValues('sale_uom')) {
                setValue('sale_uom', val, { shouldValidate: true });
              }
            }}
          />
        </Col>

        <Col lg={4}>
          <RHFDropdown
            name="purchase_uom"
            type="erp_inv_uom"
            label="Purchase UOM"
            required
            utilsApi={itemApi.getUtils}
            companyId={activeCompanyId}
            disabled={submitting || !activeCompanyId}
          />
        </Col>

        <Col lg={4}>
          <RHFDropdown
            name="sale_uom"
            type="erp_inv_uom"
            label="Sale UOM"
            required
            utilsApi={itemApi.getUtils}
            companyId={activeCompanyId}
            disabled={submitting || !activeCompanyId}
          />
        </Col>

        <Col lg={4}>
          <RHFDropdown
            name="valuation_method_override"
            type="erp_inv_valuation_method"
            label="Valuation Method Override"
            placeholder="System Default"
            utilsApi={itemApi.getUtils}
            disabled={submitting}
          />
        </Col>

        <Col lg={4}>
          <RHFDropdown
            name="default_warehouse"
            type="erp_inv_warehouse"
            label="Default Warehouse"
            placeholder="Select warehouse…"
            utilsApi={itemApi.getUtils}
            companyId={activeCompanyId}
            disabled={submitting || !activeCompanyId}
          />
        </Col>

        <Col lg={4} className="d-flex align-items-end pb-1">
          <RHFSwitch
            control={control}
            name="is_consumable"
            label="Consumable"
            disabled={submitting}
          />
        </Col>

        {/* Type Flags */}
        <Col lg={7} className="mt-3">
          <h6 className="text-primary border-bottom pb-1">
            Type Flags <span className="text-danger">*</span>
          </h6>
          <div className={`rounded-3 p-3 mt-2 border ${hasTypeFlag ? 'bg-light' : 'bg-danger-subtle'}`}>
            <div className="d-flex flex-wrap align-items-start gap-5">
              <div className="d-flex flex-column gap-2" role="radiogroup" aria-label="Item type">
                <Form.Check
                  type="radio"
                  name="item-modal-type"
                  id="item-modal-is-stock-item"
                  label="Stock Item"
                  className="mb-0"
                  checked={Boolean(watchedStock)}
                  readOnly
                  onClick={() => handleItemTypeRadio(watchedStock ? null : 'stock')}
                  disabled={submitting}
                />
                <Form.Check
                  type="radio"
                  name="item-modal-type"
                  id="item-modal-is-service"
                  label="Service"
                  className="mb-0"
                  checked={Boolean(watchedService)}
                  readOnly
                  onClick={() => handleItemTypeRadio(watchedService ? null : 'service')}
                  disabled={submitting}
                />
              </div>
              <div className="d-flex flex-column gap-2">
                <Controller
                  name="is_producible"
                  control={control}
                  render={({ field }) => (
                    <Form.Check
                      type="checkbox"
                      id="item-modal-is-producible"
                      label="Producible"
                      className="mb-0"
                      checked={Boolean(field.value)}
                      onChange={(e) => field.onChange(e.target.checked)}
                      disabled={submitting}
                    />
                  )}
                />
                <Controller
                  name="is_tool"
                  control={control}
                  render={({ field }) => (
                    <Form.Check
                      type="checkbox"
                      id="item-modal-is-tool"
                      label="Tool"
                      className="mb-0"
                      checked={Boolean(field.value)}
                      onChange={(e) => field.onChange(e.target.checked)}
                      disabled={submitting}
                    />
                  )}
                />
              </div>
            </div>

            {(!hasTypeFlag || errors.is_stock_item?.message) && (
              <div className="d-flex align-items-center gap-2 text-danger small fw-semibold mt-2">
                <IconifyIcon icon="solar:danger-triangle-broken" className="fs-16 flex-shrink-0" />
                <span>
                  {errors.is_stock_item?.message ||
                    'Choose at least one type flag before saving the item.'}
                </span>
              </div>
            )}
          </div>
        </Col>

        {/* Tracking */}
        <Col lg={5} className="mt-3">
          <h6 className="text-primary border-bottom pb-1">Tracking &amp; Status</h6>
          <div className="bg-light border rounded-3 p-3 mt-2 d-flex flex-column gap-2">
            <Controller
              name="is_batch_tracked"
              control={control}
              render={({ field }) => (
                <Form.Check
                  type="checkbox"
                  id="item-modal-is-batch-tracked"
                  label="Is Batch Tracked"
                  checked={Boolean(field.value)}
                  onChange={(e) => field.onChange(e.target.checked)}
                  disabled={submitting}
                />
              )}
            />
            <Controller
              name="is_serial_tracked"
              control={control}
              render={({ field }) => (
                <Form.Check
                  type="checkbox"
                  id="item-modal-is-serial-tracked"
                  label="Is Serial Tracked"
                  checked={Boolean(field.value)}
                  onChange={(e) => field.onChange(e.target.checked)}
                  disabled={submitting}
                />
              )}
            />
            {isEdit && (
              <RHFSwitch
                control={control}
                name="is_active"
                label="Is Active"
                disabled={submitting}
              />
            )}
          </div>
        </Col>

        {/* Stock Control & Tax */}
        <Col md={12} className="mt-3">
          <h6 className="text-primary border-bottom pb-1 mb-0">Stock Control &amp; Tax</h6>
        </Col>

        <Col lg={4}>
          <RHFNumberInput
            control={control}
            name="min_stock_level"
            label="Min Stock Level"
            min={0}
            step="0.001"
            placeholder="0.000"
            disabled={submitting}
          />
        </Col>

        <Col lg={4}>
          <RHFNumberInput
            control={control}
            name="reorder_qty"
            label="Reorder Quantity"
            min={0}
            step="0.001"
            placeholder="0.000"
            disabled={submitting}
          />
        </Col>

        <Col lg={4}>
          <RHFDropdown
            name="default_tax_code"
            type="erp_inv_tax_code"
            label="Default Tax Code"
            placeholder="Select tax code…"
            utilsApi={itemApi.getUtils}
            companyId={activeCompanyId}
            disabled={submitting || !activeCompanyId}
          />
        </Col>

        {/* Rich Catalogue */}
        <Col md={12} className="mt-3">
          <h6 className="text-primary border-bottom pb-1 mb-0">Rich Catalogue (Optional)</h6>
        </Col>

        <Col lg={4}>
          <RHFTextInput
            control={control}
            name="brand"
            label="Brand"
            placeholder="e.g. Samsung"
            disabled={submitting}
          />
        </Col>

        <Col lg={4}>
          <RHFTextInput
            control={control}
            name="manufacturer"
            label="Manufacturer"
            placeholder="e.g. Samsung Electronics"
            disabled={submitting}
          />
        </Col>

        <Col lg={4}>
          <RHFTextInput
            control={control}
            name="barcode"
            label="Barcode"
            placeholder="e.g. 880608…"
            disabled={submitting}
          />
        </Col>

        <Col lg={4}>
          <RHFNumberInput
            control={control}
            name="weight"
            label="Weight"
            min={0}
            step="0.001"
            placeholder="e.g. 1.500"
            disabled={submitting}
          />
        </Col>

        <Col lg={4}>
          <RHFDropdown
            name="weight_uom"
            type="erp_inv_uom"
            label="Weight UOM"
            placeholder="Select weight UOM…"
            utilsApi={itemApi.getUtils}
            companyId={activeCompanyId}
            disabled={submitting || !activeCompanyId}
          />
        </Col>

        <Col lg={4}>
          <RHFTextInput
            control={control}
            name="hs_code"
            label="HS Code"
            placeholder="e.g. 84714900"
            disabled={submitting}
          />
        </Col>

        <Col lg={4}>
          <RHFNumberInput
            control={control}
            name="length"
            label="Length"
            min={0}
            step="0.001"
            placeholder="e.g. 10.000"
            disabled={submitting}
          />
        </Col>

        <Col lg={4}>
          <RHFNumberInput
            control={control}
            name="width"
            label="Width"
            min={0}
            step="0.001"
            placeholder="e.g. 5.000"
            disabled={submitting}
          />
        </Col>

        <Col lg={4}>
          <RHFNumberInput
            control={control}
            name="height"
            label="Height"
            min={0}
            step="0.001"
            placeholder="e.g. 3.000"
            disabled={submitting}
          />
        </Col>

        <Col lg={12}>
          <RHFTextInput
            control={control}
            name="image_url"
            label="Image URL"
            type="url"
            placeholder="e.g. https://example.com/image.jpg"
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFTextarea
            control={control}
            name="description"
            label="Description"
            rows={2}
            placeholder="Enter item description…"
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFTextarea
            control={control}
            name="specification"
            label="Specification"
            rows={2}
            placeholder="Enter item specifications…"
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
