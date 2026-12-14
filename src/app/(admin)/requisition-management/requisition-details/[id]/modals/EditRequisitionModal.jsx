'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  CrudModal,
  RHFDropdown,
  RHFDatePicker,
  RHFTextarea,
  useFeaturePermissions,
  zodResolver,
  todayDhaka,
  subAnchor,
} from '@/core';
import CreatableSearchSelect from '@/components/form/CreatableSearchSelect';
import { requisitionApi, unwrapMetadataPage } from '../../../requisition-list/utils/requisitionApi';
import { PRIORITY_OPTIONS } from '../../../requisition-list/utils/helper';
import {
  editRequisitionSchema,
  buildUpdateRequisitionPayload,
} from '../../../requisition-list/config/form.config';
import { costCenterApi } from '../../../../accounting/accounting-configuration/utils/costCenterApi';
import { warehouseApi } from '../../../../inventory-management/warehouse-management/utils/warehouseApi';

const toWarehouseOpt = (w) => ({ value: String(w.id), label: `${w.name} (${w.code})` });
const toCostCenterOpt = (c) => ({
  value: String(c.id),
  label: c.cost_center_name + (c.short_name ? ` (${c.short_name})` : ''),
});

export default function EditRequisitionModal({
  show,
  onHide,
  onSave,
  onSubmit,
  requisition: propRequisition,
  record = null,
  submitting = false,
  error = '',
  guideId,
}) {
  const requisition = propRequisition || record;
  const today = todayDhaka();
  const companyId = requisition?.company_id;

  const form = useForm({
    resolver: zodResolver(editRequisitionSchema),
    defaultValues: {
      priority: 'MEDIUM',
      cost_center: '',
      from_store: '',
      to_store: '',
      description: '',
      remarks: '',
      required_by_date: '',
      expected_delivery_date: '',
    },
  });

  const requiredByDate = useWatch({ control: form.control, name: 'required_by_date' });

  const [fromWarehouses, setFromWarehouses] = useState([]);
  const [toWarehouses, setToWarehouses] = useState([]);
  const [costCenters, setCostCenters] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const projectIdRef = useRef(null);

  const { can: ccPerms } = useFeaturePermissions('accounting-configuration', ['create']);
  const { can: whPerms } = useFeaturePermissions('warehouse-management', ['create']);

  useEffect(() => {
    if (show && requisition) {
      form.reset({
        priority: requisition.priority || 'MEDIUM',
        cost_center: requisition.cost_center ? String(requisition.cost_center) : '',
        from_store: requisition.from_store ? String(requisition.from_store) : '',
        to_store: requisition.to_store ? String(requisition.to_store) : '',
        description: requisition.description || '',
        remarks: requisition.remarks || '',
        required_by_date: requisition.required_by_date || '',
        expected_delivery_date: requisition.expected_delivery_date || '',
      });
      projectIdRef.current = requisition.project_id ?? null;
    }
  }, [show, requisition, form]);

  // Load warehouses & cost centers via explicit MetadataBuilder flags
  useEffect(() => {
    if (!show || !companyId) return;
    let cancelled = false;
    setLoadingOptions(true);

    const params = {
      company_id: companyId,
      company_warehouse: 'true',
      warehouse: 'true',
      ...(requisition?.project_code
        ? {
            project_code: requisition.project_code,
            cost_center: 'true',
            projects: 'true',
          }
        : {}),
    };

    requisitionApi
      .getUtils(params)
      .then((utilsData) => {
        if (cancelled) return;
        const companyWhs = unwrapMetadataPage(utilsData?.company_warehouse).map(toWarehouseOpt);
        const toWhs = unwrapMetadataPage(utilsData?.warehouse).map(toWarehouseOpt);
        const ccs = unwrapMetadataPage(utilsData?.cost_center).map(toCostCenterOpt);
        const projs = unwrapMetadataPage(utilsData?.projects);

        if (!projectIdRef.current && requisition?.project_code) {
          const match = projs.find((p) => p.project_code === requisition.project_code);
          projectIdRef.current = match?.project_id ?? null;
        }

        setFromWarehouses(companyWhs);
        setToWarehouses(toWhs.length ? toWhs : companyWhs);
        setCostCenters(ccs);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingOptions(false);
      });

    return () => {
      cancelled = true;
    };
  }, [show, requisition?.project_code, companyId]);

  const handleCreateCostCenter = async (values) => {
    const payload = {
      cost_center_name: values.cost_center_name,
      short_name: values.short_name || undefined,
      ...(projectIdRef.current ? { cost_center_project: projectIdRef.current } : {}),
    };
    const res = await costCenterApi.create(payload, companyId);
    const created = res?.data || res;
    const opt = toCostCenterOpt(created);
    setCostCenters((prev) => [opt, ...prev.filter((o) => o.value !== opt.value)]);
    return String(created.id);
  };

  const handleCreateWarehouse = async (values) => {
    const created = await warehouseApi.create({
      name: values.name,
      project: projectIdRef.current,
      warehouse_type: 'SITE',
    });
    const opt = toWarehouseOpt(created);
    setFromWarehouses((prev) => [opt, ...prev.filter((o) => o.value !== opt.value)]);
    setToWarehouses((prev) => [opt, ...prev.filter((o) => o.value !== opt.value)]);
    return String(created.id);
  };

  const handleValidSubmit = async (values) => {
    const payload = buildUpdateRequisitionPayload(values);
    const handler = onSubmit || onSave;
    await handler?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Requisition"
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
      guideId={guideId}
    >
      {error && (
        <Alert variant="danger" className="py-2 mb-3">
          {error}
        </Alert>
      )}

      <div className="p-2 rounded border bg-light mb-3">
        <small
          className="text-muted d-block mb-1"
          style={{ fontSize: '0.7rem', textTransform: 'uppercase', fontWeight: 600 }}
        >
          Project
        </small>
        <span className="fw-medium">{requisition?.project_name || '—'}</span>
        {requisition?.project_short_name && (
          <small className="text-muted ms-2">({requisition.project_short_name})</small>
        )}
      </div>

      <Row className="g-3">
        <Col md={6} {...subAnchor(guideId, 'field.priority')}>
          <RHFDropdown
            name="priority"
            type="erp_requisition_priority"
            options={PRIORITY_OPTIONS}
            label="Priority"
            placeholder="Select priority…"
            required
            isClearable={false}
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.cost_center')}>
          <Controller
            name="cost_center"
            control={form.control}
            render={({ field, fieldState: { error: fieldError } }) => (
              <CreatableSearchSelect
                label="Cost Center"
                name="cost_center"
                required
                value={field.value}
                onChange={(e) => field.onChange(e?.target ? e.target.value : e)}
                options={costCenters}
                loading={loadingOptions}
                placeholder="Select cost center…"
                disabled={submitting || loadingOptions}
                isInvalid={Boolean(fieldError)}
                errorMessage={fieldError?.message}
                canCreate={Boolean(ccPerms?.create)}
                createTitle="New Cost Center"
                addButtonTitle="Create cost center"
                entityLabel="cost center"
                fields={[
                  { name: 'cost_center_name', label: 'Name', placeholder: 'e.g. Site Office', required: true },
                  { name: 'short_name', label: 'Short Name', placeholder: 'e.g. SO', required: false },
                ]}
                onCreate={handleCreateCostCenter}
              />
            )}
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.from_store')}>
          <Controller
            name="from_store"
            control={form.control}
            render={({ field }) => (
              <CreatableSearchSelect
                label="From Store"
                name="from_store"
                value={field.value}
                onChange={(e) => field.onChange(e?.target ? e.target.value : e)}
                options={fromWarehouses}
                loading={loadingOptions}
                placeholder="Vendor purchase (no store)"
                disabled={submitting || loadingOptions}
                canCreate={Boolean(whPerms?.create && projectIdRef.current)}
                createTitle="New Warehouse"
                addButtonTitle="Create warehouse"
                entityLabel="warehouse"
                fields={[{ name: 'name', label: 'Warehouse Name', placeholder: 'e.g. Main Site Store', required: true }]}
                onCreate={handleCreateWarehouse}
              />
            )}
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.to_store')}>
          <Controller
            name="to_store"
            control={form.control}
            render={({ field, fieldState: { error: fieldError } }) => (
              <CreatableSearchSelect
                label="To Store"
                required
                name="to_store"
                value={field.value}
                onChange={(e) => field.onChange(e?.target ? e.target.value : e)}
                options={toWarehouses}
                loading={loadingOptions}
                placeholder="Select store…"
                disabled={submitting || loadingOptions}
                isInvalid={Boolean(fieldError)}
                errorMessage={fieldError?.message}
                canCreate={Boolean(whPerms?.create && projectIdRef.current)}
                createTitle="New Warehouse"
                addButtonTitle="Create warehouse"
                entityLabel="warehouse"
                fields={[{ name: 'name', label: 'Warehouse Name', placeholder: 'e.g. Main Site Store', required: true }]}
                onCreate={handleCreateWarehouse}
              />
            )}
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.required_by_date')}>
          <RHFDatePicker
            name="required_by_date"
            label="Required By"
            minDate={today}
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.expected_delivery_date')}>
          <RHFDatePicker
            name="expected_delivery_date"
            label="Expected Delivery"
            minDate={requiredByDate || today}
          />
        </Col>

        <Col xs={12} {...subAnchor(guideId, 'field.description')}>
          <RHFTextarea
            name="description"
            label="Description"
            placeholder="Optional description…"
            rows={2}
          />
        </Col>

        <Col xs={12} {...subAnchor(guideId, 'field.remarks')}>
          <RHFTextarea
            name="remarks"
            label="Remarks"
            placeholder="Optional remarks…"
            rows={2}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
