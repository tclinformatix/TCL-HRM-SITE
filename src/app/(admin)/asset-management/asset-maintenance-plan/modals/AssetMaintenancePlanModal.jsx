'use client';

import { useEffect, useMemo } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CrudModal,
  RHFDatePicker,
  RHFDropdown,
  RHFNumberInput,
  RHFSwitch,
  RHFTextInput,
} from '@/core';
import { assetMaintenancePlanApi } from '../utils/assetMaintenancePlanApi';
import {
  assetMaintenancePlanCreateSchema,
  assetMaintenancePlanEditSchema,
  getDefaultAssetMaintenancePlanValues,
  normalizeAssetMaintenancePlanPayload,
} from '../config/form.config';

export default function AssetMaintenancePlanModal({
  show,
  onHide,
  record = null,
  companyId = '',
  lockedAssetId = '',
  lockedAssetLabel = '',
  onSubmit,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(record?.id);
  const isAssetLocked = isEdit || Boolean(lockedAssetId);
  const todayIso = useMemo(() => new Date().toISOString().split('T')[0], []);

  const form = useForm({
    resolver: zodResolver(
      isEdit ? assetMaintenancePlanEditSchema : assetMaintenancePlanCreateSchema
    ),
    defaultValues: getDefaultAssetMaintenancePlanValues(record, lockedAssetId),
  });

  useEffect(() => {
    if (show) {
      form.reset(getDefaultAssetMaintenancePlanValues(record, lockedAssetId));
    }
  }, [show, record, lockedAssetId, form]);

  const intervalDays = useWatch({ control: form.control, name: 'interval_days' });
  const intervalHours = useWatch({ control: form.control, name: 'interval_hours' });

  const hasDays = intervalDays !== '' && intervalDays !== null && intervalDays !== undefined;
  const hasHours = intervalHours !== '' && intervalHours !== null && intervalHours !== undefined;

  const handleValidSubmit = (values) => {
    const payload = normalizeAssetMaintenancePlanPayload(values, { isEdit });
    onSubmit?.(payload, form);
  };

  const assetDisplayLabel = isEdit
    ? record?.asset_name
      ? `${record.asset_name} (${record.asset_code})`
      : record?.asset_code || `Asset #${record?.asset}`
    : lockedAssetLabel || `Asset #${lockedAssetId}`;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Maintenance Plan' : 'Create Maintenance Plan'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:calendar-add-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Plan'}
      size="lg"
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={12}>
          {isAssetLocked ? (
            <Form.Group>
              <Form.Label className="fw-semibold fs-13">Asset</Form.Label>
              <Form.Control value={assetDisplayLabel} disabled />
            </Form.Group>
          ) : (
            <RHFDropdown
              control={form.control}
              name="asset"
              type="erp_asset_item"
              label="Asset"
              required
              companyId={companyId}
              utilsApi={assetMaintenancePlanApi.getUtils}
              disabled={submitting}
            />
          )}
        </Col>

        <Col md={12}>
          <RHFTextInput
            control={form.control}
            name="name"
            label="Maintenance Plan Name"
            required
            maxLength={150}
            placeholder="e.g. Komatsu Excavator Service A"
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFNumberInput
            control={form.control}
            name="interval_days"
            label="Interval (Days)"
            min={1}
            step="1"
            placeholder="e.g. 30"
            disabled={submitting || hasHours}
          />
        </Col>

        <Col md={6}>
          <RHFNumberInput
            control={form.control}
            name="interval_hours"
            label="Interval (Hours)"
            min={0.01}
            step="0.01"
            placeholder="e.g. 250.00"
            disabled={submitting || hasDays}
          />
        </Col>

        <Col md={6}>
          <RHFDatePicker
            control={form.control}
            name="last_service_date"
            label="Last Service Date"
            max={todayIso}
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFNumberInput
            control={form.control}
            name="last_service_hour_meter"
            label="Last Service Hour Meter (hrs)"
            min={0}
            step="0.001"
            placeholder="e.g. 1500.000"
            disabled={submitting}
          />
        </Col>

        <Col md={12}>
          <RHFSwitch
            control={form.control}
            name="active"
            label="Active Plan"
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
