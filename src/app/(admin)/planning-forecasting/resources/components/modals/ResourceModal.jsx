'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFSwitch,
  RHFTextInput,
  ceilTo3Decimals,
  handleFormError,
  showToast,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import { resourceApi } from '../../utils/resourceApi';

const optionalRef = z.union([z.string(), z.number(), z.null(), z.undefined()]).optional().default('');

export const resourcePoolSchema = z.object({
  resource_type: z.string().default('machine'),
  name: z.string().trim().min(1, 'Name is required'),
  code: z.string().optional().default(''),
  status: z.string().default('active'),
  capacity_per_day: optionalRef,
  is_consumable: z.boolean().default(false),
  reference_source: z.string().default('internal'),
  reference_id: z.string().optional().default(''),
  employee: optionalRef,
  unit_of_measure: optionalRef,
  default_calendar: optionalRef,
  home_location_ref: optionalRef,
  department_ref: optionalRef,
});

export default function ResourceModal({
  show,
  onHide,
  record = null,
  resourceTypeOptions = [],
  statusOptions = [],
  referenceSourceOptions = [],
  employeeOptions = [],
  uomOptions = [],
  calendarOptions = [],
  locationOptions = [],
  departmentOptions = [],
  onSuccess,
  router,
}) {
  const isEdit = Boolean(record);
  const { companyId } = useWorkspaceScope();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(resourcePoolSchema),
    defaultValues: {
      resource_type: 'machine',
      name: '',
      code: '',
      status: 'active',
      capacity_per_day: '',
      is_consumable: false,
      reference_source: 'internal',
      reference_id: '',
      employee: '',
      unit_of_measure: '',
      default_calendar: '',
      home_location_ref: '',
      department_ref: '',
    },
  });

  const { reset } = form;

  useEffect(() => {
    if (!show) return;
    const defaultType = resourceTypeOptions[0]?.value || 'machine';
    const defaultStatus = statusOptions[0]?.value || 'active';
    const defaultRefSource = referenceSourceOptions[0]?.value || 'internal';

    reset({
      resource_type: record?.resource_type || defaultType,
      name: record?.name || '',
      code: record?.code || '',
      status: record?.status || defaultStatus,
      capacity_per_day:
        record?.capacity_per_day !== null && record?.capacity_per_day !== undefined
          ? ceilTo3Decimals(record.capacity_per_day).toFixed(3)
          : '',
      is_consumable: record?.is_consumable ?? false,
      reference_source: record?.reference_source || defaultRefSource,
      reference_id: record?.reference_id || '',
      employee: record?.employee?.employee_id || record?.employee || '',
      unit_of_measure: record?.unit_of_measure?.id || record?.unit_of_measure || '',
      default_calendar: record?.default_calendar?.id || record?.default_calendar || '',
      home_location_ref: record?.home_location_ref?.id || record?.home_location_ref || '',
      department_ref:
        record?.department_ref?.employee_department_id ||
        record?.department_ref?.id ||
        record?.department_ref ||
        '',
    });
  }, [show, record, resourceTypeOptions, statusOptions, referenceSourceOptions, reset]);

  const handleValidatedSubmit = async (values) => {
    setSubmitting(true);
    try {
      const hasCap =
        values.capacity_per_day !== '' &&
        values.capacity_per_day !== null &&
        values.capacity_per_day !== undefined;
      const body = {
        resource_type: values.resource_type,
        name: values.name.trim(),
        code: values.code?.trim() || undefined,
        status: values.status,
        capacity_per_day: hasCap ? ceilTo3Decimals(values.capacity_per_day) : null,
        is_consumable: Boolean(values.is_consumable),
        reference_source: values.reference_source || 'internal',
        reference_id: values.reference_id?.trim() || null,
        employee: values.employee || null,
        unit_of_measure: values.unit_of_measure || null,
        default_calendar: values.default_calendar || null,
        home_location_ref: values.home_location_ref || null,
        department_ref: values.department_ref || null,
      };
      if (isEdit) {
        await resourceApi.update(record.id, body);
        showToast('Resource updated.', 'success');
        onSuccess?.();
      } else {
        const response = await resourceApi.create({ company: companyId, ...body });
        const createdObj = response?.data || response;
        showToast('Resource created.', 'success');
        if (createdObj?.id && router) {
          router.push(
            `/planning-forecasting/resources/${createdObj.id}${
              companyId ? `?company_id=${companyId}` : ''
            }`
          );
        } else {
          onSuccess?.();
        }
      }
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallbackMessage: 'Failed to save resource.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      form={form}
      onSubmit={handleValidatedSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save' : 'Create'}
      title={isEdit ? 'Edit Resource' : 'Create Resource'}
    >
      <Row className="g-3">
        <Col md={8}>
          <RHFTextInput name="name" label="Name" autoFocus required />
        </Col>
        <Col md={4}>
          <RHFTextInput name="code" label="Code" placeholder="Optional" />
        </Col>

        <Col md={6}>
          <RHFSearchableDropdown
            name="resource_type"
            label="Type"
            options={resourceTypeOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="status"
            label="Status"
            options={statusOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>

        <Col md={6}>
          <RHFSearchableDropdown
            name="reference_source"
            label="Reference Source"
            options={referenceSourceOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={6}>
          <RHFTextInput name="reference_id" label="Reference ID" placeholder="Optional" />
        </Col>

        <Col md={6}>
          <RHFSearchableDropdown
            name="employee"
            label="Employee"
            options={employeeOptions}
            showIcon={false}
            placeholder="Select Employee..."
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="unit_of_measure"
            label="Unit of Measure"
            options={uomOptions}
            showIcon={false}
            placeholder="Select Unit of Measure..."
          />
        </Col>

        <Col md={6}>
          <RHFSearchableDropdown
            name="default_calendar"
            label="Default Calendar"
            options={calendarOptions}
            showIcon={false}
            placeholder="Select Default Calendar..."
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="home_location_ref"
            label="Home Location"
            options={locationOptions}
            showIcon={false}
            placeholder="Select Home Location..."
          />
        </Col>

        <Col md={6}>
          <RHFSearchableDropdown
            name="department_ref"
            label="Department"
            options={departmentOptions}
            showIcon={false}
            placeholder="Select Department..."
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput
            name="capacity_per_day"
            label="Capacity / day (hrs)"
            step="0.001"
          />
        </Col>

        <Col md={6} className="d-flex align-items-end">
          <RHFSwitch name="is_consumable" label="Consumable" />
        </Col>
      </Row>
    </CrudModal>
  );
}
