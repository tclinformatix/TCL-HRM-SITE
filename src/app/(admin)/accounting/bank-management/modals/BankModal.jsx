'use client';

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFSearchableDropdown,
  RHFTextInput,
  RHFTextarea,
  zodResolver,
} from '@/core';
import { BANK_STATUS_OPTIONS } from '../utils/helper';

export const bankFormSchema = z.object({
  name: z.string().trim().min(1, 'Bank name is required').max(200),
  short_name: z.string().trim().min(1, 'Short name is required').max(100),
  swift_code: z.string().max(20).optional().default(''),
  country: z.string().max(80).optional().default(''),
  status: z.string().default('ACTIVE'),
  contact_information: z.string().optional().default(''),
  address: z.string().optional().default(''),
});

const EMPTY = {
  name: '',
  short_name: '',
  swift_code: '',
  country: '',
  status: 'ACTIVE',
  contact_information: '',
  address: '',
};

const BankModal = ({
  show,
  mode = 'create',
  bank,
  companyId,
  onHide,
  onSave,
  submitting = false,
  error = '',
}) => {
  const form = useForm({
    resolver: zodResolver(bankFormSchema),
    defaultValues: EMPTY,
  });

  const { reset } = form;

  useEffect(() => {
    if (!show) return;
    if (mode === 'edit' && bank) {
      reset({
        name: bank.name || '',
        short_name: bank.short_name || '',
        swift_code: bank.swift_code || '',
        country: bank.country || '',
        status: bank.status || 'ACTIVE',
        contact_information: bank.contact_information || '',
        address: bank.address || '',
      });
    } else {
      reset(EMPTY);
    }
  }, [show, mode, bank, reset]);

  const handleValidatedSubmit = async (values) => {
    const payload = { ...values };
    if (mode === 'create') payload.company = companyId;
    await onSave(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={mode === 'edit' ? 'Edit Bank' : 'Add Bank'}
      size="lg"
      form={form}
      onSubmit={handleValidatedSubmit}
      submitting={submitting}
      submitLabel={mode === 'edit' ? 'Save Changes' : 'Create Bank'}
    >
      {error && (
        <Alert variant="danger" className="py-2 mb-3">
          {error}
        </Alert>
      )}
      <Row className="g-3">
        <Col md={6}>
          <RHFTextInput
            name="name"
            label="Bank Name"
            maxLength={200}
            required
          />
        </Col>
        <Col md={6}>
          <RHFTextInput
            name="short_name"
            label="Short Name"
            maxLength={100}
            required
          />
        </Col>
        <Col md={6}>
          <RHFTextInput
            name="swift_code"
            label="SWIFT Code"
            maxLength={20}
          />
        </Col>
        <Col md={6}>
          <RHFTextInput
            name="country"
            label="Country"
            maxLength={80}
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="status"
            label="Status"
            options={BANK_STATUS_OPTIONS}
          />
        </Col>
        <Col md={6}>
          <RHFTextInput
            name="contact_information"
            label="Contact Information"
          />
        </Col>
        <Col md={12}>
          <RHFTextarea
            name="address"
            label="Address"
            rows={2}
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default BankModal;
