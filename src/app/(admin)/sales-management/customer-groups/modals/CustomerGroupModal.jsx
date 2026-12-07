'use client';

import React, { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFNumberInput,
  RHFSwitch,
  RHFTextInput,
  RHFTextarea,
  UniversalSearchableDropdown,
  showToast,
} from '@/core';
import { customerGroupsCrudApi } from '../../customers/utils/customerApi';
import {
  CUSTOMER_GROUP_SCHEMA,
  getCustomerGroupDefaults,
  toCustomerGroupPayload,
} from '../config/form.config';

const CustomerGroupModal = ({
  show = false,
  onHide = () => {},
  companyId = '',
  record = null,
  onSubmit = null,
  submitting = false,
  guideId = 'customer-groups.create',
}) => {
  const isEdit = Boolean(record?.id);

  const form = useForm({
    resolver: zodResolver(CUSTOMER_GROUP_SCHEMA),
    defaultValues: getCustomerGroupDefaults(null),
    mode: 'onBlur',
  });

  useEffect(() => {
    if (!show) return;
    form.reset(getCustomerGroupDefaults(record));
  }, [show, record, form]);

  const { data: lookupRes } = useQuery({
    queryKey: ['customer-groups-lookups', companyId],
    enabled: Boolean(show && companyId),
    staleTime: 60_000,
    queryFn: () => customerGroupsCrudApi.getLookups(companyId),
  });

  const termsOptions = useMemo(
    () =>
      (lookupRes?.data?.payment_terms || []).map((t) => ({
        value: String(t.id),
        label: t.name,
      })),
    [lookupRes]
  );

  const accountOptions = useMemo(
    () =>
      (lookupRes?.data?.accounts || []).map((a) => ({
        value: String(a.id),
        label: `${a.code} - ${a.name}`,
      })),
    [lookupRes]
  );

  const handleValidSubmit = async (values) => {
    if (!companyId) {
      showToast('Select a company first.', 'warning');
      return;
    }
    const payload = toCustomerGroupPayload(values, companyId);
    if (onSubmit) {
      await onSubmit(payload, form);
      return;
    }
    if (isEdit) {
      await customerGroupsCrudApi.update(record.id, payload);
      showToast('Customer group updated.', 'success');
    } else {
      await customerGroupsCrudApi.create(payload);
      showToast('Customer group created.', 'success');
    }
    onHide?.();
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Customer Group' : 'Add Customer Group'}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={Boolean(submitting || form.formState.isSubmitting)}
      submitLabel={isEdit ? 'Save Changes' : 'Create Group'}
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={4}>
          <RHFTextInput
            name="code"
            label="Code"
            placeholder="e.g. WHOLESALE"
            required
          />
        </Col>
        <Col md={8}>
          <RHFTextInput
            name="name"
            label="Name"
            placeholder="e.g. Wholesale Distributors"
            required
          />
        </Col>
        <Col md={6}>
          <Form.Label className="fs-12 fw-semibold">
            Default Payment Term
          </Form.Label>
          <Controller
            control={form.control}
            name="default_payment_term"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={termsOptions}
                value={field.value || ''}
                onChange={(val) => field.onChange(val ? String(val) : '')}
                placeholder="None"
                showIcon={false}
              />
            )}
          />
        </Col>
        <Col md={6}>
          <Form.Label className="fs-12 fw-semibold">
            Receivable Account
          </Form.Label>
          <Controller
            control={form.control}
            name="ar_account"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={accountOptions}
                value={field.value || ''}
                onChange={(val) => field.onChange(val ? String(val) : '')}
                placeholder="Sales configuration"
                showIcon={false}
              />
            )}
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput
            name="default_credit_limit"
            label="Default Credit Limit"
            min="0"
            step="0.01"
          />
        </Col>
        <Col md={6} className="d-flex align-items-end pb-1">
          <RHFSwitch name="is_active" label="Active" />
        </Col>
        <Col md={12}>
          <RHFTextarea
            name="description"
            label="Description"
            rows={2}
            placeholder="Optional description..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default CustomerGroupModal;
