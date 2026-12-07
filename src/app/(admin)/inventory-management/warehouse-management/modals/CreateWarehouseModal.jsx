'use client';

import { useEffect } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFSwitch,
  RHFTextInput,
  RHFTextarea,
  zodResolver,
} from '@/core';
import { warehouseApi } from '../utils/warehouseApi';
import {
  warehouseSchema,
  getDefaultWarehouseValues,
  normalizeWarehousePayload,
} from '../config/form.config';

export default function CreateWarehouseModal({
  show,
  onHide,
  record = null,
  company = '',
  companyId = '',
  initialFilters = {},
  onSubmit,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(record?.id);
  const propCompany = companyId || company || record?.company?.id || record?.company || '';

  const form = useForm({
    resolver: zodResolver(warehouseSchema),
    defaultValues: { ...getDefaultWarehouseValues(record, initialFilters), _company: propCompany },
  });

  const watchedCompany = form.watch('_company');
  const resolvedCompanyId = propCompany || watchedCompany || '';

  useEffect(() => {
    if (show) {
      form.reset({ ...getDefaultWarehouseValues(record, initialFilters), _company: propCompany });
    }
  }, [show, record, initialFilters, propCompany, form]);

  const handleValidSubmit = (values) => {
    const payload = normalizeWarehousePayload(values);
    onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Warehouse' : 'Create Warehouse'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:buildings-2-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Warehouse'}
      size="md"
      guideId={guideId}
    >
      <Row className="g-3">
        {!propCompany && (
          <RHFCompanyField
            name="_company"
            utilsApi={warehouseApi.getUtils}
            resetFieldsOnChange={['project', 'cost_center']}
            required
          />
        )}
        <Col md={12}>
          <RHFTextInput
            control={form.control}
            name="name"
            label="Warehouse Name"
            required
            placeholder="e.g. Main Warehouse"
            disabled={submitting}
          />
        </Col>

        <Col md={12}>
          <RHFDropdown
            name="warehouse_type"
            type="erp_inv_warehouse_type"
            label="Warehouse Type"
            required
            utilsApi={warehouseApi.getUtils}
            disabled={submitting}
          />
        </Col>

        <Col md={12}>
          <RHFDropdown
            name="project"
            type="erp_inv_warehouse_project"
            label="Project"
            required
            utilsApi={warehouseApi.getUtils}
            companyId={resolvedCompanyId}
            disabled={submitting || !resolvedCompanyId}
          />
        </Col>

        <Col md={12}>
          <RHFDropdown
            name="cost_center"
            type="erp_inv_warehouse_cost_center"
            label="Cost Center"
            placeholder="Select Cost Center (optional)…"
            utilsApi={warehouseApi.getUtils}
            companyId={resolvedCompanyId}
            disabled={submitting || !resolvedCompanyId}
          />
        </Col>

        <Col md={12}>
          <RHFTextarea
            control={form.control}
            name="address"
            label="Address"
            required
            rows={3}
            placeholder="Enter warehouse address…"
            disabled={submitting}
          />
        </Col>

        <Col md={12}>
          <RHFSwitch
            control={form.control}
            name="is_active"
            label="Is Active"
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
