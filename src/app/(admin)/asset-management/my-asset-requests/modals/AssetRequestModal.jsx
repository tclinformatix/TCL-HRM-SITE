'use client';

import { useEffect } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDatePicker,
  RHFDropdown,
  RHFNumberInput,
  RHFTextarea,
  zodResolver,
} from '@/core';
import { useCurrentEmployee } from '@/hooks/useCurrentEmployee';
import { assetRequestApi } from '../utils/assetRequestApi';
import {
  assetRequestCreateSchema,
  assetRequestUpdateSchema,
  getDefaultAssetRequestValues,
  getTodayDhaka,
  normalizeAssetRequestPayload,
} from '../config/form.config';

export default function AssetRequestModal({
  show,
  onHide,
  record = null,
  companyId = '',
  onSubmit,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(record?.id);
  const { fullName, employeeId } = useCurrentEmployee();
  const fallbackCompanyId = companyId || '';

  const form = useForm({
    resolver: zodResolver(isEdit ? assetRequestUpdateSchema : assetRequestCreateSchema),
    defaultValues: getDefaultAssetRequestValues(record, fallbackCompanyId),
  });

  useEffect(() => {
    if (show) {
      form.reset(getDefaultAssetRequestValues(record, fallbackCompanyId));
    }
  }, [show, record, fallbackCompanyId, form]);

  const watchedCompany =
    form.watch('company') ||
    record?.company_information?.company_pk ||
    record?.company ||
    fallbackCompanyId;
  const watchedCategory = form.watch('category');
  const watchedRequestType = form.watch('request_type');
  const watchedDurationType = form.watch('duration_type');

  const handleValidSubmit = (values) => {
    const payload = normalizeAssetRequestPayload(values, { isEdit });
    onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Asset Request' : 'New Asset Request'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:document-add-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Draft'}
      size="lg"
      guideId={guideId}
    >
      {!isEdit && fullName && (
        <div className="alert alert-light border mb-3 py-2 px-3 fs-13">
          <strong>Requester:</strong> {fullName}
          {employeeId ? ` (${employeeId})` : ''}
        </div>
      )}

      <Row className="g-3">
        {isEdit ? (
          <>
            <RHFCompanyField
              name="company"
              col={12}
              isEdit={true}
              record={record}
              companyName={record?.company_information?.company_name}
              utilsApi={assetRequestApi.getUtils}
            />
            <Col md={6}>
              <Form.Group>
                <Form.Label className="fw-semibold fs-13">Category</Form.Label>
                <Form.Control
                  value={record?.sub_category?.category?.name || record?.category_name || '—'}
                  disabled
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label className="fw-semibold fs-13">Sub Category</Form.Label>
                <Form.Control
                  value={record?.sub_category?.name || record?.sub_category_name || '—'}
                  disabled
                />
              </Form.Group>
            </Col>
          </>
        ) : (
          <>
            <RHFCompanyField
              name="company"
              col={12}
              utilsApi={assetRequestApi.getUtils}
              resetFieldsOnChange={['category', 'sub_category', 'project']}
              required
              disabled={submitting}
            />
            <Col md={6}>
              <RHFDropdown
                control={form.control}
                name="category"
                type="erp_asset_category"
                label="Category"
                required
                companyId={watchedCompany}
                utilsApi={assetRequestApi.getUtils}
                onValueChange={() => form.setValue('sub_category', '')}
                disabled={submitting}
              />
            </Col>
            <Col md={6}>
              <RHFDropdown
                control={form.control}
                name="sub_category"
                type="erp_asset_request_sub_category"
                label="Sub Category"
                required
                companyId={watchedCompany}
                utilsApi={assetRequestApi.getUtils}
                dependencies={{ category_id: watchedCategory }}
                disabled={submitting}
              />
            </Col>
          </>
        )}

        <Col md={6}>
          <RHFDropdown
            control={form.control}
            name="request_type"
            type="erp_my_asset_request_type"
            label="Request Type"
            utilsApi={assetRequestApi.getUtils}
            isClearable={false}
            required
            onValueChange={(nextVal) => {
              if (nextVal !== 'PROJECT') {
                form.setValue('project', '');
              }
            }}
            disabled={submitting}
          />
        </Col>

        {watchedRequestType === 'PROJECT' && (
          <Col md={6}>
            <RHFDropdown
              control={form.control}
              name="project"
              type="erp_asset_project"
              label="Project"
              required
              companyId={watchedCompany}
              utilsApi={assetRequestApi.getUtils}
              disabled={submitting}
            />
          </Col>
        )}

        <Col md={6}>
          <RHFNumberInput
            control={form.control}
            name="quantity"
            label="Quantity"
            min={1}
            step={1}
            required
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFDatePicker
            control={form.control}
            name="required_date"
            label="Required Date"
            min={isEdit ? undefined : getTodayDhaka()}
            required
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            control={form.control}
            name="duration_type"
            type="erp_my_asset_duration_type"
            label="Duration Type"
            utilsApi={assetRequestApi.getUtils}
            isClearable={false}
            required
            onValueChange={(nextVal) => {
              if (nextVal !== 'TEMPORARY') {
                form.setValue('duration_months', '');
              }
            }}
            disabled={submitting}
          />
        </Col>

        {watchedDurationType === 'TEMPORARY' && (
          <Col md={6}>
            <RHFNumberInput
              control={form.control}
              name="duration_months"
              label="Duration (Months)"
              min={1}
              step={1}
              required
              disabled={submitting}
            />
          </Col>
        )}

        <Col md={12}>
          <RHFTextarea
            control={form.control}
            name="description"
            label="Description"
            rows={3}
            required
            placeholder="Describe the requested asset specifications and purpose..."
            disabled={submitting}
          />
        </Col>

        <Col md={12}>
          <RHFTextarea
            control={form.control}
            name="justification"
            label="Business Justification"
            rows={2}
            required
            placeholder="Provide operational justification for approval..."
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
