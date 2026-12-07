'use client';

import React, { useEffect, useMemo } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Col, Form, Row, Table } from 'react-bootstrap';
import {
  AppButton,
  CrudModal,
  RHFNumberInput,
  RHFSwitch,
  RHFTextInput,
  showToast,
} from '@/core';
import { paymentTermsCrudApi } from '../../customers/utils/customerApi';
import {
  PAYMENT_TERM_SCHEMA,
  getPaymentTermDefaults,
  toPaymentTermPayload,
} from '../config/form.config';

const PaymentTermModal = ({
  show = false,
  onHide = () => {},
  companyId = '',
  record = null,
  onSubmit = null,
  submitting = false,
  guideId = 'payment-terms.create',
}) => {
  const isEdit = Boolean(record?.id);

  const form = useForm({
    resolver: zodResolver(PAYMENT_TERM_SCHEMA),
    defaultValues: getPaymentTermDefaults(null),
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'installments',
  });

  const watchedInstallments =
    useWatch({ control, name: 'installments' }) || [];

  useEffect(() => {
    if (!show) return;
    reset(getPaymentTermDefaults(record));
  }, [show, record, reset]);

  const installmentTotal = useMemo(
    () =>
      watchedInstallments.reduce(
        (sum, row) => sum + Number(row?.percent || 0),
        0
      ),
    [watchedInstallments]
  );

  const handleValidSubmit = async (values) => {
    if (!companyId) {
      showToast('Select a company first.', 'warning');
      return;
    }
    const payload = toPaymentTermPayload(values, companyId);
    if (onSubmit) {
      await onSubmit(payload, form);
      return;
    }
    if (isEdit) {
      await paymentTermsCrudApi.update(record.id, payload);
      showToast('Payment term updated.', 'success');
    } else {
      await paymentTermsCrudApi.create(payload);
      showToast('Payment term created.', 'success');
    }
    onHide?.();
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Payment Term' : 'Add Payment Term'}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={Boolean(submitting || isSubmitting)}
      submitLabel={isEdit ? 'Save Changes' : 'Create Term'}
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={4}>
          <RHFTextInput
            name="code"
            label="Code"
            placeholder="e.g. NET30"
            required
          />
        </Col>
        <Col md={8}>
          <RHFTextInput
            name="name"
            label="Name"
            placeholder="e.g. Net 30"
            required
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="due_days"
            label="Due After (days)"
            min="0"
            disabled={fields.length > 0}
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="discount_percent"
            label="Early-payment Discount %"
            min="0"
            max="100"
            step="0.01"
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="discount_days"
            label="If Paid Within (days)"
            min="0"
          />
        </Col>

        <Col md={12}>
          <div className="d-flex justify-content-between align-items-center mb-2">
            <span className="fs-12 fw-semibold">
              Instalments{' '}
              <span className="text-muted fw-normal">
                (optional — split the invoice into parts)
              </span>
            </span>
            {fields.length > 0 && (
              <span
                className={`fs-12 font-monospace ${
                  Math.abs(installmentTotal - 100) > 0.0005
                    ? 'text-danger'
                    : 'text-success'
                }`}
              >
                Total {installmentTotal}%
              </span>
            )}
          </div>

          {errors.installments?.message && (
            <Alert variant="danger" className="py-1 px-2 fs-12 mb-2">
              {errors.installments.message}
            </Alert>
          )}

          {fields.length > 0 && (
            <Table bordered size="sm" className="align-middle fs-13 mb-2">
              <thead className="table-light">
                <tr>
                  <th>#</th>
                  <th>Percent</th>
                  <th>Due after (days)</th>
                  <th style={{ width: 50 }} />
                </tr>
              </thead>
              <tbody>
                {fields.map((row, i) => (
                  <tr key={row.id}>
                    <td>{i + 1}</td>
                    <td>
                      <Controller
                        control={control}
                        name={`installments.${i}.percent`}
                        render={({ field }) => (
                          <Form.Control
                            size="sm"
                            type="number"
                            min="0"
                            max="100"
                            value={field.value ?? ''}
                            onChange={(e) => field.onChange(e.target.value)}
                          />
                        )}
                      />
                    </td>
                    <td>
                      <Controller
                        control={control}
                        name={`installments.${i}.due_days`}
                        render={({ field }) => (
                          <Form.Control
                            size="sm"
                            type="number"
                            min="0"
                            value={field.value ?? ''}
                            onChange={(e) => field.onChange(e.target.value)}
                          />
                        )}
                      />
                    </td>
                    <td className="text-center">
                      <AppButton
                        size="sm"
                        variant="soft-danger"
                        icon="solar:trash-bin-trash-broken"
                        onClick={() => remove(i)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}

          <AppButton
            size="sm"
            variant="soft-primary"
            icon="solar:add-circle-broken"
            onClick={() => append({ percent: '', due_days: '0' })}
          >
            Add Instalment
          </AppButton>
        </Col>

        <Col md={12}>
          <RHFSwitch name="is_active" label="Active" />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default PaymentTermModal;
