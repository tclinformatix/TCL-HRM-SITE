'use client';

import { useCallback, useEffect, useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextarea,
  UniversalSearchableDropdown,
  ceilTo3Decimals,
  handleFormError,
  readEventValue,
  showToast,
  zodResolver,
} from '@/core';
import useModuleUtils from '@/hooks/useModuleUtils';
import useOpt from '@/hooks/useOpt';
import { lineApi } from '../../utils/budgetApi';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const budgetLineSchema = z.object({
  description: z.string().trim().min(1, 'Description is required.'),
  category: optStr,
  cost_nature: z.string().optional().default('opex'),
  cost_type: z.string().optional().default('other'),
  cost_center: optStr,
  department_ref: optStr,
  quantity: optStr,
  unit: optStr,
  unit_rate: optStr,
  gl_account: optStr,
  project_schedule: optStr,
  schedule_task: optStr,
  scope_item: optStr,
  boq_budget_line: optStr,
  currency: optStr,
  tax_code: optStr,
});

export default function LineModal({
  show,
  onHide,
  versionId,
  record,
  projectCode,
  defaultScheduleId,
  onSuccess,
}) {
  const isEdit = Boolean(record?.id);

  const form = useForm({
    resolver: zodResolver(budgetLineSchema),
    defaultValues: {
      description: '',
      category: '',
      cost_nature: 'opex',
      cost_type: 'other',
      cost_center: '',
      department_ref: '',
      quantity: '',
      unit: '',
      unit_rate: '',
      gl_account: '',
      project_schedule: defaultScheduleId || '',
      schedule_task: '',
      scope_item: '',
      boq_budget_line: '',
      currency: '',
      tax_code: '',
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    setValue,
    formState: { isSubmitting },
  } = form;

  const projectScheduleVal = useWatch({ control, name: 'project_schedule' }) || '';

  const {
    cost_nature = {},
    cost_type = {},
    budget_categories = [],
    cost_center = [],
    departments = [],
    accounts = [],
    tax_codes = [],
    uom = [],
    currency = [],
    scope_item = [],
    boq_budget_lines = [],
    project_schedule = [],
  } = useModuleUtils(
    useCallback(() => lineApi.utils({ project: projectCode }), [projectCode]),
    {
      cost_nature: { default: {} },
      cost_type: { default: {} },
      budget_categories: { default: [] },
      cost_center: { default: [] },
      departments: { default: [] },
      accounts: { default: [] },
      tax_codes: { default: [] },
      uom: { default: [] },
      currency: { default: [] },
      scope_item: { default: [] },
      boq_budget_lines: { default: [] },
      project_schedule: { default: [] },
    },
    { skipMount: !projectCode }
  );

  const { schedule_task = [] } = useModuleUtils(
    useCallback(
      () =>
        lineApi.utils({
          project: projectCode,
          project_schedule_id: projectScheduleVal,
        }),
      [projectScheduleVal, projectCode]
    ),
    {
      schedule_task: { default: [] },
    },
    { skipMount: !projectScheduleVal || !projectCode }
  );

  const costNatureOptions = useOpt(cost_nature);
  const costTypeOptions = useOpt(cost_type);
  const categoryOptions = useOpt(budget_categories, 'id', (item) => `${item.code} - ${item.name}`);
  const costCenterOptions = useOpt(cost_center, 'id', 'cost_center_name');
  const departmentOptions = useOpt(departments, 'employee_department_id', 'employee_department_name');
  const accountOptions = useOpt(accounts, 'id', (item) => `${item.code} - ${item.name}`);
  const taxCodeOptions = useOpt(tax_codes, 'id', 'name');
  const uomOptions = useOpt(uom, 'id', (item) =>
    item.name && item.name !== item.symbol
      ? `${item.symbol} (${item.name})`
      : item.symbol || item.name
  );
  const currencyOptions = useOpt(currency, 'id', 'code');
  const scopeItemOptions = useOpt(scope_item, 'id', 'name');
  const boqBudgetLineOptions = useOpt(
    boq_budget_lines,
    'id',
    (item) => `${item.boq_item__sku} - ${item.boq_item__name}`
  );
  const projectScheduleOptions = useOpt(project_schedule, 'id', 'title');
  const scheduleTaskOptions = useOpt(schedule_task, 'id', 'task_name');

  const initKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initKeyRef.current = null;
      return;
    }
    const key = record?.id ? `edit:${record.id}` : 'create';
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    reset({
      description: record?.description || '',
      category: record?.category ? String(record.category) : '',
      cost_nature: record?.cost_nature || 'opex',
      cost_type: record?.cost_type || 'other',
      cost_center: record?.cost_center ? String(record.cost_center) : '',
      department_ref: record?.department_ref ? String(record.department_ref) : '',
      quantity: record?.quantity != null ? String(record.quantity) : '',
      unit: record?.unit ? String(record.unit) : '',
      unit_rate: record?.unit_rate != null ? String(record.unit_rate) : '',
      gl_account: record?.gl_account ? String(record.gl_account) : '',
      project_schedule: defaultScheduleId ? String(defaultScheduleId) : '',
      schedule_task: record?.schedule_task ? String(record.schedule_task) : '',
      scope_item: record?.scope_item ? String(record.scope_item) : '',
      boq_budget_line: record?.boq_budget_line ? String(record.boq_budget_line) : '',
      currency: record?.currency ? String(record.currency) : '',
      tax_code: record?.tax_code ? String(record.tax_code) : '',
    });
  }, [show, record, defaultScheduleId, reset]);

  const onValidSubmit = async (data) => {
    try {
      const body = {
        description: data.description.trim(),
        category: data.category || null,
        cost_nature: data.cost_nature,
        cost_type: data.cost_type,
        cost_center: data.cost_center || null,
        department_ref: data.department_ref || null,
        quantity: data.quantity === '' ? null : ceilTo3Decimals(data.quantity),
        unit: data.unit || null,
        unit_rate: data.unit_rate === '' ? null : ceilTo3Decimals(data.unit_rate),
        gl_account: data.gl_account || null,
        schedule_task: data.schedule_task || null,
        scope_item: data.scope_item || null,
        boq_budget_line: data.boq_budget_line || null,
        currency: data.currency || null,
        tax_code: data.tax_code || null,
      };
      if (isEdit) {
        await lineApi.update(record.id, body);
      } else {
        await lineApi.create({ version: versionId, ...body });
      }
      showToast(`Line ${isEdit ? 'updated' : 'added'}.`, 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to save line.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title={isEdit ? 'Edit Budget Line' : 'Add Budget Line'}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel={isEdit ? 'Save' : 'Add'}
      submitting={isSubmitting}
    >
      <Row className="g-3">
        <Col md={12}>
          <RHFTextarea name="description" label="Description" rows={2} required autoFocus />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="category"
            label="Category"
            options={categoryOptions}
            placeholder="Optional"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="gl_account"
            label="GL Account"
            options={accountOptions}
            placeholder="Optional"
            showIcon={false}
          />
        </Col>
        <Col md={3}>
          <RHFSearchableDropdown
            name="cost_nature"
            label="Cost Nature"
            options={costNatureOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={3}>
          <RHFSearchableDropdown
            name="cost_type"
            label="Cost Type"
            options={costTypeOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={3}>
          <RHFSearchableDropdown
            name="currency"
            label="Currency"
            options={currencyOptions}
            placeholder="Optional"
            showIcon={false}
          />
        </Col>
        <Col md={3}>
          <RHFSearchableDropdown
            name="tax_code"
            label="Tax Code"
            options={taxCodeOptions}
            placeholder="Optional"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="cost_center"
            label="Cost Center"
            options={costCenterOptions}
            placeholder="Optional"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="department_ref"
            label="Department"
            options={departmentOptions}
            placeholder="Optional"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="scope_item"
            label="Scope Item"
            options={scopeItemOptions}
            placeholder="Optional"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="boq_budget_line"
            label="BOQ Budget Line"
            options={boqBudgetLineOptions}
            placeholder="Optional"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <Controller
            name="project_schedule"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={projectScheduleOptions}
                value={field.value || ''}
                label="Project Schedule"
                onChange={(e) => {
                  field.onChange(readEventValue(e));
                  setValue('schedule_task', '');
                }}
                placeholder="Optional"
                showIcon={false}
              />
            )}
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="schedule_task"
            label="Schedule Task"
            options={scheduleTaskOptions}
            placeholder="Optional"
            showIcon={false}
            disabled={!projectScheduleVal}
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput name="quantity" label="Quantity" />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="unit"
            label="Unit"
            options={uomOptions}
            placeholder="Optional"
            showIcon={false}
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput name="unit_rate" label="Unit Rate" />
        </Col>
      </Row>
      <Form.Text muted className="mt-2 d-block">
        Planned amount is computed from quantity × unit rate (+ tax) by the backend.
      </Form.Text>
    </CrudModal>
  );
}
