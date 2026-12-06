'use client';

import { useEffect } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CrudModal,
  RHFDatePicker,
  RHFDropdown,
  RHFTextarea,
  RHFTextInput,
} from '@/core';
import { assetAssignmentApi } from '../utils/assetAssignmentApi';
import {
  assetAssignmentCreateSchema,
  assetAssignmentEditSchema,
  getDefaultAssetAssignmentValues,
  normalizeAssetAssignmentPayload,
} from '../config/form.config';

export default function AssetAssignmentModal({
  show,
  onHide,
  record = null,
  companyId = '',
  onSubmit,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(record?.pk ?? record?.id);

  const form = useForm({
    resolver: zodResolver(isEdit ? assetAssignmentEditSchema : assetAssignmentCreateSchema),
    defaultValues: getDefaultAssetAssignmentValues(record),
  });

  useEffect(() => {
    if (show) {
      form.reset(getDefaultAssetAssignmentValues(record));
    }
  }, [show, record, form]);

  const handleValidSubmit = (values) => {
    const payload = normalizeAssetAssignmentPayload(values, { isEdit });
    onSubmit?.(payload, form);
  };

  const assetReadOnlyLabel = record?.asset_information
    ? `${record.asset_information.asset_name} (${record.asset_information.asset_code})`
    : record?.asset_name || '';

  const operatorReadOnlyLabel = record?.operator_information
    ? `${record.operator_information.employee_full_name} (${record.operator_information.employee_id})`
    : '';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Asset Assignment' : 'Create Asset Assignment'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:clipboard-add-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Assignment'}
      size="lg"
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={6}>
          {isEdit ? (
            <Form.Group>
              <Form.Label className="fw-semibold fs-13">Asset</Form.Label>
              <Form.Control value={assetReadOnlyLabel} disabled />
            </Form.Group>
          ) : (
            <RHFDropdown
              control={form.control}
              name="asset"
              type="erp_asset_item"
              label="Asset"
              required
              companyId={companyId}
              utilsApi={assetAssignmentApi.getUtils}
              disabled={submitting}
            />
          )}
        </Col>

        <Col md={6}>
          {isEdit ? (
            <Form.Group>
              <Form.Label className="fw-semibold fs-13">Operator</Form.Label>
              <Form.Control value={operatorReadOnlyLabel} disabled />
            </Form.Group>
          ) : (
            <RHFDropdown
              control={form.control}
              name="operator"
              type="erp_asset_assignment_operator"
              label="Operator"
              required
              companyId={companyId}
              utilsApi={assetAssignmentApi.getUtils}
              disabled={submitting}
            />
          )}
        </Col>

        <Col md={6}>
          <RHFTextInput
            control={form.control}
            name="condition"
            label="Condition"
            placeholder="e.g. Good / Operational"
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFDatePicker
            control={form.control}
            name="assigned_from"
            label="Assigned From"
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFDatePicker
            control={form.control}
            name="assigned_to"
            label="Assigned To"
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            control={form.control}
            name="location"
            type="erp_asset_assignment_location"
            label="Location"
            placeholder={
              isEdit && record?.location_information?.location_name
                ? `Current: ${record.location_information.location_name}`
                : 'Select Location...'
            }
            companyId={companyId}
            utilsApi={assetAssignmentApi.getUtils}
            isClearable
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            control={form.control}
            name="project"
            type="erp_asset_project"
            label="Project"
            companyId={companyId}
            utilsApi={assetAssignmentApi.getUtils}
            isClearable
            disabled={submitting}
          />
        </Col>

        <Col md={12}>
          <RHFTextarea
            control={form.control}
            name="notes"
            label="Notes"
            rows={3}
            placeholder="Optional assignment remarks..."
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
