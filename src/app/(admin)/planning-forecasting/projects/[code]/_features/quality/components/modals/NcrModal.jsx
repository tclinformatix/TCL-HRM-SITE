'use client';

import { useEffect, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row, Spinner } from 'react-bootstrap';
import {
  CrudModal,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextarea,
  ceilTo3Decimals,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import useOpt from '@/hooks/useOpt';
import { ncrApi } from '../../qualityApi';

const ENTITY_TYPES = [
  { value: 'deliverable', label: 'Deliverable' },
  { value: 'scopeitem', label: 'Scope Item' },
  { value: 'scheduletask', label: 'Schedule Task' },
  { value: 'milestone', label: 'Milestone' },
];

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const ncrSchema = z
  .object({
    severity: z.string().optional().default('major'),
    standard: optStr,
    entity_type: optStr,
    entity_id: optStr,
    rca: optStr,
    linked_defect: optStr,
    cost_of_nonconformance: optStr,
    description: z.string().trim().min(1, 'Description is required.'),
    nonconformity_detail: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.entity_type && !data.entity_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['entity_id'],
        message: 'Entity UUID is required when Entity Type is selected.',
      });
    }
  });

const NcrModal = ({ show, onHide, projectCode, utilsData, utilsLoading, onSuccess, ncr = null }) => {
  const isEdit = Boolean(ncr?.id);

  const severityOptions = useOpt(utilsData?.severity);
  const qualityStandardOptions = useOpt(utilsData?.quality_standard, 'id', (q) =>
    q.code ? `${q.code} · ${q.name}` : q.name
  );
  const rcaOptions = useOpt(utilsData?.rca, 'id', (r) => r.root_cause || `RCA (${r.id.slice(0, 8)})`);
  const defectOptions = useOpt(utilsData?.defects, 'id', 'title');
  const entityIdOptions = useOpt(utilsData?.contents, 'id', 'display_name');

  const form = useForm({
    resolver: zodResolver(ncrSchema),
    defaultValues: {
      severity: 'major',
      standard: '',
      entity_type: '',
      entity_id: '',
      rca: '',
      linked_defect: '',
      cost_of_nonconformance: '',
      description: '',
      nonconformity_detail: '',
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    formState: { isSubmitting },
  } = form;

  const entityTypeVal = useWatch({ control, name: 'entity_type' }) || '';

  const initKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initKeyRef.current = null;
      return;
    }
    const defaultSeverity =
      utilsData?.severity && 'major' in utilsData.severity
        ? 'major'
        : utilsData?.severity
          ? Object.keys(utilsData.severity)[0]
          : 'major';
    const key = `${ncr?.id || 'create'}:${defaultSeverity}`;
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    reset({
      severity: ncr?.severity || defaultSeverity,
      standard: ncr?.standard ? String(ncr.standard) : '',
      entity_type: ncr?.entity_type || '',
      entity_id: ncr?.object_id ? String(ncr.object_id) : '',
      rca: ncr?.rca ? String(ncr.rca) : '',
      linked_defect: ncr?.linked_defect ? String(ncr.linked_defect) : '',
      cost_of_nonconformance:
        ncr?.cost_of_nonconformance != null ? String(ncr.cost_of_nonconformance) : '',
      description: ncr?.description || '',
      nonconformity_detail: ncr?.nonconformity_detail || '',
    });
  }, [show, utilsData, ncr, reset]);

  const onValidSubmit = async (data) => {
    try {
      const payload = {
        project: projectCode,
        severity: data.severity || 'major',
        description: data.description.trim(),
        nonconformity_detail: data.nonconformity_detail?.trim() || null,
        standard: data.standard || null,
        rca: data.rca || null,
        linked_defect: data.linked_defect || null,
        cost_of_nonconformance:
          data.cost_of_nonconformance !== '' ? ceilTo3Decimals(data.cost_of_nonconformance) : null,
        entity_type: data.entity_type || null,
        entity_id: data.entity_type ? data.entity_id : null,
      };
      const res = isEdit ? await ncrApi.update(ncr.id, payload) : await ncrApi.create(payload);
      showToast(isEdit ? 'NCR updated.' : 'NCR raised.', 'success');
      onSuccess?.(res?.data || res);
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallback: isEdit ? 'Failed to update NCR.' : 'Failed to raise NCR.',
      });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title={isEdit ? 'Edit NCR' : 'New NCR'}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Raise'}
      submitting={isSubmitting}
      submitDisabled={utilsLoading}
    >
      {utilsLoading ? (
        <div className="text-center py-5 text-muted">
          <Spinner animation="border" size="sm" className="me-2" />
          Loading options…
        </div>
      ) : (
        <Row className="g-3">
          <Col md={6}>
            <RHFSearchableDropdown
              name="severity"
              label="Severity"
              options={severityOptions}
              showIcon={false}
              hidePlaceholderOption
            />
          </Col>
          <Col md={6}>
            <RHFSearchableDropdown
              name="standard"
              label="Quality Standard"
              options={qualityStandardOptions}
              placeholder="Select Quality Standard"
              showIcon={false}
            />
          </Col>
          <Col md={6}>
            <RHFSearchableDropdown
              name="entity_type"
              label="Entity Type"
              options={ENTITY_TYPES}
              placeholder="Select Entity Type"
              showIcon={false}
            />
          </Col>
          <Col md={6}>
            <RHFSearchableDropdown
              name="entity_id"
              label="Entity UUID"
              options={entityIdOptions}
              placeholder="Select Entity"
              disabled={!entityTypeVal}
              required={Boolean(entityTypeVal)}
              showIcon={false}
            />
          </Col>
          <Col md={4}>
            <RHFSearchableDropdown
              name="rca"
              label="Root Cause Analysis (RCA)"
              options={rcaOptions}
              placeholder="Select RCA"
              showIcon={false}
            />
          </Col>
          <Col md={4}>
            <RHFSearchableDropdown
              name="linked_defect"
              label="Linked Defect"
              options={defectOptions}
              placeholder="Select Defect"
              showIcon={false}
            />
          </Col>
          <Col md={4}>
            <RHFNumberInput
              name="cost_of_nonconformance"
              label="Cost of Non-conformance"
              placeholder="e.g. 1500"
            />
          </Col>
          <Col md={12}>
            <RHFTextarea
              name="description"
              label="Description"
              rows={2}
              required
              placeholder="Describe the non-conformance..."
              autoFocus
            />
          </Col>
          <Col md={12}>
            <RHFTextarea
              name="nonconformity_detail"
              label="Non-conformity detail"
              rows={2}
              placeholder="Add additional non-conformity details..."
            />
          </Col>
        </Row>
      )}
    </CrudModal>
  );
};

export default NcrModal;
