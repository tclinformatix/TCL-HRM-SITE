'use client';

import { useEffect } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFNumberInput,
  RHFSwitch,
  RHFTextInput,
  showToast,
} from '@/core';
import { itemCategoryApi } from '../utils/itemCategoryApi';
import {
  itemCategoryCreateSchema,
  itemCategoryEditSchema,
  getDefaultItemCategoryValues,
  normalizeItemCategoryPayload,
} from '../config/form.config';

export default function CreateCategoryModal({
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
  const resolvedCompanyId = companyId || company || '';

  const form = useForm({
    resolver: zodResolver(isEdit ? itemCategoryEditSchema : itemCategoryCreateSchema),
    defaultValues: getDefaultItemCategoryValues(record, resolvedCompanyId, initialFilters),
  });

  const watchedCompany = form.watch('company');
  const activeCompanyId = watchedCompany || resolvedCompanyId;

  useEffect(() => {
    if (show) {
      form.reset(getDefaultItemCategoryValues(record, resolvedCompanyId, initialFilters));
    }
  }, [show, record, resolvedCompanyId, initialFilters, form]);

  const handleValidSubmit = (values) => {
    if (isEdit && record?.id && values.parent && String(values.parent) === String(record.id)) {
      showToast('A category cannot be its own parent.', 'warning');
      return;
    }
    const payload = normalizeItemCategoryPayload(values, { isEdit });
    onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Item Category' : 'Create Item Category'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:folder-with-files-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Category'}
      size="lg"
      guideId={guideId}
    >
      <Row className="g-3">
        {isEdit ? (
          <RHFCompanyField
            name="company"
            col={6}
            isEdit={true}
            record={record}
            companyName={record?.company_name || record?.company?.company_name}
            utilsApi={itemCategoryApi.getUtils}
          />
        ) : (
          <RHFCompanyField
            name="company"
            col={6}
            utilsApi={itemCategoryApi.getUtils}
            required
            disabled={submitting}
            resetFieldsOnChange={[
              'parent',
              'inventory_account',
              'cogs_account',
              'adjustment_account',
              'wip_account',
              'direct_cost_account',
            ]}
          />
        )}

        <Col md={6}>
          <RHFTextInput
            control={form.control}
            name="name"
            label="Category Name"
            required
            placeholder="e.g. Electronics"
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="parent"
            type="erp_inv_parent_category"
            label="Parent Category"
            placeholder="Select parent category (optional)…"
            utilsApi={itemCategoryApi.getUtils}
            companyId={activeCompanyId}
            disabled={submitting || !activeCompanyId}
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="valuation_method"
            type="erp_inv_valuation_method"
            label="Valuation Method"
            required
            utilsApi={itemCategoryApi.getUtils}
            disabled={submitting}
          />
        </Col>

        <Col md={4}>
          <RHFDropdown
            name="inventory_account"
            type="erp_inv_account"
            label="Inventory Account"
            placeholder="Select inventory account…"
            utilsApi={itemCategoryApi.getUtils}
            companyId={activeCompanyId}
            disabled={submitting || !activeCompanyId}
          />
        </Col>

        <Col md={4}>
          <RHFDropdown
            name="cogs_account"
            type="erp_inv_account"
            label="COGS Account"
            placeholder="Select COGS account…"
            utilsApi={itemCategoryApi.getUtils}
            companyId={activeCompanyId}
            disabled={submitting || !activeCompanyId}
          />
        </Col>

        <Col md={4}>
          <RHFDropdown
            name="adjustment_account"
            type="erp_inv_account"
            label="Adjustment Account"
            placeholder="Select adjustment account…"
            utilsApi={itemCategoryApi.getUtils}
            companyId={activeCompanyId}
            disabled={submitting || !activeCompanyId}
          />
        </Col>

        <Col md={4}>
          <RHFDropdown
            name="wip_account"
            type="erp_inv_account"
            label="WIP Account"
            placeholder="Select WIP account…"
            utilsApi={itemCategoryApi.getUtils}
            companyId={activeCompanyId}
            disabled={submitting || !activeCompanyId}
          />
        </Col>

        <Col md={4}>
          <RHFDropdown
            name="direct_cost_account"
            type="erp_inv_account"
            label="Direct Cost Account"
            placeholder="Select direct cost account…"
            utilsApi={itemCategoryApi.getUtils}
            companyId={activeCompanyId}
            disabled={submitting || !activeCompanyId}
          />
        </Col>

        <Col md={4}>
          <RHFNumberInput
            control={form.control}
            name="category_priority"
            label="Category Priority"
            min={0}
            step={1}
            placeholder="e.g. 10"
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
