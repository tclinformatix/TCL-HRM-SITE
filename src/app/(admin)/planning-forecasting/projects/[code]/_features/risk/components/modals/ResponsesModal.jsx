'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import { useParams } from 'next/navigation';
import {
  CrudModal,
  RHFDatePicker,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextarea,
  ceilTo3Decimals,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { riskResponseApi } from '../../utils/riskApi';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const riskResponseSchema = z
  .object({
    response_kind: z.string().default('mitigation'),
    action_description: z.string().trim().min(1, 'Describe the action.'),
    owner: optStr,
    due_date: optStr,
    status: z.string().default('planned'),
    cost_estimate: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .transform((v) => (v == null ? '' : String(v).trim()))
      .refine((v) => v !== '' && !Number.isNaN(Number(v)), 'Cost estimate is required.'),
    effectiveness: z.string().default('medium'),
    trigger_condition: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (
      ['contingency', 'fallback'].includes(data.response_kind) &&
      !data.trigger_condition?.trim()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['trigger_condition'],
        message: 'Trigger condition is required for contingency/fallback responses.',
      });
    }
  });

const EMPTY = {
  response_kind: 'mitigation',
  action_description: '',
  owner: '',
  due_date: '',
  status: 'planned',
  cost_estimate: '',
  effectiveness: 'medium',
  trigger_condition: '',
};

