'use client';

import { useEffect, useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDatePicker,
  RHFDropdown,
  RHFTextarea,
  todayDhaka,
  zodResolver,
} from '@/core';
import { openingStockApi } from '../utils/opening-stockApi';
import {
  OPENING_STOCK_SCHEMA,
  getOpeningStockDefaultValues,
} from '../config/form.config';

export function OpeningStockCreateModal({
  show,
  onHide,
  onSubmit,
  companyId = '',
  record = null,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(record);

  const defaultValues = useMemo(() => getOpeningStockDefaultValues(record), [record]);

  const form = useForm({
    resolver: zodResolver(OPENING_STOCK_SCHEMA),
    defaultValues,
  });

  const { reset, watch } = form;
  const watchedCompany = watch('company');
  const effectiveCompanyId = watchedCompany || companyId || record?.company || '';
  const watchedProject = watch('project');
  const warehouseDeps = useMemo(
    () => (watchedProject ? { project: watchedProject } : {}),
    [watchedProject]
  );

  useEffect(() => {
    if (show) {
      const defaults = getOpeningStockDefaultValues(record);
      reset({
        ...defaults,
        company: defaults.company || form.getValues('company') || '',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, record]);

  const handleFormSubmit = async (values) => {
    const payload = {
      warehouse_id: values.warehouse_id,
      cost_center_id: values.cost_center_id,
      equity_account_id: values.equity_account_id,
      opening_date: values.opening_date || undefined,
      remarks: values.remarks?.trim() || undefined,
      ...(isEdit ? {} : { lines: [] }),
    };
    await onSubmit(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && onHide?.()}
      title={isEdit ? 'Edit Opening Stock Header' : 'Create Opening Stock'}
      size="md"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create'}
      guideId={guideId}
    >
      <Row className="gy-3">
        <RHFCompanyField
          name="company"
          col={12}
          isEdit={isEdit}
          record={record}
          utilsApi={openingStockApi.getUtils}
          resetFieldsOnChange={['project', 'warehouse_id', 'cost_center_id', 'equity_account_id']}
          disabled={submitting}
        />

        <Col xs={12}>
          <RHFDropdown
            name="project"
            type="erp_inv_opening_project"
            utilsApi={openingStockApi.getUtils}
            companyId={effectiveCompanyId}
            label="Project"
            required
            resetFieldsOnChange={['warehouse_id']}
            initialLabel={record?.warehouse_project_name || ''}
            disabled={!effectiveCompanyId}
          />
        </Col>

        <Col xs={12}>
          <RHFDropdown
            name="warehouse_id"
            type="erp_inv_opening_warehouse"
            utilsApi={openingStockApi.getUtils}
            companyId={effectiveCompanyId}
            dependencies={warehouseDeps}
            label="Warehouse"
            required
            initialLabel={
              record?.warehouse_name
                ? record?.warehouse_code
                  ? `${record.warehouse_code} — ${record.warehouse_name}`
                  : record.warehouse_name
                : ''
            }
            disabled={!effectiveCompanyId || !watchedProject}
          />
          {!watchedProject && (
            <div className="text-muted fs-11 mt-1">
              Select a Project first to load its warehouses.
            </div>
          )}
        </Col>

        <Col xs={12}>
          <RHFDropdown
            name="cost_center_id"
            type="erp_inv_warehouse_cost_center"
            utilsApi={openingStockApi.getUtils}
            companyId={effectiveCompanyId}
            label="Cost Center"
            required
            initialLabel={record?.cost_center_name || ''}
            disabled={!effectiveCompanyId}
          />
        </Col>

        <Col xs={12}>
          <RHFDropdown
            name="equity_account_id"
            type="erp_inv_opening_account"
            utilsApi={openingStockApi.getUtils}
            companyId={effectiveCompanyId}
            label="Equity Account"
            required
            initialLabel={record?.equity_account_name || ''}
            disabled={!effectiveCompanyId}
          />
          <div className="text-muted fs-11 mt-1">
            Credited to balance the opening inventory value on approval (Dr each item category&apos;s
            inventory account / Cr this account) — typically an &quot;Opening Balance Equity&quot; or
            suspense account.
          </div>
        </Col>

        <Col xs={12}>
          <RHFDatePicker
            name="opening_date"
            label="Opening Date"
            required
            max={todayDhaka()}
          />
        </Col>

        <Col xs={12}>
          <RHFTextarea
            name="remarks"
            label="Remarks"
            rows={2}
            placeholder="Enter comments or remarks"
          />
        </Col>
      </Row>
    </CrudModal>
  );
}

export default OpeningStockCreateModal;
