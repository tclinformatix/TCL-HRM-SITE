'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFNumberInput,
  RHFTextarea,
  RHFTextInput,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { ceilTo3Decimals } from '@/utils/numberFormatter';
import { workOrderApi } from '../../../../utils/constructionApi';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

const nonNegativeOptNum = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()))
  .refine(
    (v) => v === '' || (!Number.isNaN(Number(v)) && Number(v) >= 0),
    'Value must be a non-negative number.'
  );

const applyWorkOrderRefinements = (data, ctx, { isEdit }) => {
  if (!isEdit && !data.project) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['project'],
      message: 'Project is required.',
    });
  }
  if (isEdit && !data.wo_no) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['wo_no'],
      message: 'WO number is required.',
    });
  }
  if (data.issued_to_type === 'subcontractor' && !data.subcontractor) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['subcontractor'],
      message: 'Subcontractor is required.',
    });
  }
  if (data.issued_to_type === 'own_team' && !data.team) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['team'],
      message: 'Team is required.',
    });
  }
  if (data.start_date && data.due_date && data.start_date > data.due_date) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['due_date'],
      message: 'Start date cannot be after due date.',
    });
  }
};

const baseWorkOrderShape = {
  project: optStr,
  wo_no: optStr,
  value: nonNegativeOptNum,
  issued_to_type: z.enum(['subcontractor', 'own_team']).default('subcontractor'),
  subcontractor: optStr,
  team: optStr,
  package: optStr,
  schedule: optStr,
  schedule_task: optStr,
  start_date: optStr,
  due_date: optStr,
  scope_description: optStr,
};

export const workOrderSchema = z
  .object(baseWorkOrderShape)
  .superRefine((data, ctx) => applyWorkOrderRefinements(data, ctx, { isEdit: false }));

export const workOrderEditSchema = z
  .object(baseWorkOrderShape)
  .superRefine((data, ctx) => applyWorkOrderRefinements(data, ctx, { isEdit: true }));

const ISSUED_TO_TYPE_OPTIONS = [
  { value: 'subcontractor', label: 'Subcontractor' },
  { value: 'own_team', label: 'Own Team' },
];

const EMPTY_WORK_ORDER = {
  project: '',
  wo_no: '',
  value: '',
  issued_to_type: 'subcontractor',
  subcontractor: '',
  team: '',
  package: '',
  schedule: '',
  schedule_task: '',
  start_date: '',
  due_date: '',
  scope_description: '',
};

const resolveWorkOrderValues = (record) => ({
  project: record.project_code || record.project || '',
  wo_no: record.wo_no || '',
  value: record.value != null ? ceilTo3Decimals(record.value).toFixed(3) : '',
  issued_to_type: record.issued_to_type || 'subcontractor',
  subcontractor: record.subcontractor?.id || record.subcontractor || '',
  team: record.team?.id || record.team || '',
  package: record.package?.id || record.package || '',
  schedule: record.schedule?.id || record.schedule || '',
  schedule_task: record.schedule_task?.id || record.schedule_task || '',
  start_date: record.start_date || '',
  due_date: record.due_date || '',
  scope_description: record.scope_description || '',
});

