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
import { stockTransferApi } from '../utils/stockTransferApi';
import {
  STOCK_TRANSFER_CREATE_SCHEMA,
  STOCK_TRANSFER_EDIT_SCHEMA,
  getStockTransferDefaultValues,
} from '../config/form.config';

export function StockTransferCreateModal({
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

  const defaultValues = useMemo(() => getStockTransferDefaultValues(record), [record]);

  const form = useForm({
    resolver: zodResolver(isEdit ? STOCK_TRANSFER_EDIT_SCHEMA : STOCK_TRANSFER_CREATE_SCHEMA),
    defaultValues,
  });

  const { reset, setValue, watch } = form;
  const watchedCompany = watch('company');
  const effectiveCompanyId = watchedCompany || companyId || record?.company || '';
  const watchedDestWh = watch('destination_warehouse_id');
  const watchedSrcWh = watch('source_warehouse_id');
  const watchedIsProjectStore = watch('is_project_store');
  const watchedReqId = watch('requisition_id');

  const reqDeps = useMemo(
    () => (watchedDestWh ? { destination_warehouse_id: watchedDestWh } : {}),
    [watchedDestWh]
  );

  useEffect(() => {
    if (show) {
      const defaults = getStockTransferDefaultValues(record);
      reset({
        ...defaults,
        company: defaults.company || form.getValues('company') || '',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, record]);

  const isSameWarehouse =
    watchedSrcWh && watchedDestWh && String(watchedSrcWh) === String(watchedDestWh);

  const handleFormSubmit = async (values) => {
    const isRequisitionTransfer = !isEdit && Boolean(values.is_project_store && values.requisition_id);
    const payload = isRequisitionTransfer
      ? {
          requisition_id: values.requisition_id,
          transfer_date: values.transfer_date || undefined,
          reason: values.reason?.trim() || undefined,
          remarks: values.remarks?.trim() || undefined,
        }
      : {
          source_warehouse_id: values.source_warehouse_id,
          destination_warehouse_id: values.destination_warehouse_id,
          transfer_date: values.transfer_date || undefined,
          reason: values.reason?.trim() || undefined,
          remarks: values.remarks?.trim() || undefined,
          ...(isEdit ? {} : { lines: [] }),
        };

    if (typeof onSubmit === 'function') {
      await onSubmit(payload, form);
      return;
    }

    setInternalSubmitting(true);
    try {
      const res = isRequisitionTransfer
        ? await stockTransferApi.createFromRequisition(payload)
        : await stockTransferApi.create(payload);
      showToast(res?.message || 'Stock Transfer created successfully.', 'success');
      const newId = res?.data?.id || res?.id;
      handleClose();
      if (onSubmitSuccess) {
        onSubmitSuccess(newId);
      } else if (newId) {
        router.push(`/inventory-management/stock-transfer/${newId}?company=${effectiveCompanyId}`);
      }
    } catch (err) {
      handleFormError(err, form, 'Failed to create Stock Transfer.');
    } finally {
      setInternalSubmitting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && handleClose()}
      title={isEdit ? 'Edit Stock Transfer Header' : 'Create Stock Transfer'}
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
            utilsApi={stockTransferApi.getUtils}
            resetFieldsOnChange={[
              'destination_warehouse_id',
              'source_warehouse_id',
              'requisition_id',
            ]}
            disabled={submitting}
          />
        )}

        <Col xs={12}>
          <RHFDropdown
            name="destination_warehouse_id"
            type="erp_inv_transfer_dest_wh"
            utilsApi={stockTransferApi.getUtils}
            companyId={effectiveCompanyId}
            label="Destination Warehouse"
            required
            disabled={!effectiveCompanyId}
            resetFieldsOnChange={isEdit ? [] : ['requisition_id']}
            initialLabel={
              record?.destination_warehouse_name
                ? record?.destination_warehouse_code
                  ? `${record.destination_warehouse_code} — ${record.destination_warehouse_name}`
                  : record.destination_warehouse_name
                : ''
            }
            onValueChange={(_, opt) => {
              if (isEdit) return;
              const isProject = Boolean(opt?.raw?.project_id);
              setValue('is_project_store', isProject, { shouldValidate: false });
              if (!isProject) {
                setValue('requisition_id', '', { shouldValidate: false });
              }
            }}
          />
        </Col>

        {!isEdit && watchedIsProjectStore && (
          <Col xs={12}>
            <RHFDropdown
              name="requisition_id"
              type="erp_inv_transfer_req"
              utilsApi={stockTransferApi.getUtils}
              companyId={effectiveCompanyId}
              dependencies={reqDeps}
              label="Approved Requisition"
              required
              disabled={!effectiveCompanyId || !watchedDestWh}
              onValueChange={(_, opt) => {
                if (opt?.raw?.from_store_id) {
                  setValue('source_warehouse_id', String(opt.raw.from_store_id), {
                    shouldValidate: true,
                  });
                }
              }}
            />
            <div className="text-muted fs-11 mt-1">
              This destination belongs to a project store, so the transfer must fulfil an approved
              requisition. Source store and items are taken from the requisition.
            </div>
          </Col>
        )}

        <Col xs={12}>
          <RHFDropdown
            name="source_warehouse_id"
            type="erp_inv_transfer_src_wh"
            utilsApi={stockTransferApi.getUtils}
            companyId={effectiveCompanyId}
            label="Source Warehouse"
            required
            disabled={!effectiveCompanyId || (!isEdit && Boolean(watchedIsProjectStore && watchedReqId))}
            initialLabel={
              record?.source_warehouse_name
                ? record?.source_warehouse_code
                  ? `${record.source_warehouse_code} — ${record.source_warehouse_name}`
                  : record.source_warehouse_name
                : ''
            }
          />
          {isSameWarehouse && (
            <div className="text-danger fs-11 mt-1">
              Destination warehouse must differ from source warehouse.
            </div>
          )}
        </Col>

        <Col xs={12}>
          <RHFDatePicker
            name="transfer_date"
            label="Transfer Date"
            required
            max={todayDhaka()}
          />
        </Col>

        <Col xs={12}>
          <RHFTextInput
            name="reason"
            label="Reason"
            placeholder="Enter reason for stock transfer"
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

export default StockTransferCreateModal;
