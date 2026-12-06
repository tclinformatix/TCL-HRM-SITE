'use client';

import { useEffect, useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFDatePicker,
  RHFDropdown,
  RHFTextInput,
  RHFTextarea,
  zodResolver,
} from '@/core';
import { materialIssueApi } from '../utils/materialIssueApi';
import { MATERIAL_ISSUE_HEADER_EDIT_SCHEMA } from '../config/form.config';

export function MaterialIssueEditHeaderModal({
  show,
  onHide,
  record = null,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const companyId = record?.company || '';

  const defaultValues = useMemo(
    () => ({
      project_code: record?.project || '',
      warehouse_id: String(record?.warehouse || ''),
      cost_center_id: String(record?.cost_center || ''),
      requisition_id: String(record?.requisition || ''),
      issue_date: record?.issue_date || '',
      purpose: record?.purpose || '',
      remarks: record?.remarks || '',
    }),
    [record]
  );

  const form = useForm({
    resolver: zodResolver(MATERIAL_ISSUE_HEADER_EDIT_SCHEMA),
    defaultValues,
  });

  const { reset, watch } = form;
  const projectCode = watch('project_code');
  const projectDeps = useMemo(
    () => (projectCode ? { project: projectCode } : {}),
    [projectCode]
  );

  const projectLookup = useMemo(() => (params) => materialIssueApi.lookups.projects(params), []);
  const warehouseLookup = useMemo(
    () => (params) => materialIssueApi.lookups.warehouses(params),
    []
  );
  const costCenterLookup = useMemo(
    () => (params) => materialIssueApi.lookups.costCenters(params),
    []
  );
  const requisitionLookup = useMemo(
    () => (params) => materialIssueApi.lookups.requisitions(params),
    []
  );

  useEffect(() => {
    if (show) {
      reset(defaultValues);
    }
  }, [show, defaultValues, reset]);

  const handleFormSubmit = async (values) => {
    const payload = {
      warehouse_id: values.warehouse_id,
      project_code: values.project_code || null,
      cost_center_id: values.cost_center_id || null,
      requisition_id: values.requisition_id || null,
      issue_date: values.issue_date,
      purpose: values.purpose?.trim() || null,
      remarks: values.remarks?.trim() || null,
    };
    await onSubmit(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && onHide?.()}
      title={`Edit Material Issue${record?.issue_no ? ` (${record.issue_no})` : ''}`}
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
      guideId={guideId}
    >
      <Row className="gy-3">
        <Col xs={12} md={6}>
          <RHFDropdown
            name="project_code"
            type="erp_inv_mi_project"
            lookupFn={projectLookup}
            companyId={companyId}
            label="Project"
            resetFieldsOnChange={['warehouse_id', 'cost_center_id', 'requisition_id']}
            initialLabel={record?.project_name || ''}
            disabled={!companyId}
          />
        </Col>
        <Col xs={12} md={6}>
          <RHFDropdown
            name="warehouse_id"
            type="erp_inv_mi_warehouse"
            lookupFn={warehouseLookup}
            companyId={companyId}
            dependencies={projectDeps}
            label="Warehouse"
            required
            initialLabel={record?.warehouse_name || ''}
            disabled={!companyId || !projectCode}
          />
        </Col>
        <Col xs={12} md={6}>
          <RHFDropdown
            name="cost_center_id"
            type="erp_inv_mi_cost_center"
            lookupFn={costCenterLookup}
            companyId={companyId}
            dependencies={projectDeps}
            label="Cost Center"
            initialLabel={record?.cost_center_name || ''}
            disabled={!companyId || !projectCode}
          />
        </Col>
        <Col xs={12} md={6}>
          <RHFDropdown
            name="requisition_id"
            type="erp_inv_mi_requisition"
            lookupFn={requisitionLookup}
            companyId={companyId}
            dependencies={projectDeps}
            label="Requisition"
            initialLabel={record?.requisition_no || ''}
            disabled={!companyId || !projectCode}
          />
        </Col>
        <Col xs={12} md={6}>
          <RHFDatePicker
            name="issue_date"
            label="Issue Date"
            required
            max={new Date().toISOString().split('T')[0]}
          />
        </Col>
        <Col xs={12} md={6}>
          <RHFTextInput
            name="purpose"
            label="Purpose"
            placeholder="Purpose of issue"
          />
        </Col>
        <Col xs={12}>
          <RHFTextarea
            name="remarks"
            label="Remarks"
            rows={2}
            placeholder="Additional notes"
          />
        </Col>
      </Row>
    </CrudModal>
  );
}

export default MaterialIssueEditHeaderModal;
