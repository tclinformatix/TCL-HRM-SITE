'use client';

import { useEffect } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFTextarea,
  RHFTextInput,
} from '@/core';
import { useCurrentEmployee } from '@/hooks/useCurrentEmployee';
import { assetReturnRequestApi } from '../utils/assetReturnRequestApi';
import {
  assetReturnRequestCreateSchema,
  assetReturnRequestEditSchema,
  getDefaultAssetReturnRequestValues,
  normalizeAssetReturnRequestPayload,
} from '../config/form.config';

export default function AssetReturnRequestModal({
  show,
  onHide,
  record = null,
  initialData = null,
  companyId = '',
  onSubmit,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(record?.pk || record?.id);
  const isPrefilled = Boolean(!isEdit && initialData?.assignment);
  const { companyId: employeeCompanyId, fullName, employeeId } = useCurrentEmployee();
  const fallbackCompanyId = companyId || initialData?.company || employeeCompanyId || '';

  const form = useForm({
    resolver: zodResolver(
      isEdit ? assetReturnRequestEditSchema : assetReturnRequestCreateSchema
    ),
    defaultValues: getDefaultAssetReturnRequestValues(record, initialData, fallbackCompanyId),
  });

  useEffect(() => {
    if (show) {
      form.reset(getDefaultAssetReturnRequestValues(record, initialData, fallbackCompanyId));
    }
  }, [show, record, initialData, fallbackCompanyId, form]);

  const watchedCompany = form.watch('company') || fallbackCompanyId;
  const watchedCategory = form.watch('category_id');
  const watchedSubCategory = form.watch('sub_category_id');

  const handleValidSubmit = (values) => {
    const payload = normalizeAssetReturnRequestPayload(values, { isEdit });
    onSubmit?.(payload, form);
  };

  const editAssetInfo = record?.assignment?.asset_information || record?.asset_information || {};
  const editAssetLabel = editAssetInfo?.asset_name
    ? editAssetInfo?.asset_code
      ? `${editAssetInfo.asset_name} (${editAssetInfo.asset_code})`
      : editAssetInfo.asset_name
    : record?.assignment?.asset_name || `Assignment #${record?.assignment?.pk ?? record?.pk ?? ''}`;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Asset Return Request' : 'New Asset Return Request'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:restart-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Submit Return Request'}
      size="lg"
      guideId={guideId}
    >
      {!isEdit && fullName && (
        <div className="alert alert-light border mb-3 py-2 px-3 fs-13">
          <strong>Employee:</strong> {fullName}
          {employeeId ? ` (${employeeId})` : ''}
        </div>
      )}

      <Row className="g-3">
        {isEdit ? (
          <Col md={12}>
            <Form.Group>
              <Form.Label className="fw-semibold fs-13">Assigned Asset</Form.Label>
              <Form.Control value={editAssetLabel} disabled />
            </Form.Group>
          </Col>
        ) : isPrefilled ? (
          <Col md={12}>
            <Form.Group>
              <Form.Label className="fw-semibold fs-13">Assigned Asset</Form.Label>
              <Form.Control
                value={initialData?.assetLabel || `Assignment #${initialData.assignment}`}
                disabled
              />
            </Form.Group>
          </Col>
        ) : (
          <>
            <RHFCompanyField
              name="company"
              col={12}
              utilsApi={assetReturnRequestApi.getUtils}
              resetFieldsOnChange={['category_id', 'sub_category_id', 'assignment']}
              disabled={submitting}
            />

            <Col md={6}>
              <RHFDropdown
                control={form.control}
                name="category_id"
                type="erp_asset_category"
                label="Asset Category"
                required
                companyId={watchedCompany}
                utilsApi={assetReturnRequestApi.getUtils}
                onValueChange={() => {
                  form.setValue('sub_category_id', '');
                  form.setValue('assignment', '');
                }}
                disabled={submitting}
              />
            </Col>

            <Col md={6}>
              <RHFDropdown
                control={form.control}
                name="sub_category_id"
                type="erp_asset_return_sub_category"
                label="Sub Category"
                required
                companyId={watchedCompany}
                utilsApi={assetReturnRequestApi.getUtils}
                dependencies={{ category_id: watchedCategory }}
                onValueChange={() => form.setValue('assignment', '')}
                disabled={submitting}
              />
            </Col>

            <Col md={12}>
              <RHFDropdown
                control={form.control}
                name="assignment"
                type="erp_asset_return_assignment"
                label="Asset Assignment"
                required
                companyId={watchedCompany}
                utilsApi={assetReturnRequestApi.getUtils}
                dependencies={{
                  category_id: watchedCategory,
                  sub_category_id: watchedSubCategory,
                }}
                disabled={submitting}
              />
            </Col>
          </>
        )}

        <Col md={12}>
          <RHFTextInput
            control={form.control}
            name="condition"
            label="Condition at Return"
            required
            placeholder="e.g. Good working condition, minor cosmetic wear"
            disabled={submitting}
          />
        </Col>

        <Col md={12}>
          <RHFTextarea
            control={form.control}
            name="reason"
            label="Reason for Return"
            rows={3}
            required
            placeholder="Explain why you are returning this assigned asset..."
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
