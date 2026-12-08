'use client';

import { useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDatePicker,
  RHFDropdown,
  RHFTextInput,
  RHFTextarea,
  handleFormError,
  showToast,
  todayDhaka,
  zodResolver,
} from '@/core';
import { stockAdjustmentApi } from '../utils/stockAdjustmentApi';
import {
  STOCK_ADJUSTMENT_SCHEMA,
  getStockAdjustmentDefaultValues,
} from '../config/form.config';

export function StockAdjustmentCreateModal({
  show = true,
  onHide,
  onClose,
  onSubmit,
  onSubmitSuccess,
  companyId = '',
  record = null,
  submitting: externalSubmitting = false,
  guideId,
}) {
  const router = useRouter();
  const [internalSubmitting, setInternalSubmitting] = useState(false);
  const submitting = externalSubmitting || internalSubmitting;
  const isEdit = Boolean(record);
  const handleClose = onHide || onClose || (() => {});

  const defaultValues = useMemo(() => getStockAdjustmentDefaultValues(record), [record]);

  const form = useForm({
    resolver: zodResolver(STOCK_ADJUSTMENT_SCHEMA),
    defaultValues,
  });

  const { reset, watch } = form;
  const watchedCompany = watch('company');
  const effectiveCompanyId = watchedCompany || companyId || record?.company || '';

  useEffect(() => {
    if (show) {
      const defaults = getStockAdjustmentDefaultValues(record);
      reset({
        ...defaults,
        company: defaults.company || form.getValues('company') || '',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, record]);

  const handleFormSubmit = async (values) => {
    const payload = {
      warehouse_id: values.warehouse_id,
      cost_center_id: values.cost_center_id || undefined,
      adjustment_date: values.adjustment_date || undefined,
      reason_code: values.reason_code,
      reason: values.reason.trim(),
      remarks: values.remarks?.trim() || undefined,
      ...(isEdit ? {} : { lines: [] }),
    };

    if (typeof onSubmit === 'function') {
      await onSubmit(payload, form);
      return;
    }

    setInternalSubmitting(true);
    try {
      const res = await stockAdjustmentApi.create(payload);
      showToast('Stock Adjustment created successfully.', 'success');
      const newId = res?.data?.id || res?.id;
      handleClose();
      if (onSubmitSuccess) {
        onSubmitSuccess(newId);
      } else if (newId) {
        router.push(
          `/inventory-management/stock-adjustment/${newId}?company=${effectiveCompanyId}`
        );
      }
    } catch (err) {
      handleFormError(err, form, 'Failed to create Stock Adjustment.');
    } finally {
      setInternalSubmitting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && handleClose()}
      title={isEdit ? 'Edit Stock Adjustment Header' : 'Create Stock Adjustment'}
      size="md"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create'}
      submittingLabel={isEdit ? 'Saving…' : 'Creating…'}
      guideId={guideId}
    >
      <Row className="gy-3">
        {!isEdit && (
          <RHFCompanyField
            name="company"
            col={12}
            utilsApi={stockAdjustmentApi.getUtils}
            resetFieldsOnChange={['warehouse_id', 'cost_center_id', 'reason_code']}
            disabled={submitting}
          />
        )}

        <Col xs={12}>
          <RHFDropdown
            name="warehouse_id"
            type="erp_inv_adj_warehouse"
            utilsApi={stockAdjustmentApi.getUtils}
            companyId={effectiveCompanyId}
            label="Warehouse"
            required
            initialLabel={
              record?.warehouse_name
                ? record?.warehouse_code
                  ? `${record.warehouse_code} — ${record.warehouse_name}`
                  : record.warehouse_name
                : ''
            }
            disabled={!effectiveCompanyId}
          />
        </Col>

        <Col xs={12}>
          <RHFDropdown
            name="cost_center_id"
            type="erp_inv_warehouse_cost_center"
            utilsApi={stockAdjustmentApi.getUtils}
            companyId={effectiveCompanyId}
            label="Cost Center (Optional initially)"
            initialLabel={record?.cost_center_name || ''}
            disabled={!effectiveCompanyId}
          />
        </Col>

        <Col xs={12}>
          <RHFDatePicker
            name="adjustment_date"
            label="Adjustment Date"
            required
            max={todayDhaka()}
          />
        </Col>

        <Col xs={12}>
          <RHFDropdown
            name="reason_code"
            type="erp_inv_adj_reason"
            utilsApi={stockAdjustmentApi.getUtils}
            companyId={effectiveCompanyId}
            label="Reason Category"
            required
            initialLabel={record?.reason_code_display || ''}
            disabled={!effectiveCompanyId}
          />
          <div className="fs-11 text-muted mt-1">
            Drives the loss/gain account this adjustment posts to. Loss reasons (theft, damage,
            expiry…) may only write stock off.
          </div>
        </Col>

        <Col xs={12}>
          <RHFTextInput
            name="reason"
            label="Reason Details"
            required
            placeholder="What happened? e.g. pilferage detected during night shift"
          />
        </Col>

        <Col xs={12}>
          <RHFTextarea
            name="remarks"
            label="Remarks"
            rows={2}
            placeholder="Enter comments or remarks"
          />
        </Col>
      </Row>
    </CrudModal>
  );
}

export default StockAdjustmentCreateModal;
