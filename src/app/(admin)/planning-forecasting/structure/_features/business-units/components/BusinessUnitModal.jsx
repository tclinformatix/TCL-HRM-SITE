'use client';

import React, { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  GlobalDropdown,
  IconifyIcon,
  RHFSwitch,
  RHFTextInput,
  handleFormError,
  readEventValue,
  showToast,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import { businessUnitApi } from '../../../utils/structureApi';

export const businessUnitSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  head: z.union([z.string(), z.number(), z.null(), z.undefined()]).optional().default(''),
  is_active: z.boolean().default(true),
});

const EMPTY = {
  name: '',
  head: '',
  is_active: true,
};

const BusinessUnitModal = ({ show, onHide, record = null, onSuccess = () => {} }) => {
  const isEdit = Boolean(record);
  const { companyId } = useWorkspaceScope();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(businessUnitSchema),
    defaultValues: EMPTY,
  });

  const { reset } = form;

  useEffect(() => {
    if (!show) return;
    reset({
      name: record?.name || '',
      head: record?.head ?? '',
      is_active: record?.is_active ?? true,
    });
  }, [show, record, reset]);

  const handleValidatedSubmit = async (values) => {
    setSubmitting(true);
    try {
      const body = {
        name: values.name.trim(),
        head: values.head || null,
        is_active: Boolean(values.is_active),
      };
      const res = isEdit
        ? await businessUnitApi.update(record.id, body)
        : await businessUnitApi.create({
            company: companyId,
            ...body,
          });
      showToast(`Business Unit ${isEdit ? 'updated' : 'created'}.`, 'success');
      onSuccess(res?.data || res);
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallbackMessage: 'Failed to save business unit.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="md"
      form={form}
      onSubmit={handleValidatedSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Business Unit'}
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:buildings-3-broken" className="fs-20" />
          {isEdit ? 'Edit Business Unit' : 'Create Business Unit'}
        </span>
      }
    >
      <Row className="g-3">
        {isEdit && record?.code && (
          <Col md={12}>
            <Form.Label className="fs-13 fw-semibold">Business Unit Code</Form.Label>
            <Form.Control value={record.code} disabled readOnly className="font-monospace bg-light" />
          </Col>
        )}

        <Col md={12}>
          <RHFTextInput
            name="name"
            label="Name"
            placeholder="e.g. PF-SEED Civil Engineering BU"
            autoFocus
            required
          />
        </Col>

        <Col md={12}>
          <Controller
            control={form.control}
            name="head"
            render={({ field }) => (
              <GlobalDropdown
                type="employee"
                utilsApi={businessUnitApi.utils}
                companyId={companyId}
                enabled={show}
                value={field.value}
                label="Business Unit Head"
                onChange={(e) => field.onChange(readEventValue(e))}
                initialLabel={
                  record?.head_name || (record?.head ? `Head (ID: ${record.head})` : '')
                }
                placeholder="Select Head of Business Unit (optional)"
                valueKey="employee_id"
                labelKey={(emp) =>
                  emp?.employee_full_name
                    ? `${emp.employee_full_name} (${emp.employee_id})`
                    : emp?.employee_id || ''
                }
                disabled={submitting}
              />
            )}
          />
        </Col>

        <Col md={12} className="pt-1">
          <RHFSwitch name="is_active" label="Mark this Business Unit as Active" />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default BusinessUnitModal;