export default function ResponsesModal({
  show,
  onHide,
  risk,
  riskId: propRiskId,
  record = null,
  can,
  projectCode: propProjectCode,
  onSuccess,
}) {
  const params = useParams();
  const projectCode = propProjectCode || (params?.code ? decodeURIComponent(params.code) : '');
  const isEdit = Boolean(record?.id);
  const canSubmit = isEdit ? Boolean(can?.update ?? true) : Boolean(can?.create);

  const [utilsData, setUtilsData] = useState({
    response_kinds: {},
    effectiveness: {},
    status: {},
    companies: [],
    employee: [],
  });

  const form = useForm({
    resolver: zodResolver(riskResponseSchema),
    defaultValues: EMPTY,
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    formState: { isSubmitting },
  } = form;

  const responseKind = useWatch({ control, name: 'response_kind' }) || 'mitigation';

  const initKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initKeyRef.current = null;
      return;
    }
    const key = record?.id ? `edit:${record.id}:${record.updated_at || ''}` : 'create';
    if (initKeyRef.current !== key) {
      initKeyRef.current = key;
      if (record?.id) {
        reset({
          response_kind: record.response_kind || 'mitigation',
          action_description: record.action_description || '',
          owner: record.owner || '',
          due_date: record.due_date || '',
          status: record.status || 'planned',
          cost_estimate: record.cost_estimate != null ? String(record.cost_estimate) : '',
          effectiveness: record.effectiveness || 'medium',
          trigger_condition: record.trigger_condition || '',
        });
      } else {
        reset(EMPTY);
      }
    }
    if (projectCode) {
      riskResponseApi
        .utils(projectCode)
        .then((res) => {
          if (!res) return;
          setUtilsData(res);
          if (!record?.id) {
            const kinds = Object.keys(res.response_kinds || {});
            const defaultKind = kinds.includes('mitigation') ? 'mitigation' : kinds[0] || 'mitigation';
            const effs = Object.keys(res.effectiveness || {});
            const defaultEff = effs.includes('medium') ? 'medium' : effs[0] || 'medium';
            const statuses = Object.keys(res.status || {});
            const defaultStatus = statuses.includes('planned') ? 'planned' : statuses[0] || 'planned';
            reset({
              ...EMPTY,
              response_kind: defaultKind,
              effectiveness: defaultEff,
              status: defaultStatus,
            });
          }
        })
        .catch((err) => showToast(err.message || 'Failed to load response options.', 'danger'));
    }
  }, [show, projectCode, record, reset]);

  const kindOptions = useMemo(
    () => Object.entries(utilsData.response_kinds || {}).map(([k, v]) => ({ value: k, label: v })),
    [utilsData.response_kinds]
  );
  const effectivenessOptions = useMemo(
    () => Object.entries(utilsData.effectiveness || {}).map(([k, v]) => ({ value: k, label: v })),
    [utilsData.effectiveness]
  );
  const employeeOptions = useMemo(
    () =>
      (utilsData.employee || []).map((e) => ({
        value: e.employee_id,
        label: `${e.employee_full_name} (${e.employee_id})`,
      })),
    [utilsData.employee]
  );
  const statusOptions = useMemo(
    () => Object.entries(utilsData.status || {}).map(([k, v]) => ({ value: k, label: v })),
    [utilsData.status]
  );

  const onValidSubmit = async (data) => {
    try {
      const isContingencyOrFallback = ['contingency', 'fallback'].includes(data.response_kind);
      const payload = {
        risk: risk?.id || propRiskId || record?.risk,
        response_kind: data.response_kind,
        action_description: data.action_description.trim(),
        owner: data.owner || null,
        due_date: data.due_date || null,
        status: data.status,
        cost_estimate: ceilTo3Decimals(data.cost_estimate),
        effectiveness: data.effectiveness,
        trigger_condition: isContingencyOrFallback ? data.trigger_condition.trim() : null,
      };
      if (isEdit) {
        await riskResponseApi.update(record.id, payload);
        showToast('Response updated successfully.', 'success');
      } else {
        await riskResponseApi.create(payload);
        showToast('Response added.', 'success');
      }
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallback: isEdit ? 'Failed to update response.' : 'Failed to add response.',
      });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title={
        isEdit
          ? `Edit Response${record?.risk_ref ? ` · ${record.risk_ref}` : ''}`
          : `Add Response · ${risk?.risk_ref || ''} (${risk?.title || ''})`
      }
      form={form}
      onSubmit={onValidSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Add Response'}
      cancelLabel="Close"
      submitting={isSubmitting}
      submitDisabled={!canSubmit}
    >
      {canSubmit ? (
        <Row className="g-3">
          <Col md={3}>
            <RHFSearchableDropdown
              name="response_kind"
              label="Kind"
              options={kindOptions}
              showIcon={false}
              hidePlaceholderOption
            />
          </Col>
          <Col md={6}>
            <RHFTextarea
              name="action_description"
              label="Action Description"
              rows={2}
              required
              placeholder="Describe the action to be taken..."
            />
          </Col>
          <Col md={3}>
            <RHFSearchableDropdown
              name="owner"
              label="Owner"
              options={employeeOptions}
              placeholder="Select Owner"
              showIcon={false}
            />
          </Col>
          <Col md={3}>
            <RHFDatePicker name="due_date" label="Due Date" />
          </Col>
          <Col md={3}>
            <RHFSearchableDropdown
              name="status"
              label="Status"
              options={statusOptions}
              showIcon={false}
              hidePlaceholderOption
            />
          </Col>
          <Col md={3}>
            <RHFNumberInput
              name="cost_estimate"
              label="Cost Estimate"
              step="0.001"
              placeholder="0.000"
              required
            />
          </Col>
          <Col md={3}>
            <RHFSearchableDropdown
              name="effectiveness"
              label="Effectiveness"
              options={effectivenessOptions}
              showIcon={false}
              hidePlaceholderOption
            />
          </Col>
          {['contingency', 'fallback'].includes(responseKind) && (
            <Col md={12}>
              <RHFTextarea
                name="trigger_condition"
                label="Trigger Condition"
                rows={2}
                required
                placeholder="e.g. Vendor delay confirmed > 7 days"
              />
            </Col>
          )}
        </Row>
      ) : (
        <div className="text-muted py-2 text-center">
          You do not have permission to {isEdit ? 'edit' : 'add'} responses.
        </div>
      )}
    </CrudModal>
  );
}
