'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Row, Col, Form, Alert } from 'react-bootstrap';
import {
  CrudModal,
  AppModal,
  RHFDropdown,
  RHFNumberInput,
  IconifyIcon,
  useDropdownSource,
} from '@/core';
import { formatNumber } from '@/utils/numberFormatter';
import {
  budgetLineApi,
  isBudgetLineEditBlocked,
} from '../../utils/budgetApi';
import {
  budgetItemSchema,
  budgetItemAllCreateSchema,
  BUDGET_ITEM_ALL_DEFAULT_VALUES,
  normalizeBudgetItemPayload,
} from '../config/form.config';

export default function BudgetItemAllModal({
  show,
  mode = 'create',
  item = null,
  record = null,
  canUpdateCheck = null,
  onHide,
  onSave,
  onSubmit,
  submitting = false,
  companyId = '',
  company = '',
  initialProjectCode = '',
  initialBoqHeaderPk = '',
  initialBoqItemPk = '',
  initialBudgetHeaderPk = '',
  initialVersionPk = '',
  guideId,
}) {
  const isEdit = mode === 'edit';
  const activeRecord = record || item;
  const activeCompany = companyId || company || '';
  const isBlocked = isEdit && isBudgetLineEditBlocked(canUpdateCheck);

  const form = useForm({
    resolver: zodResolver(isEdit ? budgetItemSchema : budgetItemAllCreateSchema),
    defaultValues: BUDGET_ITEM_ALL_DEFAULT_VALUES,
  });

  const { reset, watch, setValue } = form;
  const unitTouchedRef = useRef(false);

  const watchedProject = watch('project_code');
  const watchedBoqHeader = watch('boq_header_pk');
  const watchedBoqItem = watch('boq_header_line_item_pk');
  const watchedBudgetHeader = watch('boq_budgeting_header_id');
  const watchedVersion = watch('version_id');
  const watchedCategory = watch('item_category');
  const watchedSubCategory = watch('item_sub_category');
  const watchedQty = watch('planned_quantity');
  const watchedRate = watch('planned_rate');

  // Auto-select latest version when budget header changes in create mode
  const versionSource = useDropdownSource('erp_budget_line_version', {
    utilsApi: budgetLineApi.getUtils,
    companyId: activeCompany,
    dependencies: { boq_budgeting_header_id: watchedBudgetHeader },
    enabled: Boolean(show && !isEdit && activeCompany && watchedBudgetHeader),
  });

  useEffect(() => {
    if (!show || isEdit || !watchedBudgetHeader || watchedVersion) return;
    const opts = versionSource.options || [];
    if (opts.length > 0) {
      const latest = opts.reduce((best, cur) => {
        const curNo = cur?.raw?.version_no ?? 0;
        const bestNo = best?.raw?.version_no ?? 0;
        return curNo > bestNo ? cur : best;
      }, opts[0]);
      if (latest?.value) {
        setValue('version_id', String(latest.value), { shouldValidate: false });
      }
    }
  }, [show, isEdit, watchedBudgetHeader, watchedVersion, versionSource.options, setValue]);

  useEffect(() => {
    if (!show) return;
    unitTouchedRef.current = false;

    if (isEdit && activeRecord) {
      reset({
        ...BUDGET_ITEM_ALL_DEFAULT_VALUES,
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
      reset({
        ...BUDGET_ITEM_ALL_DEFAULT_VALUES,
        project_code: initialProjectCode || '',
        boq_header_pk: initialBoqHeaderPk ? String(initialBoqHeaderPk) : '',
        boq_header_line_item_pk: initialBoqItemPk ? String(initialBoqItemPk) : '',
        boq_budgeting_header_id: initialBudgetHeaderPk ? String(initialBudgetHeaderPk) : '',
        version_id: initialVersionPk ? String(initialVersionPk) : '',
      });
    }
  }, [
    show,
    isEdit,
    activeRecord,
    initialProjectCode,
    initialBoqHeaderPk,
    initialBoqItemPk,
    initialBudgetHeaderPk,
    initialVersionPk,
    reset,
  ]);

  const plannedCostText = useMemo(() => {
    const qty = Number(watchedQty) || 0;
    const rate = Number(watchedRate) || 0;
    return formatNumber(qty * rate, {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    });
  }, [watchedQty, watchedRate]);

  const handleInventoryItemChange = (_val, opt) => {
    if (!unitTouchedRef.current && opt?.raw?.base_uom) {
      setValue('unit', String(opt.raw.base_uom), { shouldValidate: true });
    }
  };

  const handleFormSubmit = (values) => {
    const payload = normalizeBudgetItemPayload(values);
    const submitFn = onSave || onSubmit;
    return submitFn?.(
      payload,
      {
        budgetHeaderPk: values.boq_budgeting_header_id,
        versionPk: values.version_id,
        form,
      }
    );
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

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Budget Item' : 'Add Budget Item'}
      icon={isEdit ? 'solar:pen-2-broken' : 'solar:add-circle-broken'}
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Add Budget Item'}
      guideId={guideId}
    >
      {/* Target Budget Context (Create mode only) */}
      {!isEdit && (
        <div className="border rounded p-3 mb-3 bg-light bg-opacity-50">
          <div className="fw-semibold fs-13 text-primary mb-2 d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:folder-with-files-broken" />
            Target Budget Context
          </div>
          <Row className="g-3">
            <Col md={6}>
              <RHFDropdown
                name="project_code"
                type="erp_pm_projects_paged"
                label="Project"
                required
                utilsApi={budgetLineApi.getUtils}
                companyId={activeCompany}
                resetFieldsOnChange={[
                  'boq_header_pk',
                  'boq_header_line_item_pk',
                  'boq_budgeting_header_id',
                  'version_id',
                ]}
              />
            </Col>
            <Col md={6}>
              <RHFDropdown
                name="boq_header_pk"
                type="erp_budget_line_boq_header"
                label="BOQ Header"
                required
                utilsApi={budgetLineApi.getUtils}
                companyId={activeCompany}
                dependencies={{ project_code: watchedProject }}
                disabled={!watchedProject}
                disabledPlaceholder="Select project first"
                resetFieldsOnChange={[
                  'boq_header_line_item_pk',
                  'boq_budgeting_header_id',
                  'version_id',
                ]}
              />
            </Col>
            <Col md={4}>
              <RHFDropdown
                name="boq_header_line_item_pk"
                type="erp_budget_line_boq_item"
                label="BOQ Item"
                required
                utilsApi={budgetLineApi.getUtils}
                companyId={activeCompany}
                dependencies={{ boq_header_pk: watchedBoqHeader }}
                disabled={!watchedBoqHeader}
                disabledPlaceholder="Select BOQ header first"
                resetFieldsOnChange={['boq_budgeting_header_id', 'version_id']}
              />
            </Col>
            <Col md={4}>
              <RHFDropdown
                name="boq_budgeting_header_id"
                type="erp_budget_line_header"
                label="Budget Header"
                required
                utilsApi={budgetLineApi.getUtils}
                companyId={activeCompany}
                dependencies={{ boq_header_line_item_pk: watchedBoqItem }}
                disabled={!watchedBoqItem}
                disabledPlaceholder="Select BOQ item first"
                resetFieldsOnChange={['version_id']}
              />
            </Col>
            <Col md={4}>
              <RHFDropdown
                name="version_id"
                type="erp_budget_line_version"
                label="Version"
                utilsApi={budgetLineApi.getUtils}
                companyId={activeCompany}
                dependencies={{ boq_budgeting_header_id: watchedBudgetHeader }}
                disabled={!watchedBudgetHeader}
                disabledPlaceholder="Select budget header first"
              />
            </Col>
          </Row>
        </div>
      )}

      {/* Item Details */}
      <Row className="g-3">
        <Col md={6}>
          <RHFDropdown
            name="boq_item_type"
            type="erp_budget_item_type"
            label="Item Type"
            required
            utilsApi={budgetLineApi.getUtils}
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="item_category"
            type="erp_budget_item_category"
            label="Category"
            utilsApi={budgetLineApi.getUtils}
            companyId={activeCompany}
            resetFieldsOnChange={['item_sub_category', 'boq_item']}
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="item_sub_category"
            type="erp_budget_item_sub_category"
            label="Sub-Category"
            utilsApi={budgetLineApi.getUtils}
            companyId={activeCompany}
            dependencies={{ item_category_pk: watchedCategory }}
            disabled={!watchedCategory}
            disabledPlaceholder="Select category first"
            resetFieldsOnChange={['boq_item']}
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="boq_item"
            type="erp_budget_inventory_item"
            label="Item"
            required
            utilsApi={budgetLineApi.getUtils}
            companyId={activeCompany}
            dependencies={{ item_subcategory_pk: watchedSubCategory }}
            disabled={!watchedSubCategory}
            disabledPlaceholder="Select sub-category first"
            onValueChange={handleInventoryItemChange}
          />
        </Col>

        <Col md={4}>
          <RHFNumberInput
            name="planned_quantity"
            label="Planned Quantity"
            required
            min={0}
            step="any"
            placeholder="0.000"
          />
        </Col>

        <Col md={4}>
          <RHFDropdown
            name="unit"
            type="erp_budget_unit"
            label="Unit"
            required
            utilsApi={budgetLineApi.getUtils}
            companyId={activeCompany}
            onValueChange={() => {
              unitTouchedRef.current = true;
            }}
          />
        </Col>

        <Col md={4}>
          <RHFNumberInput
            name="planned_rate"
            label="Unit Price"
            required
            min={0}
            step="any"
            placeholder="0.000"
          />
        </Col>

        <Col md={12}>
          <Form.Group>
            <Form.Label>Planned Total Cost</Form.Label>
            <Form.Control type="text" value={plannedCostText} readOnly className="bg-light fw-semibold" />
          </Form.Group>
        </Col>
      </Row>
    </CrudModal>
  );
}
