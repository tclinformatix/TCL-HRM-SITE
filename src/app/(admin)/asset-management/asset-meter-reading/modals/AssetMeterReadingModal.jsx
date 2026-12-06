'use client';

import { useEffect } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CrudModal,
  RHFDropdown,
  RHFNumberInput,
  RHFTextarea,
} from '@/core';
import { assetMeterReadingApi } from '../utils/assetMeterReadingApi';
import {
  assetMeterReadingCreateSchema,
  assetMeterReadingEditSchema,
  getDefaultAssetMeterReadingValues,
  normalizeAssetMeterReadingPayload,
} from '../config/form.config';

export default function AssetMeterReadingModal({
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

  const form = useForm({
    resolver: zodResolver(isEdit ? assetMeterReadingEditSchema : assetMeterReadingCreateSchema),
    defaultValues: getDefaultAssetMeterReadingValues(record, lockedAssetId),
  });

  useEffect(() => {
    if (show) {
      form.reset(getDefaultAssetMeterReadingValues(record, lockedAssetId));
    }
  }, [show, record, lockedAssetId, form]);

  const handleValidSubmit = (values) => {
    const payload = normalizeAssetMeterReadingPayload(values, { isEdit });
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
      title={isEdit ? 'Edit Meter Reading' : 'Create Meter Reading'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:add-circle-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Reading'}
      size="md"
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
              utilsApi={assetMeterReadingApi.getUtils}
              disabled={submitting}
            />
          )}
        </Col>

        <Col md={6}>
          <RHFDropdown
            control={form.control}
            name="meter_type"
            type="erp_asset_meter_type"
            label="Meter Type"
            required
            companyId={companyId}
            utilsApi={assetMeterReadingApi.getUtils}
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFNumberInput
            control={form.control}
            name="reading_value"
            label="Reading Value"
            required
            min={0}
            step="0.001"
            placeholder="e.g. 3.987"
            disabled={submitting}
          />
        </Col>

        <Col md={12}>
          <RHFTextarea
            control={form.control}
            name="source_note"
            label="Source Note"
            rows={3}
            placeholder="Enter source notes or remarks..."
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
