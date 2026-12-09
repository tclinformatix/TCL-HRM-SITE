'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFDropdown,
  RHFNumberInput,
  RHFTextarea,
  RHFTextInput,
  handleFormError,
  showToast,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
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
    formState: { isSubmitting },
  } = form;

  const projectVal = useWatch({ control, name: 'project' }) || '';
  const issuedToType = useWatch({ control, name: 'issued_to_type' }) || 'subcontractor';
  const scheduleVal = useWatch({ control, name: 'schedule' }) || '';

  const effectiveProject = isEdit ? editProjectCode : projectVal;
  const modalCompanyId = show ? activeCompanyId : '';
  const modalProject = show ? effectiveProject : '';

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
            <RHFDropdown
              name="project"
              type="construction_wo_project"
              label="Project"
              utilsApi={workOrderApi.getUtils}
              companyId={modalCompanyId}
              requiresCompany
              apiKey="project"
              valueKey="project_code"
              labelKey={(item) => `${item.project_name} (${item.project_code})`}
              placeholder="Select Project"
              showIcon={false}
              onValueChange={() => {
                setValue('package', '');
                setValue('schedule', '');
                setValue('schedule_task', '');
              }}
              required
            />
          </Col>
        )}
        <Col md={6}>
          <RHFNumberInput name="value" label="Value" step="0.001" placeholder="0.000" />
        </Col>
        <Col md={6}>
          <RHFDropdown
            name="issued_to_type"
            type="construction_wo_issued_to"
            label="Issued To"
            options={ISSUED_TO_TYPE_OPTIONS}
            placeholder="Select Issued To"
            showIcon={false}
            isClearable={false}
            onValueChange={() => {
              setValue('subcontractor', '');
              setValue('team', '');
            }}
          />
        </Col>
        <Col md={6}>
          {issuedToType === 'own_team' ? (
            <RHFDropdown
              name="team"
              type="construction_wo_team"
              label="Team"
              utilsApi={workOrderApi.getUtils}
              companyId={modalCompanyId}
              requiresCompany
              apiKey="team"
              valueKey="id"
              labelKey={(item) => `${item.name} (${item.code})`}
              placeholder="Select Team"
              showIcon={false}
              required
            />
          ) : (
            <RHFDropdown
              name="subcontractor"
              type="construction_wo_vendor"
              label="Subcontractor"
              utilsApi={workOrderApi.getUtils}
              companyId={modalCompanyId}
              requiresCompany
              apiKey="vendor"
              valueKey="id"
              labelKey={(item) => {
                const name = item.supplier_name || item.name || '';
                const code = item.vendor_code || '';
                if (name && code) return `${name} - ${code}`;
                return name || code || `Vendor (${item.id ? item.id.substring(0, 8) : ''})`;
              }}
              placeholder="Select Subcontractor"
              showIcon={false}
              required
            />
          )}
        </Col>
        <Col md={6}>
          <RHFDropdown
            name="package"
            type="construction_wo_package"
            label="Package"
            utilsApi={workOrderApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="subcontractor_package"
            dependencies={{ project_code: modalProject }}
            requiredDependencies={['project_code']}
            valueKey="id"
            labelKey={(item) => `${item.title} (${item.package_no})`}
            placeholder="Select Package (optional)"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFDropdown
            name="schedule"
            type="construction_wo_schedule"
            label="Schedule"
            utilsApi={workOrderApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="schedule"
            dependencies={{ project_code: modalProject }}
            requiredDependencies={['project_code']}
            valueKey="id"
            labelKey="title"
            placeholder="Select Schedule (optional)"
            showIcon={false}
            onValueChange={() => setValue('schedule_task', '')}
          />
        </Col>
        <Col md={6}>
          <RHFDropdown
            name="schedule_task"
            type="construction_wo_schedule_task"
            label="Schedule Task"
            utilsApi={workOrderApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="schedule_task"
            dependencies={{ project_code: modalProject, schedule_id: scheduleVal }}
            requiredDependencies={['schedule_id']}
            valueKey="id"
            labelKey={(item) => `${item.wbs_code} - ${item.task_name}`}
            placeholder="Select Task (optional)"
            showIcon={false}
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