const WorkOrderModal = ({ show = false, onHide = () => {}, record = null, onSaved }) => {
  const { companyId: scopeCompanyId } = useWorkspaceScope();
  const isEdit = Boolean(record?.id);
  const activeCompanyId = record?.company || scopeCompanyId || '';
  const editProjectCode = record?.project_code || record?.project || '';

  const resolver = useMemo(
    () => zodResolver(isEdit ? workOrderEditSchema : workOrderSchema),
    [isEdit]
  );

  const form = useForm({
    resolver,
    defaultValues: EMPTY_WORK_ORDER,
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = form;

  const projectVal = useWatch({ control, name: 'project' }) || '';
  const issuedToType = useWatch({ control, name: 'issued_to_type' }) || 'subcontractor';
  const packageVal = useWatch({ control, name: 'package' }) || '';
  const subcontractorVal = useWatch({ control, name: 'subcontractor' }) || '';
  const teamVal = useWatch({ control, name: 'team' }) || '';
  const scheduleVal = useWatch({ control, name: 'schedule' }) || '';
  const scheduleTaskVal = useWatch({ control, name: 'schedule_task' }) || '';

  const effectiveProject = isEdit ? editProjectCode : projectVal;

  const { options, fetchers, hasMoreMap, nextUrlMap } = useDependencyDropdowns(
    workOrderApi.getUtils,
    {
      company: {
        value: show ? activeCompanyId : '',
        queryParamKey: 'company_id',
      },
      project: {
        value: show ? effectiveProject : '',
        dependsOn: 'company',
        apiKey: 'project',
        queryParamKey: 'project_code',
        valueKey: 'project_code',
        labelKey: (item) => `${item.project_name} (${item.project_code})`,
      },
      package: {
        value: packageVal,
        dependsOn: 'project',
        apiKey: 'subcontractor_package',
        queryParamKey: 'project_code',
        valueKey: 'id',
        labelKey: (item) => `${item.title} (${item.package_no})`,
      },
      subcontractor: {
        value: subcontractorVal,
        dependsOn: 'company',
        apiKey: 'vendor',
        queryParamKey: 'company_id',
        valueKey: 'id',
        labelKey: (item) => {
          const name = item.supplier_name || item.name || '';
          const code = item.vendor_code || '';
          if (name && code) return `${name} - ${code}`;
          return name || code || `Vendor (${item.id ? item.id.substring(0, 8) : ''})`;
        },
      },
      team: {
        value: teamVal,
        dependsOn: 'company',
        apiKey: 'team',
        queryParamKey: 'company_id',
        valueKey: 'id',
        labelKey: (item) => `${item.name} (${item.code})`,
      },
      schedule: {
        value: scheduleVal,
        dependsOn: 'project',
        apiKey: 'schedule',
        queryParamKey: 'schedule_id',
        valueKey: 'id',
        labelKey: 'title',
      },
      schedule_task: {
        value: scheduleTaskVal,
        dependsOn: 'schedule',
        apiKey: 'schedule_task',
        queryParamKey: 'schedule_id',
        valueKey: 'id',
        labelKey: (item) => `${item.wbs_code} - ${item.task_name}`,
      },
    },
    { syncUrl: false }
  );

  const initializedKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initializedKeyRef.current = null;
      return;
    }
    const key = record?.id ? `edit:${record.id}` : 'create';
    if (initializedKeyRef.current === key) return;
    initializedKeyRef.current = key;
    reset(record?.id ? resolveWorkOrderValues(record) : EMPTY_WORK_ORDER);
  }, [show, record, reset]);

  const onValidSubmit = async (data) => {
    const sharedPayload = {
      package: data.package || null,
      issued_to_type: data.issued_to_type,
      subcontractor: data.issued_to_type === 'subcontractor' ? data.subcontractor : null,
      team: data.issued_to_type === 'own_team' ? data.team : null,
      scope_description: data.scope_description || '',
      schedule_task: data.schedule_task || null,
      start_date: data.start_date || null,
      due_date: data.due_date || null,
      value: data.value ? ceilTo3Decimals(data.value).toFixed(3) : '0.000',
    };

    try {
      if (isEdit) {
        await workOrderApi.update(record.id, {
          ...sharedPayload,
          wo_no: data.wo_no.trim(),
        });
        showToast('Work order updated.', 'success');
      } else {
        await workOrderApi.create({
          ...sharedPayload,
          project: data.project,
        });
        showToast('Work order created.', 'success');
      }
      onSaved?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallback: isEdit ? 'Failed to update work order.' : 'Failed to create work order.',
      });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title={isEdit ? 'Edit Work Order' : 'New Work Order'}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel={isEdit ? 'Update' : 'Create'}
      submitting={isSubmitting}
    >
      <Row className="g-3">
        {isEdit ? (
          <Col md={6}>
            <RHFTextInput
              name="wo_no"
              label="WO No"
              required
              placeholder="Enter WO number"
            />
          </Col>
        ) : (
          <Col md={6}>
            <Form.Label>
              Project <span className="text-danger">*</span>
            </Form.Label>
            <Controller
              name="project"
              control={control}
              render={({ field }) => (
                <UniversalSearchableDropdown
                  options={options.project || []}
                  fetchOptions={fetchers.project}
                  hasMore={hasMoreMap.project}
                  nextUrl={nextUrlMap.project}
                  value={field.value || ''}
                  onChange={(e) => {
                    const val = readEventValue(e);
                    field.onChange(val);
                    setValue('package', '');
                    setValue('schedule', '');
                    setValue('schedule_task', '');
                  }}
                  placeholder="Select Project"
                  showIcon={false}
                  valueKey="value"
                  labelKey="label"
                  isInvalid={Boolean(errors.project)}
                />
              )}
            />
            {errors.project?.message && (
              <div className="invalid-feedback d-block">{errors.project.message}</div>
            )}
          </Col>
        )}
        <Col md={6}>
          <RHFNumberInput name="value" label="Value" step="0.001" placeholder="0.000" />
        </Col>
        <Col md={6}>
          <Form.Label>Issued To</Form.Label>
          <Controller
            name="issued_to_type"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={ISSUED_TO_TYPE_OPTIONS}
                value={field.value || 'subcontractor'}
                onChange={(e) => {
                  field.onChange(readEventValue(e) || 'subcontractor');
                  setValue('subcontractor', '');
                  setValue('team', '');
                }}
                placeholder="Select Issued To"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            )}
          />
        </Col>
        <Col md={6}>
          {issuedToType === 'own_team' ? (
            <>
              <Form.Label>
                Team <span className="text-danger">*</span>
              </Form.Label>
              <Controller
                name="team"
                control={control}
                render={({ field }) => (
                  <UniversalSearchableDropdown
                    options={options.team || []}
                    fetchOptions={fetchers.team}
                    hasMore={hasMoreMap.team}
                    nextUrl={nextUrlMap.team}
                    value={field.value || ''}
                    onChange={(e) => field.onChange(readEventValue(e))}
                    placeholder="Select Team"
                    showIcon={false}
                    valueKey="value"
                    labelKey="label"
                    isInvalid={Boolean(errors.team)}
                  />
                )}
              />
              {errors.team?.message && (
                <div className="invalid-feedback d-block">{errors.team.message}</div>
              )}
            </>
          ) : (
            <>
              <Form.Label>
                Subcontractor <span className="text-danger">*</span>
              </Form.Label>
              <Controller
                name="subcontractor"
                control={control}
                render={({ field }) => (
                  <UniversalSearchableDropdown
                    options={options.subcontractor || []}
                    fetchOptions={fetchers.subcontractor}
                    hasMore={hasMoreMap.subcontractor}
                    nextUrl={nextUrlMap.subcontractor}
                    value={field.value || ''}
                    onChange={(e) => field.onChange(readEventValue(e))}
                    placeholder="Select Subcontractor"
                    showIcon={false}
                    valueKey="value"
                    labelKey="label"
                    isInvalid={Boolean(errors.subcontractor)}
                  />
                )}
              />
              {errors.subcontractor?.message && (
                <div className="invalid-feedback d-block">{errors.subcontractor.message}</div>
              )}
            </>
          )}
        </Col>
        <Col md={6}>
          <Form.Label>Package</Form.Label>
          <Controller
            name="package"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.package || []}
                fetchOptions={fetchers.package}
                hasMore={hasMoreMap.package}
                nextUrl={nextUrlMap.package}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select Package (optional)"
                disabled={!effectiveProject}
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            )}
          />
        </Col>
        <Col md={6}>
          <Form.Label>Schedule</Form.Label>
          <Controller
            name="schedule"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.schedule || []}
                fetchOptions={fetchers.schedule}
                hasMore={hasMoreMap.schedule}
                nextUrl={nextUrlMap.schedule}
                value={field.value || ''}
                onChange={(e) => {
                  field.onChange(readEventValue(e));
                  setValue('schedule_task', '');
                }}
                placeholder="Select Schedule (optional)"
                disabled={!effectiveProject}
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            )}
          />
        </Col>
        <Col md={6}>
          <Form.Label>Schedule Task</Form.Label>
          <Controller
            name="schedule_task"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.schedule_task || []}
                fetchOptions={fetchers.schedule_task}
                hasMore={hasMoreMap.schedule_task}
                nextUrl={nextUrlMap.schedule_task}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select Task (optional)"
                disabled={!scheduleVal}
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            )}
          />
        </Col>
        <Col md={3}>
          <RHFDatePicker name="start_date" label="Start Date" />
        </Col>
        <Col md={3}>
          <RHFDatePicker name="due_date" label="Due Date" />
        </Col>
        <Col md={12}>
          <RHFTextarea
            name="scope_description"
            label="Scope Description"
            rows={2}
            placeholder="Enter work scope description..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default WorkOrderModal;
