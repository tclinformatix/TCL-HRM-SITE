'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFSearchableDropdown,
  RHFSwitch,
  RHFTextInput,
  handleFormError,
  showToast,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import useModuleUtils from '@/hooks/useModuleUtils';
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

  const { initLoading: utilsLoading, fetchEmployees } = useModuleUtils(
    businessUnitApi.utils,
    {
      employees: {
        default: {},
        deps: [show, companyId],
        paginated: true,
        singularKey: 'employee',
        searchParam: 'employee_search',
      },
    },
    {
      skipMount: true,
      companyId,
      useParamsObject: true,
    }
  );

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
          <RHFSearchableDropdown
            name="head"
            label="Business Unit Head"
            fetchOptions={fetchEmployees}
            initialLabel={
              record?.head_name || (record?.head ? `Head (ID: ${record.head})` : '')
            }
            placeholder="Select Head of Business Unit (optional)"
            showIcon={false}
            valueKey="employee_id"
            labelKey="{employee_full_name} ({employee_id})"
            disabled={utilsLoading}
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
