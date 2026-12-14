'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFSearchableDropdown,
  RHFSwitch,
  RHFTextInput,
  zodResolver,
} from '@/core';
import { costCenterApi } from '../../utils/costCenterApi';

const optionalIdSchema = z.union([z.string(), z.number(), z.null(), z.undefined()]).optional();

export const costCenterSchema = z.object({
  cost_center_name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(100, 'Name must be at most 100 characters'),
  short_name: z
    .string()
    .max(50, 'Short name must be at most 50 characters')
    .optional()
    .default(''),
  cost_center_type: optionalIdSchema,
  is_active: z.boolean().default(true),
  cost_center_location: optionalIdSchema,
  cost_center_project: optionalIdSchema,
  manager: optionalIdSchema,
  is_payroll_default: z.boolean().default(false),
});

const EMPTY = {
  cost_center_name: '',
  short_name: '',
  cost_center_type: '',
  is_active: true,
  cost_center_location: '',
  cost_center_project: '',
  manager: '',
  is_payroll_default: false,
};

const CostCenterModal = ({
  show,
  mode = 'create',
  costCenter,
  types = [],
  companyId,
  onHide,
  onSave,
  submitting = false,
  error = '',
}) => {
  const [locations, setLocations] = useState([]);
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [utilsLoading, setUtilsLoading] = useState(false);

  const form = useForm({
    resolver: zodResolver(costCenterSchema),
    defaultValues: EMPTY,
  });

  const { reset, watch, setValue } = form;
  const isActive = watch('is_active');
  const selectedLocation = watch('cost_center_location');

  useEffect(() => {
    if (!show) return;
    if (mode === 'edit' && costCenter) {
      reset({
        cost_center_name: costCenter.cost_center_name || '',
        short_name: costCenter.short_name || '',
        cost_center_type: costCenter.cost_center_type ?? '',
        is_active: costCenter.is_active ?? true,
        cost_center_location: costCenter.cost_center_location ?? '',
        cost_center_project: costCenter.cost_center_project ?? '',
        manager: costCenter.manager ?? '',
        is_payroll_default: costCenter.is_payroll_default ?? false,
      });
    } else {
      reset(EMPTY);
    }
  }, [show, mode, costCenter, reset]);

  useEffect(() => {
    if (!show || !companyId) return;
    let alive = true;
    (async () => {
      try {
        setUtilsLoading(true);
        const res = await costCenterApi.getUtils(companyId);
        if (!alive) return;
        setLocations(res?.locations || []);
        setProjects(res?.projects || []);
        setEmployees(res?.employees || []);
      } catch {
        if (!alive) return;
        setLocations([]);
        setProjects([]);
        setEmployees([]);
      } finally {
        if (alive) setUtilsLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [show, companyId]);

  const typeOptions = useMemo(
    () => types.map((t) => ({ label: t.type_name, value: t.id })),
    [types]
  );
  const locationOptions = useMemo(
    () => locations.map((l) => ({ label: l.location_name, value: l.id })),
    [locations]
  );
  const projectOptions = useMemo(
    () =>
      projects.map((p) => ({
        label: `${p.project_name} (${p.project_code})`,
        value: p.project_code,
      })),
    [projects]
  );
  const managerOptions = useMemo(
    () =>
      employees.map((e) => ({
        label: `${e.employee_full_name} (${e.employee_id})`,
        value: e.employee_id,
      })),
    [employees]
  );

  const handleValidatedSubmit = async (values) => {
    await onSave(
      {
        ...values,
        cost_center_type: values.cost_center_type || null,
        cost_center_location: values.cost_center_location || null,
        cost_center_project: values.cost_center_project || null,
        manager: values.manager || null,
      },
      form
    );
  };

  const title = mode === 'create' ? 'Add Cost Center' : 'Edit Cost Center';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      form={form}
      onSubmit={handleValidatedSubmit}
      submitting={submitting}
      submitLabel={mode === 'create' ? 'Create' : 'Update'}
      submitIcon={<IconifyIcon icon="solar:check-circle-broken" className="me-1" />}
      bodyStyle={{ maxHeight: 'calc(85vh - 130px)' }}
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:pie-chart-2-broken" />
          {title}
        </span>
      }
    >
      {error && (
        <Alert variant="danger" className="mb-3">
          <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
          {error}
        </Alert>
      )}

      <Row className="g-3 mb-3">
        <Col md={8}>
          <RHFTextInput
            name="cost_center_name"
            label="Name"
            placeholder="e.g., Head Office, Project Alpha"
            maxLength={100}
            required
          />
        </Col>
        <Col md={4}>
          <RHFTextInput
            name="short_name"
            label="Short Name"
            placeholder="e.g., HO"
            maxLength={50}
          />
        </Col>
      </Row>

      <Row className="g-3 mb-3">
        <Col md={8}>
          <RHFSearchableDropdown
            name="cost_center_type"
            label="Type"
            options={typeOptions}
            placeholder="Select type"
            showIcon={false}
            helperText="Manage the list of types from the “Types” button on the cost-center list."
          />
        </Col>
        <Col md={4}>
          <Form.Label className="fs-13 fw-semibold">Status</Form.Label>
          <div className="mt-2">
            <RHFSwitch
              name="is_active"
              label={isActive ? 'Active' : 'Inactive'}
              onChange={(checked) => {
                // Clearing active status removes any stale payroll default.
                if (!checked) setValue('is_payroll_default', false);
              }}
            />
          </div>
        </Col>
      </Row>

      <Row className="g-3">
        <Col md={4}>
          <RHFSearchableDropdown
            name="cost_center_location"
            label="Location"
            options={locationOptions}
            placeholder="Select location"
            showIcon={false}
            loading={utilsLoading}
            disabled={utilsLoading}
            onChange={(val) => {
              // is_payroll_default only applies to a centre tied to a location.
              if (!val) setValue('is_payroll_default', false);
            }}
          />
          {selectedLocation && (
            <div className="mt-2">
              <RHFSwitch
                name="is_payroll_default"
                label="Payroll default for this location"
                disabled={!isActive}
              />
            </div>
          )}
          <Form.Text className="text-muted small">
            Only needed where this location has more than one active cost centre — payroll charges
            salary to the default.
          </Form.Text>
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="cost_center_project"
            label="Project"
            options={projectOptions}
            placeholder="Select project"
            showIcon={false}
            loading={utilsLoading}
            disabled={utilsLoading}
          />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="manager"
            label="Manager"
            options={managerOptions}
            placeholder="Select manager"
            showIcon={false}
            loading={utilsLoading}
            disabled={utilsLoading}
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default CostCenterModal;
