'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFDatePicker,
  RHFTextarea,
  useFeaturePermissions,
  zodResolver,
  subAnchor,
  todayDhaka,
} from '@/core';
import CreatableSearchSelect from '@/components/form/CreatableSearchSelect';
import { PRIORITY_OPTIONS } from '../utils/helper';
import { requisitionApi, unwrapMetadataPage } from '../utils/requisitionApi';
import {
  createRequisitionSchema,
  REQUISITION_CREATE_DEFAULTS,
  buildCreateRequisitionPayload,
} from '../config/form.config';
import { costCenterApi } from '../../../accounting/accounting-configuration/utils/costCenterApi';
import { warehouseApi } from '../../../inventory-management/warehouse-management/utils/warehouseApi';

const toWarehouseOpt = (w) => ({ value: String(w.id), label: `${w.name} (${w.code})` });
const toCostCenterOpt = (c) => ({
  value: String(c.id),
  label: c.cost_center_name + (c.short_name ? ` (${c.short_name})` : ''),
});

export default function CreateRequisitionModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const today = todayDhaka();
  const form = useForm({
    resolver: zodResolver(createRequisitionSchema),
    defaultValues: REQUISITION_CREATE_DEFAULTS,
  });

  const company = useWatch({ control: form.control, name: 'company' });
  const project = useWatch({ control: form.control, name: 'project' });
  const requiredByDate = useWatch({ control: form.control, name: 'required_by_date' });

  const [costCenters, setCostCenters] = useState([]);
  const [fromWarehouses, setFromWarehouses] = useState([]);
  const [toWarehouses, setToWarehouses] = useState([]);
  const [loadingBase, setLoadingBase] = useState(false);
  const [loadingDependent, setLoadingDependent] = useState(false);
  const companyWarehousesRef = useRef([]);
  const selectedProjectIdRef = useRef(null);

  const { can: ccPerms } = useFeaturePermissions('accounting-configuration', ['create']);
  const { can: whPerms } = useFeaturePermissions('warehouse-management', ['create']);

  useEffect(() => {
    if (show) {
      form.reset(REQUISITION_CREATE_DEFAULTS);
      setCostCenters([]);
      setFromWarehouses([]);
      setToWarehouses([]);
      companyWarehousesRef.current = [];
      selectedProjectIdRef.current = null;
    }
  }, [show, form]);

  // Load company-wide warehouses when company is resolved
  useEffect(() => {
    if (!show || !company) return;
    let cancelled = false;
    setLoadingBase(true);
    requisitionApi
      .getUtils({ company_id: company, company_warehouse: 'true' })
      .then((res) => {
        if (cancelled) return;
        const companyWhs = unwrapMetadataPage(res?.company_warehouse).map(toWarehouseOpt);
        companyWarehousesRef.current = companyWhs;
        setFromWarehouses(companyWhs);
        if (!project) setToWarehouses(companyWhs);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingBase(false);
      });

    return () => {
      cancelled = true;
    };
  }, [show, company]); // eslint-disable-line react-hooks/exhaustive-deps

  // Cascade: load project-scoped To-Store warehouses + Cost Centers via explicit MetadataBuilder flags
  useEffect(() => {
    if (!show || !company) return;
    if (!project) {
      setToWarehouses(companyWarehousesRef.current);
      setCostCenters([]);
      return;
    }
    let cancelled = false;
    setLoadingDependent(true);
    requisitionApi
      .getUtils({
        company_id: company,
        project_code: project,
        warehouse: 'true',
        cost_center: 'true',
      })
      .then((res) => {
        if (cancelled) return;
        const toWhs = unwrapMetadataPage(res?.warehouse).map(toWarehouseOpt);
        const ccs = unwrapMetadataPage(res?.cost_center).map(toCostCenterOpt);
        setToWarehouses(toWhs.length ? toWhs : companyWarehousesRef.current);
        setCostCenters(ccs);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingDependent(false);
      });

    return () => {
      cancelled = true;
    };
  }, [show, company, project]);

  const handleCreateCostCenter = async (values) => {
    const payload = {
      cost_center_name: values.cost_center_name,
      short_name: values.short_name || undefined,
      ...(selectedProjectIdRef.current
        ? { cost_center_project: selectedProjectIdRef.current }
        : {}),
    };
    const res = await costCenterApi.create(payload, company);
    const created = res?.data || res;
    const opt = toCostCenterOpt(created);
    setCostCenters((prev) => [opt, ...prev.filter((o) => o.value !== opt.value)]);
    return String(created.id);
  };

  const handleCreateWarehouse = async (values) => {
    const created = await warehouseApi.create({
      name: values.name,
      project: selectedProjectIdRef.current,
      warehouse_type: 'SITE',
    });
    const opt = toWarehouseOpt(created);
    setFromWarehouses((prev) => [opt, ...prev.filter((o) => o.value !== opt.value)]);
    setToWarehouses((prev) => [opt, ...prev.filter((o) => o.value !== opt.value)]);
    return String(created.id);
  };

  const handleValidSubmit = async (values) => {
    const payload = buildCreateRequisitionPayload(values);
    await onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Requisition"
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel="Create Requisition"
      guideId={guideId}
    >
      <Row className="g-3">
        <Col xs={12} {...subAnchor(guideId, 'field.company')}>
          <RHFCompanyField
            name="company"
            utilsApi={requisitionApi.getUtils}
            required
            resetFieldsOnChange={['project', 'cost_center', 'from_store', 'to_store', 'requested_by']}
          />
        </Col>

        <Col xs={12} {...subAnchor(guideId, 'field.project')}>
          <RHFDropdown
            name="project"
            type="erp_requisition_project"
            utilsApi={requisitionApi.getUtils}
            companyId={company}
            label="Project"
            placeholder="Select project…"
            required
            resetFieldsOnChange={['cost_center', 'from_store', 'to_store']}
            onValueChange={(_, opt) => {
              selectedProjectIdRef.current = opt?.raw?.project_id ?? null;
            }}
          />
        </Col>

        <Col xs={12} {...subAnchor(guideId, 'field.cost_center')}>
          <Controller
            name="cost_center"
            control={form.control}
            render={({ field, fieldState: { error } }) => (
              <CreatableSearchSelect
                label="Cost Center"
                name="cost_center"
                required
                value={field.value}
                onChange={(e) => field.onChange(e?.target ? e.target.value : e)}
                options={costCenters}
                loading={loadingDependent}
                placeholder={project ? 'Select cost center…' : 'Select a project first…'}
                disabled={!project || submitting}
                isInvalid={Boolean(error)}
                errorMessage={error?.message}
                canCreate={Boolean(ccPerms?.create && project)}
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
                loading={loadingBase}
                placeholder="Vendor purchase (no store)"
                disabled={!company || submitting}
                canCreate={Boolean(whPerms?.create && project && selectedProjectIdRef.current)}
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
            render={({ field, fieldState: { error } }) => (
              <CreatableSearchSelect
                label="To Store"
                name="to_store"
                required
                value={field.value}
                onChange={(e) => field.onChange(e?.target ? e.target.value : e)}
                options={toWarehouses}
                loading={loadingBase || loadingDependent}
                placeholder="Select store…"
                disabled={!company || submitting}
                isInvalid={Boolean(error)}
                errorMessage={error?.message}
                canCreate={Boolean(whPerms?.create && project && selectedProjectIdRef.current)}
                createTitle="New Warehouse"
                addButtonTitle="Create warehouse"
                entityLabel="warehouse"
                fields={[{ name: 'name', label: 'Warehouse Name', placeholder: 'e.g. Main Site Store', required: true }]}
                onCreate={handleCreateWarehouse}
              />
            )}
          />
        </Col>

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

        <Col md={6} {...subAnchor(guideId, 'field.requested_by')}>
          <RHFDropdown
            name="requested_by"
            type="erp_requisition_creator"
            utilsApi={requisitionApi.getUtils}
            companyId={company}
            label="Requested By"
            placeholder="Select Employee..."
            required
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.required_by_date')}>
          <RHFDatePicker
            name="required_by_date"
            label="Required By Date"
            minDate={today}
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.expected_delivery_date')}>
          <RHFDatePicker
            name="expected_delivery_date"
            label="Expected Delivery Date"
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
      </Row>
    </CrudModal>
  );
}
