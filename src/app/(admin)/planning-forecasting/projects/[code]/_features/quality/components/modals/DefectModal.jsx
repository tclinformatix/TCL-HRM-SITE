'use client';

import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row, Spinner } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFSearchableDropdown,
  RHFTextarea,
  RHFTextInput,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import useOpt from '@/hooks/useOpt';
import { defectApi } from '../../qualityApi';

const ENTITY_TYPE_OPTIONS = [
  { value: 'deliverable', label: 'Deliverable' },
  { value: 'scopeitem', label: 'Scope Item' },
  { value: 'scheduletask', label: 'Schedule Task' },
  { value: 'milestone', label: 'Milestone' },
  { value: 'inspection', label: 'Inspection' },
];

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const defectSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.'),
  description: z.string().optional().default(''),
  severity: z.string().optional().default('minor'),
  defect_type: z.string().optional().default('workmanship'),
  found_in: z.string().optional().default('inspection'),
  reported_by: optStr,
  assigned_to: optStr,
  found_date: optStr,
  due_date: optStr,
  rca: optStr,
  entity_type: optStr,
  entity_id: optStr,
});

const DefectModal = ({ show, onHide, projectCode, onSuccess, defect = null }) => {
  const isEdit = Boolean(defect?.id);
  const [utilsData, setUtilsData] = useState(null);
  const [utilsLoading, setUtilsLoading] = useState(false);

  const form = useForm({
    resolver: zodResolver(defectSchema),
    defaultValues: {
      title: '',
      description: '',
      severity: 'minor',
      defect_type: 'workmanship',
      found_in: 'inspection',
      reported_by: '',
      assigned_to: '',
      found_date: '',
      due_date: '',
      rca: '',
      entity_type: '',
      entity_id: '',
    },
    mode: 'onBlur',
  });

  const {
    reset,
    formState: { isSubmitting },
  } = form;

  const initKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initKeyRef.current = null;
      return;
    }
    const key = defect?.id ? `edit:${defect.id}` : 'create';
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    reset({
      title: defect?.title || '',
      description: defect?.description || '',
      severity: defect?.severity || 'minor',
      defect_type: defect?.defect_type || 'workmanship',
      found_in: defect?.found_in || 'inspection',
      reported_by: defect?.reported_by ? String(defect.reported_by) : '',
      assigned_to: defect?.assigned_to ? String(defect.assigned_to) : '',
      found_date: defect?.found_date || '',
      due_date: defect?.due_date || '',
      rca: defect?.rca ? String(defect.rca) : '',
      entity_type: defect?.entity_type || '',
      entity_id: defect?.entity_id ? String(defect.entity_id) : '',
    });
  }, [show, defect, reset]);

  useEffect(() => {
    if (!show || !projectCode) return;
    setUtilsLoading(true);
    defectApi
      .utils(projectCode)
      .then((res) => {
        if (res) setUtilsData(res);
      })
      .catch((err) => showToast(err.message || 'Failed to load options.', 'danger'))
      .finally(() => setUtilsLoading(false));
  }, [show, projectCode]);

  const severityOptions = useOpt(utilsData?.severity);
  const defectTypeOptions = useOpt(utilsData?.defect_type);
  const foundInOptions = useOpt(utilsData?.defect_found_in);
  const employeeOptions = useOpt(
    utilsData?.employees,
    'employee_id',
    (e) => `${e.employee_full_name} (${e.employee_id})`
  );
  const entityIdOptions = useOpt(utilsData?.contents, 'id', 'display_name');
  const rcaOptions = useOpt(utilsData?.rca, 'id', 'root_cause');

  const onValidSubmit = async (data) => {
    try {
      const payload = {
        project: projectCode,
        title: data.title.trim(),
        description: data.description || '',
        severity: data.severity || 'minor',
        defect_type: data.defect_type || 'workmanship',
        found_in: data.found_in || 'inspection',
        reported_by: data.reported_by || null,
        assigned_to: data.assigned_to || null,
        found_date: data.found_date || null,
        due_date: data.due_date || null,
        rca: data.rca || null,
        entity_id: data.entity_id ? Number(data.entity_id) : null,
        ...(data.entity_type ? { entity_type: data.entity_type } : {}),
      };
      if (isEdit) {
        await defectApi.update(defect.id, payload);
        showToast('Defect updated.', 'success');
      } else {
        await defectApi.create(payload);
        showToast('Defect created.', 'success');
      }
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to save defect.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title={isEdit ? 'Edit Defect' : 'New Defect'}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Create Item'}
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
          <Col md={12}>
            <RHFTextInput
              name="title"
              label="Title"
              placeholder="e.g. Cracked concrete slab at Zone B"
              required
              autoFocus
            />
          </Col>
          <Col md={4}>
            <RHFSearchableDropdown
              name="severity"
              label="Severity"
              options={severityOptions}
              showIcon={false}
              hidePlaceholderOption
            />
          </Col>
          <Col md={4}>
            <RHFSearchableDropdown
              name="defect_type"
              label="Defect Type"
              options={defectTypeOptions}
              showIcon={false}
              hidePlaceholderOption
            />
          </Col>
          <Col md={4}>
            <RHFSearchableDropdown
              name="found_in"
              label="Found In"
              options={foundInOptions}
              showIcon={false}
              hidePlaceholderOption
            />
          </Col>
          <Col md={6}>
            <RHFSearchableDropdown
              name="reported_by"
              label="Reported By"
              options={employeeOptions}
              placeholder="Select Employee"
              showIcon={false}
            />
          </Col>
          <Col md={6}>
            <RHFSearchableDropdown
              name="assigned_to"
              label="Assigned To"
              options={employeeOptions}
              placeholder="Select Employee"
              showIcon={false}
            />
          </Col>
          <Col md={6}>
            <RHFDatePicker name="found_date" label="Found Date" />
          </Col>
          <Col md={6}>
            <RHFDatePicker name="due_date" label="Due Date" />
          </Col>
          <Col md={12}>
            <RHFSearchableDropdown
              name="rca"
              label="Root Cause Analysis (RCA)"
              options={rcaOptions}
              placeholder="Select RCA"
              showIcon={false}
            />
          </Col>
          <Col md={6}>
            <RHFSearchableDropdown
              name="entity_type"
              label="Entity Type"
              options={ENTITY_TYPE_OPTIONS}
              placeholder="Select Entity Type"
              showIcon={false}
            />
          </Col>
          <Col md={6}>
            <RHFSearchableDropdown
              name="entity_id"
              label="Entity ID"
              options={entityIdOptions}
              placeholder="Select Entity ID"
              showIcon={false}
            />
          </Col>
          <Col md={12}>
            <RHFTextarea
              name="description"
              label="Description"
              rows={2}
              placeholder="Provide details about the defect..."
            />
          </Col>
        </Row>
      )}
    </CrudModal>
  );
};

export default DefectModal;
