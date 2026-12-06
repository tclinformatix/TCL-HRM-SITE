'use client';

import { useEffect, useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFDatePicker,
  RHFDropdown,
  RHFTextInput,
  RHFTextarea,
  showToast,
  zodResolver,
} from '@/core';
import { grnApi } from '../utils/grnApi';
import { createGrnEditSchema } from '../config/form.config';
import useTransportRate from '../hooks/useTransportRate';
import TransportRateField from '../components/TransportRateField';

export function GrnEditHeaderModal({
  show,
  onHide,
  record = null,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const companyId = record?.company_id || record?.company || '';
  const isEmployeeSettled = record?.settlement_mode === 'EMPLOYEE';
  const isGeneralReceipt = record?.source_type === 'REQUISITION_GENERAL';
  const challanRequired = !isGeneralReceipt && !isEmployeeSettled;

  const schema = useMemo(() => createGrnEditSchema({ requireChallan: challanRequired }), [challanRequired]);

  const defaultValues = useMemo(
    () => ({
      challan_no: record?.challan_no || '',
      receive_date: record?.receive_date || '',
      warehouse_id: String(record?.warehouse || ''),
      transport_cost_currency_id:
        record?.transport_cost_currency_id ||
        (typeof record?.transport_cost_currency === 'object'
          ? record?.transport_cost_currency?.id
          : record?.transport_cost_currency) ||
        '',
      remarks: record?.remarks || '',
    }),
    [record]
  );

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const { reset, watch } = form;
  const currencyId = watch('transport_cost_currency_id');
  const receiveDate = watch('receive_date');

  useEffect(() => {
    if (show) {
      reset(defaultValues);
    }
  }, [show, defaultValues, reset]);

  const transportRate = useTransportRate(show ? companyId : null, currencyId, receiveDate);

  const handleFormSubmit = async (values) => {
    if (transportRate.error) {
      showToast(transportRate.error, 'warning');
      return;
    }

    const payload = {
      challan_no: values.challan_no?.trim() || null,
      receive_date: values.receive_date,
      warehouse_id: values.warehouse_id,
      transport_cost_currency_id: values.transport_cost_currency_id
        ? Number(values.transport_cost_currency_id)
        : null,
      remarks: values.remarks?.trim() || null,
    };

    await onSubmit(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && onHide?.()}
      title={`Edit Materials Received${record?.grn_no ? ` (${record.grn_no})` : ''}`}
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
      guideId={guideId}
    >
      <Row className="gy-3">
        {!isEmployeeSettled && (
          <Col md={6}>
            <RHFTextInput
              name="challan_no"
              label="Challan Number"
              required={challanRequired}
              placeholder="e.g. CH-2026-001"
            />
          </Col>
        )}

        <Col md={6}>
          <RHFDatePicker
            name="receive_date"
            label="Receive Date"
            required
            max={new Date().toLocaleDateString('en-CA')}
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="warehouse_id"
            type="erp_inv_grn_warehouse"
            utilsApi={grnApi.getUtils}
            companyId={companyId}
            label="Warehouse"
            required
            initialLabel={
              record?.warehouse_name
                ? record?.warehouse_code
                  ? `${record.warehouse_code} — ${record.warehouse_name}`
                  : record.warehouse_name
                : ''
            }
            disabled={!companyId}
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="transport_cost_currency_id"
            type="erp_inv_currency"
            utilsApi={grnApi.getUtils}
            companyId={companyId}
            label="Transport Cost Currency"
            initialLabel={
              typeof record?.transport_cost_currency === 'object'
                ? record?.transport_cost_currency?.code || ''
                : record?.transport_cost_currency_code || ''
            }
            disabled={!companyId}
          />
        </Col>

        <Col md={6}>
          <TransportRateField {...transportRate} />
        </Col>

        <Col xs={12}>
          <RHFTextarea
            name="remarks"
            label="Remarks"
            rows={2}
            placeholder="Enter remarks…"
          />
        </Col>
      </Row>
    </CrudModal>
  );
}

export default GrnEditHeaderModal;
