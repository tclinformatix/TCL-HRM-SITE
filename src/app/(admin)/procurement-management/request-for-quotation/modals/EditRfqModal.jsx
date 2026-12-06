'use client';

import { useCallback, useEffect, useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  RHFDatePicker,
  RHFDropdown,
  RHFTextInput,
  RHFTextarea,
  zodResolver,
} from '@/core';
import { todayDhaka } from '@/utils/dhakaDate';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import { fetchAllRfqSuppliers, rfqApi } from '../utils/rfqApi';
import {
  buildPlainSupplierItems,
  buildSupplierItems,
} from '../utils/vendorMatch';
import {
  EDIT_RFQ_SCHEMA,
  getEditRfqDefaults,
  toEditRfqPayload,
} from '../config/form.config';

export function EditRfqModal({
  show = false,
  onHide,
  onSubmit,
  record = null,
  companyId: propCompanyId = '',
  submitting = false,
  guideId,
}) {
  const searchParams = useSearchParams();
  const activeCompanyId =
    propCompanyId ||
    searchParams.get('company_id') ||
    record?.company_id ||
    record?.company ||
    '';
  const isPoSource = Boolean(record?.po_id);

  const form = useForm({
    resolver: zodResolver(EDIT_RFQ_SCHEMA),
    defaultValues: getEditRfqDefaults(null),
  });
  const { reset, watch, setValue, formState: { errors } } = form;
  const selectedSupplierIds = (watch('selected_supplier_ids') || []).map(String);

  useEffect(() => {
    if (!show || !record) return;
    reset(getEditRfqDefaults(record));
  }, [show, record, reset]);

  const { data: suppliers = [] } = useQuery({
    queryKey: ['rfq', 'suppliers', activeCompanyId],
    queryFn: () => fetchAllRfqSuppliers(activeCompanyId),
    enabled: Boolean(show && activeCompanyId),
    staleTime: 60 * 1000,
  });

  const { data: matchedSuppliers = null } = useQuery({
    queryKey: ['rfq', 'capable-vendors', activeCompanyId, record?.id],
    queryFn: async () => {
      try {
        const res = await rfqApi.getCapableVendors({
          companyId: activeCompanyId,
          rfqId: record.id,
        });
        return res?.suppliers || [];
      } catch {
        return null;
      }
    },
    enabled: Boolean(show && activeCompanyId && record?.id),
    staleTime: 30 * 1000,
  });

  const supplierItems = useMemo(() => {
    if (matchedSuppliers) return buildSupplierItems(matchedSuppliers);
    return buildPlainSupplierItems(suppliers);
  }, [matchedSuppliers, suppliers]);

  const toggleSupplier = useCallback(
    (supplierId) => {
      const sId = String(supplierId);
      const next = selectedSupplierIds.includes(sId)
        ? selectedSupplierIds.filter((id) => id !== sId)
        : [...selectedSupplierIds, sId];
      setValue('selected_supplier_ids', next, {
        shouldDirty: true,
        shouldValidate: true,
      });
    },
    [selectedSupplierIds, setValue]
  );

  const handleSelectAllSuppliers = useCallback(
    (ids, select) => {
      const strIds = ids.map(String);
      const next = select
        ? Array.from(new Set([...selectedSupplierIds, ...strIds]))
        : selectedSupplierIds.filter((id) => !strIds.includes(id));
      setValue('selected_supplier_ids', next, {
        shouldDirty: true,
        shouldValidate: true,
      });
    },
    [selectedSupplierIds, setValue]
  );

  const handleFormSubmit = useCallback(
    async (values) => {
      const payload = toEditRfqPayload(values);
      return onSubmit?.(payload, form);
    },
    [onSubmit, form]
  );

  const today = todayDhaka();

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Edit RFQ${record?.rfq_no ? `: ${record.rfq_no}` : ''}`}
      icon="solar:pen-2-broken"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={6}>
          <RHFDatePicker
            name="deadline"
            label="Deadline"
            required
            min={today}
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFTextInput
            name="delivery_location"
            label="Delivery Location"
            required
            placeholder="Enter delivery location..."
            disabled={submitting}
          />
        </Col>

        {isPoSource && (
          <>
            <Col md={6}>
              <RHFDatePicker
                name="item_required_delivery_date"
                label="Item Required Delivery Date"
                required
                min={today}
                disabled={submitting}
              />
            </Col>
            <Col md={6}>
              <RHFDropdown
                name="terms_and_conditions_id"
                type="erp_proc_rfq_terms"
                companyId={activeCompanyId}
                utilsApi={rfqApi}
                label="Terms & Conditions Template"
                placeholder="Select Template..."
                required
                disabled={submitting}
              />
            </Col>
          </>
        )}

        <Col md={12}>
          <SearchableCheckboxList
            items={supplierItems}
            selectedIds={selectedSupplierIds}
            onToggle={toggleSupplier}
            onSelectAll={handleSelectAllSuppliers}
            placeholder="Search suppliers by name, or by what they deliver…"
            disabled={submitting}
            label="Selected Suppliers"
            required
            emptyText="No suppliers available"
            labelText={`Selected: ${selectedSupplierIds.length} supplier${
              selectedSupplierIds.length !== 1 ? 's' : ''
            }`}
            showIdBadge={false}
            gridMinWidth={matchedSuppliers ? '340px' : '260px'}
          />
          {errors?.selected_supplier_ids && (
            <div className="text-danger small mt-1">
              {errors.selected_supplier_ids.message}
            </div>
          )}
        </Col>

        <Col md={12}>
          <RHFTextarea
            name="notes"
            label="Notes"
            rows={3}
            placeholder="Enter notes..."
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}

export default EditRfqModal;
