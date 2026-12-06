'use client';

import { useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import {
  CrudModal,
  RHFDatePicker,
  RHFDropdown,
  RHFTextInput,
  RHFTextarea,
  applyServerErrors,
  showToast,
  zodResolver,
} from '@/core';
import { materialIssueApi } from '../utils/materialIssueApi';
import {
  MATERIAL_ISSUE_FREEFORM_SCHEMA,
  MATERIAL_ISSUE_REQ_SCHEMA,
} from '../config/form.config';

export function CreateFreeFormModal({ show, onHide, companyId = '', onCreated }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(MATERIAL_ISSUE_FREEFORM_SCHEMA),
    defaultValues: {
      project_code: '',
      warehouse_id: '',
      cost_center_id: '',
      requisition_id: '',
      issue_date: new Date().toISOString().split('T')[0],
      purpose: '',
      remarks: '',
    },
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
      reset({
        project_code: '',
        warehouse_id: '',
        cost_center_id: '',
        requisition_id: '',
        issue_date: new Date().toISOString().split('T')[0],
        purpose: '',
        remarks: '',
      });
    }
  }, [show, reset]);

  const handleFormSubmit = async (values) => {
    setSubmitting(true);
    try {
      const payload = {
        warehouse_id: values.warehouse_id,
        project_code: values.project_code || undefined,
        cost_center_id: values.cost_center_id || undefined,
        requisition_id: values.requisition_id || undefined,
        issue_date: values.issue_date,
        purpose: values.purpose?.trim() || undefined,
        remarks: values.remarks?.trim() || undefined,
        lines: [],
      };
      const res = await materialIssueApi.create(payload);
      showToast('Material Issue created successfully.', 'success');
      onHide?.();
      onCreated?.(res);
      const newId = res?.data?.id || res?.id;
      if (newId) {
        const companyQs = companyId ? `?company_id=${companyId}` : '';
        router.push(`/inventory-management/material-issue/${newId}${companyQs}`);
      }
    } catch (err) {
      const mapped = applyServerErrors(err, form.setError);
      if (!mapped) {
        showToast(err?.message || 'Failed to create Material Issue.', 'danger');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && onHide?.()}
      title="Create Material Issue"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Create"
    >
      <Row className="g-3">
        <Col xs={12} md={6}>
          <RHFDropdown
            name="project_code"
            type="erp_inv_mi_project"
            lookupFn={projectLookup}
            companyId={companyId}
            label="Project"
            required
            resetFieldsOnChange={['warehouse_id', 'cost_center_id', 'requisition_id']}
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
            placeholder={!projectCode ? 'Select Project First' : 'Select Warehouse'}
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
            placeholder={!projectCode ? 'Select Project First' : 'Select Cost Center'}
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
            label="Requisition (Optional Link)"
            placeholder={!projectCode ? 'Select Project First' : 'Select Requisition'}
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
            placeholder="Enter purpose of issue"
          />
        </Col>
        <Col xs={12}>
          <RHFTextarea
            name="remarks"
            label="Remarks"
            rows={2}
            placeholder="Enter optional remarks"
          />
        </Col>
      </Row>
    </CrudModal>
  );
}

export function CreateFromRequisitionModal({ show, onHide, companyId = '', onCreated }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(MATERIAL_ISSUE_REQ_SCHEMA),
    defaultValues: {
      project_code: '',
      requisition_id: '',
      issue_date: new Date().toISOString().split('T')[0],
      purpose: '',
    },
  });

  const { reset, watch } = form;
  const projectCode = watch('project_code');
  const projectDeps = useMemo(
    () => (projectCode ? { project: projectCode } : {}),
    [projectCode]
  );

  const projectLookup = useMemo(() => (params) => materialIssueApi.lookups.projects(params), []);
  const requisitionLookup = useMemo(
    () => (params) => materialIssueApi.lookups.requisitions(params),
    []
  );

  useEffect(() => {
    if (show) {
      reset({
        project_code: '',
        requisition_id: '',
        issue_date: new Date().toISOString().split('T')[0],
        purpose: '',
      });
    }
  }, [show, reset]);

  const handleFormSubmit = async (values) => {
    setSubmitting(true);
    try {
      const payload = {
        requisition_id: values.requisition_id,
        issue_date: values.issue_date,
        purpose: values.purpose?.trim() || undefined,
      };
      const res = await materialIssueApi.createFromRequisition(payload);
      showToast('Material Issue seeded from requisition successfully.', 'success');
      onHide?.();
      onCreated?.(res);
      const newId = res?.data?.id || res?.id;
      if (newId) {
        const companyQs = companyId ? `?company_id=${companyId}` : '';
        router.push(`/inventory-management/material-issue/${newId}${companyQs}`);
      }
    } catch (err) {
      const mapped = applyServerErrors(err, form.setError);
      if (!mapped) {
        showToast(err?.message || 'Failed to create Material Issue from requisition.', 'danger');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && onHide?.()}
      title="Create From Requisition"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Seed & Create"
    >
      <Row className="g-3">
        <Col xs={12} md={6}>
          <RHFDropdown
            name="project_code"
            type="erp_inv_mi_project"
            lookupFn={projectLookup}
            companyId={companyId}
            label="Project"
            required
            resetFieldsOnChange={['requisition_id']}
            disabled={!companyId}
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
            required
            placeholder={!projectCode ? 'Select Project First' : 'Select Requisition'}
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
            placeholder="Enter purpose of issue"
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
