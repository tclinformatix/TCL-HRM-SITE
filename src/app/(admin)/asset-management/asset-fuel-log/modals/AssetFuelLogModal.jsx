'use client';

import { useEffect, useMemo } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CrudModal,
  RHFDatePicker,
  RHFDropdown,
  RHFNumberInput,
  RHFTextarea,
  RHFTextInput,
} from '@/core';
import { assetFuelLogApi } from '../utils/assetFuelLogApi';
import {
  assetFuelLogCreateSchema,
  assetFuelLogEditSchema,
  getDefaultAssetFuelLogValues,
  normalizeAssetFuelLogPayload,
} from '../config/form.config';

export default function AssetFuelLogModal({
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
    resolver: zodResolver(isEdit ? assetFuelLogEditSchema : assetFuelLogCreateSchema),
    defaultValues: getDefaultAssetFuelLogValues(record, lockedAssetId),
  });

  useEffect(() => {
    if (show) {
      form.reset(getDefaultAssetFuelLogValues(record, lockedAssetId));
    }
  }, [show, record, lockedAssetId, form]);

  const handleValidSubmit = (values) => {
    const payload = normalizeAssetFuelLogPayload(values, { isEdit });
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
      title={isEdit ? 'Edit Fuel Log' : 'Create Fuel Log'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:gas-station-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Fuel Log'}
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
              utilsApi={assetFuelLogApi.getUtils}
              disabled={submitting}
            />
          )}
        </Col>

        <Col md={6}>
          <RHFDatePicker
            control={form.control}
            name="fuel_date"
            label="Fuel Date"
            required
            max={todayIso}
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            control={form.control}
            name="fuel_type"
            type="erp_asset_fuel_type"
            label="Fuel Type"
            required
            companyId={companyId}
            utilsApi={assetFuelLogApi.getUtils}
            disabled={submitting}
          />
        </Col>

        <Col md={4}>
          <RHFNumberInput
            control={form.control}
            name="quantity"
            label="Quantity"
            required
            min={0.001}
            step="0.001"
            placeholder="e.g. 12"
            disabled={submitting}
          />
        </Col>

        <Col md={4}>
          <RHFDropdown
            control={form.control}
            name="unit"
            type="erp_asset_fuel_unit"
            label="Unit"
            required
            companyId={companyId}
            utilsApi={assetFuelLogApi.getUtils}
            disabled={submitting}
          />
        </Col>

        <Col md={4}>
          <RHFNumberInput
            control={form.control}
            name="rate_per_unit"
            label="Rate Per Unit"
            required
            min={0.001}
            step="0.001"
            placeholder="e.g. 2.54"
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            control={form.control}
            name="supplier"
            type="erp_asset_supplier"
            label="Supplier"
            required={!isEdit}
            companyId={companyId}
            utilsApi={assetFuelLogApi.getUtils}
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFTextInput
            control={form.control}
            name="slip_no"
            label="Slip No"
            required
            placeholder="e.g. SLIP-123"
            disabled={submitting}
          />
        </Col>

        <Col md={12}>
          <RHFTextarea
            control={form.control}
            name="notes"
            label="Notes"
            rows={3}
            placeholder="Enter remarks or extra details..."
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
