'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  IconifyIcon,
  RHFCheckbox,
  RHFCompanyField,
  RHFDatePicker,
  RHFDropdown,
  RHFTextInput,
  RHFTextarea,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  todayDhaka,
  useCompanySolver,
  zodResolver,
} from '@/core';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import { fetchAllRfqSuppliers, rfqApi } from '../utils/rfqApi';
import {
  buildPlainSupplierItems,
  buildSupplierItems,
} from '../utils/vendorMatch';
import {
  CREATE_RFQ_DEFAULTS,
  CREATE_RFQ_SCHEMA,
  toCreateRfqPayload,
} from '../config/form.config';

const MODE_OPTIONS = [
  { label: 'Request from Raised Requisitions for PO', value: 'requisition' },
  { label: 'Request from Purchase Orders', value: 'po' },
];

export function CreateRfqModal({
  show = false,
  onHide = () => {},
  company,
  companyId: propCompanyId = '',
  companies: propCompanies,
  onSubmit,
  onSuccess = () => {},
  prefilledRequisitionId = null,
  prefilledPoId = null,
  form: externalForm,
  submitting: propSubmitting = false,
  guideId,
}) {
  const fixedCompanyId = company || propCompanyId || '';
  const [localSubmitting, setLocalSubmitting] = useState(false);
  const submitting = Boolean(propSubmitting || localSubmitting);
  const [onlyCapable, setOnlyCapable] = useState(false);

  const internalForm = useForm({
    resolver: zodResolver(CREATE_RFQ_SCHEMA),
    defaultValues: { ...CREATE_RFQ_DEFAULTS, company: fixedCompanyId },
  });
  const form = externalForm || internalForm;
  const { reset, watch, setValue, formState: { errors } } = form;

  const {
    companies,
    loading: companiesLoading,
    companyId: solvedCompanyId,
  } = useCompanySolver({
    utilsApi: () => rfqApi.getUtils({ static: 'true' }),
    companies: propCompanies,
    companyId: fixedCompanyId,
    setValue,
    name: 'company',
    autoSelectSingle: true,
    enabled: show,
  });

  const watchedCompany = watch('company') || '';
  const companyId = watchedCompany || fixedCompanyId || solvedCompanyId || '';
  const creationMode = watch('creation_mode') || '';
  const raisedForPoId = watch('raised_for_po_id') || '';
  const poId = watch('po_id') || '';
  const selectedSupplierIds = (watch('selected_supplier_ids') || []).map(String);

  useEffect(() => {
    if (!show) return;
    setOnlyCapable(false);
    const initialCompany = fixedCompanyId || form.getValues('company') || '';
    if (prefilledRequisitionId) {
      reset({
        ...CREATE_RFQ_DEFAULTS,
        company: initialCompany,
        creation_mode: 'requisition',
        raised_for_po_id: String(prefilledRequisitionId),
      });
    } else if (prefilledPoId) {
      reset({
        ...CREATE_RFQ_DEFAULTS,
        company: initialCompany,
        creation_mode: 'po',
        po_id: String(prefilledPoId),
      });
    } else {
      reset({ ...CREATE_RFQ_DEFAULTS, company: initialCompany });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, prefilledRequisitionId, prefilledPoId, reset]);

  const { data: suppliers = [] } = useQuery({
    queryKey: ['rfq', 'suppliers', companyId],
    queryFn: () => fetchAllRfqSuppliers(companyId),
    enabled: Boolean(show && companyId && creationMode),
    staleTime: 60 * 1000,
  });

  const sourceId =
    creationMode === 'requisition'
      ? raisedForPoId
      : creationMode === 'po'
      ? poId
      : '';

  const { data: matchData, isFetching: matchLoading } = useQuery({
    queryKey: ['rfq', 'capable-vendors', companyId, creationMode, sourceId],
    queryFn: async () => {
      try {
        return await rfqApi.getCapableVendors({
          companyId,
          raisedForPoId: creationMode === 'requisition' ? sourceId : undefined,
          poId: creationMode === 'po' ? sourceId : undefined,
        });
      } catch (err) {
        showToast(
          err.message || 'Could not match vendor capabilities',
          'warning'
        );
        return null;
      }
    },
    enabled: Boolean(show && companyId && sourceId),
    staleTime: 30 * 1000,
  });

  const matchedSuppliers = matchData?.suppliers || null;
  const matchedItems = matchData?.items || [];

  const supplierItems = useMemo(() => {
    if (!matchedSuppliers) return buildPlainSupplierItems(suppliers);
    const ranked = buildSupplierItems(matchedSuppliers);
    return onlyCapable ? ranked.filter((i) => i.matchedCount > 0) : ranked;
  }, [matchedSuppliers, suppliers, onlyCapable]);

  const capableCount = useMemo(
    () => (matchedSuppliers || []).filter((s) => (s.matched_count || 0) > 0).length,
    [matchedSuppliers]
  );

  const handleModeChange = useCallback(
    (mode) => {
      setOnlyCapable(false);
      reset({
        ...CREATE_RFQ_DEFAULTS,
        company: companyId,
        creation_mode: mode,
      });
    },
    [reset, companyId]
  );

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
      if (!companyId) {
        showToast('Company selection is required.', 'danger');
        return;
      }
      const { mode, body } = toCreateRfqPayload(values);
      if (typeof onSubmit === 'function') {
        return onSubmit({ __mode: mode, payload: body, __companyId: companyId }, form);
      }

      setLocalSubmitting(true);
      try {
        const res =
          mode === 'po'
            ? await rfqApi.raiseFromPo(body)
            : await rfqApi.raiseFromRequisition(body);
        showToast(res?.message || 'RFQ created successfully!', 'success');
        onSuccess(res?.data || res);
        onHide();
        return res;
      } catch (err) {
        handleFormError(err, form, 'Failed to raise RFQ.');
        throw err;
      } finally {
        setLocalSubmitting(false);
      }
    },
    [companyId, onSubmit, form, onSuccess, onHide]
  );

  const today = todayDhaka();

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Request For Quotation (RFQ)"
      icon="solar:document-add-broken"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      showSubmit={Boolean(creationMode)}
      submitLabel="Raise RFQ"
      guideId={guideId}
    >
      {(!fixedCompanyId || (!prefilledRequisitionId && !prefilledPoId)) && (
        <div className="bg-light-subtle p-3 rounded border mb-3">
          <Row className="g-3">
            {!fixedCompanyId && (
              <Col md={12}>
                <RHFCompanyField
                  name="company"
                  label="Company"
                  companies={companies}
                  loading={companiesLoading}
                  required
                  disabled={submitting}
                  onCompanyChange={() => {
                    setOnlyCapable(false);
                    setValue('raised_for_po_id', '');
                    setValue('po_id', '');
                    setValue('terms_and_conditions_id', '');
                    setValue('selected_supplier_ids', []);
                  }}
                />
              </Col>
            )}
            {!prefilledRequisitionId && !prefilledPoId && (
              <Col md={12}>
                <UniversalSearchableDropdown
                  options={MODE_OPTIONS}
                  value={creationMode}
                  onChange={(e) => handleModeChange(readEventValue(e))}
                  label="RFQ Creation Mode"
                  placeholder="Select RFQ Creation Mode..."
                  showIcon={false}
                  required
                  disabled={submitting || !companyId}
                />
                {errors?.creation_mode && (
                  <div className="text-danger small mt-1">
                    {errors.creation_mode.message}
                  </div>
                )}
              </Col>
            )}
          </Row>
        </div>
      )}

      {!creationMode ? (
        <div className="text-center py-5 border border-dashed rounded bg-light">
          <IconifyIcon
            icon="solar:document-add-broken"
            className="fs-36 text-muted mb-2 d-block mx-auto"
          />
          <div className="text-muted fw-semibold fs-14">
            Choose a creation mode above to create your RFQ
          </div>
        </div>
      ) : (
        <Row className="g-3">
          {creationMode === 'requisition' && !prefilledRequisitionId && (
            <Col md={12}>
              <RHFDropdown
                name="raised_for_po_id"
                type="erp_proc_rfq_raised_req"
                companyId={companyId}
                utilsApi={rfqApi}
                label="Select Requisition"
                placeholder="Select Raised Requisition for PO..."
                required
                disabled={submitting}
              />
            </Col>
          )}

          {creationMode === 'po' && !prefilledPoId && (
            <Col md={6}>
              <RHFDropdown
                name="po_id"
                type="erp_proc_rfq_po"
                companyId={companyId}
                utilsApi={rfqApi}
                label="Select Purchase Order"
                placeholder="Select Purchase Order..."
                required
                disabled={submitting}
              />
            </Col>
          )}

          {creationMode === 'po' && (
            <Col md={6}>
              <RHFDropdown
                name="terms_and_conditions_id"
                type="erp_proc_rfq_terms"
                companyId={companyId}
                utilsApi={rfqApi}
                label="Terms & Conditions Template"
                placeholder="Select Template..."
                required
                disabled={submitting}
              />
            </Col>
          )}

          <Col md={6}>
            {matchedSuppliers && (
              <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
                <div className="text-muted fs-12 d-flex align-items-center gap-1">
                  <IconifyIcon
                    icon={
                      matchLoading
                        ? 'solar:refresh-broken'
                        : 'solar:magic-stick-3-broken'
                    }
                    className="fs-14"
                  />
                  {matchLoading ? (
                    'Matching vendor capabilities…'
                  ) : (
                    <>
                      <strong className="text-dark">{capableCount}</strong> of{' '}
                      {matchedSuppliers.length} vendors can deliver{' '}
                      {matchedItems.length > 0 && (
                        <>
                          part of the{' '}
                          <strong className="text-dark">
                            {matchedItems.length}
                          </strong>{' '}
                          item{matchedItems.length !== 1 ? 's' : ''} in this RFQ
                        </>
                      )}
                      . Best matches first.
                    </>
                  )}
                </div>
                <Form.Check
                  type="switch"
                  id="rfq-only-capable"
                  className="fs-12"
                  label="Only vendors who can deliver these items"
                  checked={onlyCapable}
                  onChange={(e) => setOnlyCapable(e.target.checked)}
                  disabled={submitting || matchLoading}
                />
              </div>
            )}

            <SearchableCheckboxList
              items={supplierItems}
              selectedIds={selectedSupplierIds}
              onToggle={toggleSupplier}
              onSelectAll={handleSelectAllSuppliers}
              placeholder="Search suppliers by name, or by what they deliver…"
              disabled={submitting}
              label="Selected Suppliers"
              required
              emptyText={
                onlyCapable
                  ? 'No vendor is tagged with these items. Turn off the filter, or tag capabilities in Vendor Management.'
                  : 'No suppliers available'
              }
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

          <Col md={6}>
            <RHFDatePicker
              name="deadline"
              label="Deadline"
              required
              min={today}
              disabled={submitting}
            />
          </Col>

          {creationMode === 'po' && (
            <Col md={6}>
              <RHFDatePicker
                name="item_required_delivery_date"
                label="Item Required Delivery Date"
                required
                min={today}
                disabled={submitting}
              />
            </Col>
          )}

          <Col md={creationMode === 'requisition' ? 6 : 12}>
            <RHFTextInput
              name="delivery_location"
              label="Delivery Location"
              required
              placeholder="Enter delivery location..."
              disabled={submitting}
            />
          </Col>

          <Col md={12}>
            <RHFTextarea
              name="notes"
              label="Notes"
              rows={2}
              placeholder="Enter notes..."
              disabled={submitting}
            />
          </Col>

          <Col md={12}>
            <RHFCheckbox
              name="auto_populate_lines"
              label="Auto-populate line items from source"
              disabled={submitting}
            />
          </Col>
        </Row>
      )}
    </CrudModal>
  );
}

export default CreateRfqModal;
