'use client';

import { useEffect, useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CrudModal,
  RHFDatePicker,
  RHFDropdown,
  RHFTextarea,
  RHFTextInput,
} from '@/core';
import { allAssetRequestApi } from '../utils/allAssetRequestApi';
import {
  assetAssignSchema,
  getDefaultAssetAssignValues,
  normalizeAssetAssignPayload,
} from '../config/form.config';

export default function AssetAssignModal({
  show,
  onHide,
  record = null,
  companyId = '',
  onSubmit,
  submitting = false,
  guideId,
}) {
  const form = useForm({
    resolver: zodResolver(assetAssignSchema),
    defaultValues: getDefaultAssetAssignValues(),
  });

  useEffect(() => {
    if (show) {
      form.reset(getDefaultAssetAssignValues());
    }
  }, [show, record?.id, form]);

  const resolvedCompanyId =
    companyId || record?.company_information?.company_pk || record?.company || '';

  const assetExtraParams = useMemo(() => {
    const categoryId = record?.sub_category?.category?.id ?? record?.category?.id;
    const subCategoryId =
      typeof record?.sub_category === 'object' ? record?.sub_category?.id : record?.sub_category_id;

    if (categoryId && subCategoryId) {
      return {
        category_id: String(categoryId),
        sub_category_id: String(subCategoryId),
      };
    }
    return undefined;
  }, [record]);

  const handleValidSubmit = (values) => {
    const payload = normalizeAssetAssignPayload(values);
    onSubmit?.(payload, form);
  };

  const requesterName = record?.requester?.employee_name || 'Requester';
  const subCatLabel =
    record?.sub_category?.name || record?.sub_category_name || record?.sub_category || '';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Assign Asset to Request"
      icon="solar:box-broken"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel="Assign Asset"
      size="lg"
      guideId={guideId}
    >
      {record && (
        <div className="alert alert-light border mb-3 py-2 px-3 fs-13">
          <div className="d-flex flex-wrap gap-3">
            <span>
              <strong>Requester:</strong> {requesterName}
            </span>
            {subCatLabel && (
              <span>
                <strong>Requested Sub-Category:</strong> {subCatLabel}
              </span>
            )}
            {record?.required_date && (
              <span>
                <strong>Required By:</strong>{' '}
                {new Date(record.required_date).toLocaleDateString('en-GB')}
              </span>
            )}
          </div>
        </div>
      )}

      <Row className="g-3">
        <Col md={6}>
          <RHFDropdown
            control={form.control}
            name="asset"
            type="erp_asset_item"
            label="Available Asset"
            required
            companyId={resolvedCompanyId}
            utilsApi={allAssetRequestApi.getUtils}
            extraParams={assetExtraParams}
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            control={form.control}
            name="location"
            type="erp_asset_assignment_location"
            label="Deployment Location"
            companyId={resolvedCompanyId}
            utilsApi={allAssetRequestApi.getUtils}
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFDatePicker
            control={form.control}
            name="assigned_to"
            label="Assigned To (Expected Return Date)"
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFTextInput
            control={form.control}
            name="condition"
            label="Condition at Assignment"
            placeholder="e.g. Brand New / Good Working Condition"
            disabled={submitting}
          />
        </Col>

        <Col md={12}>
          <RHFTextarea
            control={form.control}
            name="notes"
            label="Assignment Notes"
            rows={3}
            placeholder="Optional assignment instructions or handover remarks..."
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
