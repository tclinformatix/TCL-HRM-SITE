'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Form, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFTextarea,
  formatCurrency,
  zodResolver,
} from '@/core';
import { raisedRequisitionApi } from '../utils/raisedRequisitionApi';
import {
  RAISE_REQUISITION_DEFAULTS,
  RAISE_REQUISITION_SCHEMA,
  toRaiseRequisitionPayload,
} from '../config/form.config';

export function RaiseRequisitionModal({
  show = false,
  onHide,
  onSubmit,
  onSave,
  company,
  companyId: initialCompanyId = '',
  form: externalForm,
  submitting = false,
  guideId,
}) {
  const propCompanyId = company || initialCompanyId || '';
  const submitCallback = onSubmit || onSave;

  const internalForm = useForm({
    resolver: zodResolver(RAISE_REQUISITION_SCHEMA),
    defaultValues: { ...RAISE_REQUISITION_DEFAULTS, _company: String(propCompanyId || '') },
  });

  const form = externalForm || internalForm;
  const { reset, watch, setValue, formState: { errors } } = form;
  const [searchTerm, setSearchTerm] = useState('');

  const watchedCompany = watch('_company') || '';
  const companyId = propCompanyId || watchedCompany || '';
  const requisitionId = watch('requisition_id') || '';
  const raiseEntire = watch('raise_entire') ?? true;
  const selectedLineIds = (watch('line_item_ids') || []).map(String);

  useEffect(() => {
    if (!show) return;
    reset({ ...RAISE_REQUISITION_DEFAULTS, _company: String(propCompanyId || '') });
    setSearchTerm('');
  }, [show, propCompanyId, reset]);

  const { data: utilsRes, isLoading: loadingLines } = useQuery({
    queryKey: [
      'raised-requisitions-for-purchase',
      'requisition-lines',
      companyId,
      requisitionId,
    ],
    queryFn: () =>
      raisedRequisitionApi.getUtils({
        requisition_lines: 'true',
        company_id: companyId,
        requisition_id: requisitionId,
      }),
    enabled: Boolean(show && companyId && requisitionId && !raiseEntire),
    staleTime: 30 * 1000,
  });

  const lines = useMemo(() => utilsRes?.requisition_lines || [], [utilsRes]);

  // Auto-select all fetched lines when a requisition is chosen in partial mode
  useEffect(() => {
    if (!show || raiseEntire || !requisitionId) return;
    if (lines.length > 0 && selectedLineIds.length === 0) {
      setValue(
        'line_item_ids',
        lines.map((item) => String(item.id)),
        { shouldValidate: true }
      );
    }
    // Only run when lines load for the selected requisition
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines, show, raiseEntire, requisitionId]);

  const filteredLines = useMemo(() => {
    if (!searchTerm) return lines;
    const term = searchTerm.toLowerCase();
    return lines.filter((item) => {
      const name = (
        item.item_name ||
        item.requisition_item_name ||
        ''
      ).toLowerCase();
      const sku = (
        item.item_sku ||
        item.requisition_item_sku ||
        item.item_code ||
        ''
      ).toLowerCase();
      return name.includes(term) || sku.includes(term);
    });
  }, [lines, searchTerm]);

  const allFilteredSelected = useMemo(() => {
    if (filteredLines.length === 0) return false;
    return filteredLines.every((item) =>
      selectedLineIds.includes(String(item.id))
    );
  }, [filteredLines, selectedLineIds]);

  const handleToggleSelectAll = useCallback(
    (checked) => {
      const filteredIds = filteredLines.map((item) => String(item.id));
      const next = checked
        ? Array.from(new Set([...selectedLineIds, ...filteredIds]))
        : selectedLineIds.filter((id) => !filteredIds.includes(id));
      setValue('line_item_ids', next, {
        shouldDirty: true,
        shouldValidate: true,
      });
    },
    [filteredLines, selectedLineIds, setValue]
  );

  const handleToggleRow = useCallback(
    (lineId, checked) => {
      const sId = String(lineId);
      const next = checked
        ? Array.from(new Set([...selectedLineIds, sId]))
        : selectedLineIds.filter((id) => id !== sId);
      setValue('line_item_ids', next, {
        shouldDirty: true,
        shouldValidate: true,
      });
    },
    [selectedLineIds, setValue]
  );

  const handleModeSwitch = useCallback(
    (nextEntire) => {
      setValue('raise_entire', nextEntire, { shouldDirty: true });
      setValue('requisition_id', '');
      setValue('line_item_ids', []);
      setSearchTerm('');
    },
    [setValue]
  );

  const handleFormSubmit = useCallback(
    async (values) => {
      const payload = toRaiseRequisitionPayload(values);
      return submitCallback?.(payload, form);
    },
    [submitCallback, form]
  );

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Raise Requisition for PO"
      icon="solar:document-add-broken"
      size="md"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Raise Requisition"
      submitDisabled={Boolean(
        requisitionId && !raiseEntire && !loadingLines && lines.length === 0
      )}
      guideId={guideId}
    >
      <Form.Group className="mb-3">
        <Form.Label className="fw-semibold">Raise Type</Form.Label>
        <div className="d-flex gap-4">
          <Form.Check
            type="radio"
            id="raise-entire-true"
            label="Raise Entire Requisition"
            name="raiseEntire"
            checked={Boolean(raiseEntire)}
            onChange={() => handleModeSwitch(true)}
            disabled={submitting}
          />
          <Form.Check
            type="radio"
            id="raise-entire-false"
            label="Raise Selected Line Items"
            name="raiseEntire"
            checked={!raiseEntire}
            onChange={() => handleModeSwitch(false)}
            disabled={submitting}
          />
        </div>
      </Form.Group>

      {!propCompanyId && (
        <div className="mb-3">
          <RHFCompanyField
            name="_company"
            utilsApi={raisedRequisitionApi.getUtils}
            resetFieldsOnChange={['requisition_id', 'line_item_ids']}
            required
            disabled={submitting}
            wrapCol={false}
          />
        </div>
      )}

      <div className="mb-3">
        <RHFDropdown
          name="requisition_id"
          type="erp_proc_raised_requisition"
          companyId={companyId}
          utilsApi={raisedRequisitionApi}
          label="Approved Requisition"
          placeholder="Select Requisition..."
          required
          disabled={submitting || !companyId}
          onValueChange={() => {
            setValue('line_item_ids', []);
            setSearchTerm('');
          }}
        />
      </div>

      {requisitionId && !raiseEntire && (
        <div className="mb-3">
          <Form.Label className="fw-semibold d-flex align-items-center gap-2">
            Select Requisition Line Items
            {loadingLines && <Spinner animation="border" size="sm" />}
          </Form.Label>

          {loadingLines ? (
            <div className="text-center py-3 text-muted">
              <Spinner size="sm" className="me-2" /> Loading line items...
            </div>
          ) : lines.length === 0 ? (
            <div className="text-center py-3 text-muted">
              No line items found.
            </div>
          ) : (
            <>
              <Form.Control
                type="text"
                placeholder="Search items by name or SKU..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="mb-2"
              />

              <div
                className="border rounded p-3 bg-light-subtle"
                style={{ maxHeight: '250px', overflowY: 'auto' }}
              >
                {filteredLines.length === 0 ? (
                  <div className="text-center text-muted py-2">
                    No items match your search.
                  </div>
                ) : (
                  <>
                    <Form.Check
                      type="checkbox"
                      id="select-all-lines"
                      label={
                        <span className="fw-semibold text-primary">
                          Select All Filtered ({filteredLines.length})
                        </span>
                      }
                      checked={allFilteredSelected}
                      onChange={(e) => handleToggleSelectAll(e.target.checked)}
                      className="mb-3 border-bottom pb-2"
                    />

                    {filteredLines.map((item) => {
                      const isSelected = selectedLineIds.includes(
                        String(item.id)
                      );
                      const itemName =
                        item.item_name || item.requisition_item_name || '—';
                      const qty = item.requisition_quantity ?? 0;
                      const price = item.unit_price || 0;
                      const lineTotal = item.line_total || qty * price;
                      const itemSku =
                        item.item_sku ||
                        item.requisition_item_sku ||
                        item.item_code ||
                        '—';

                      return (
                        <Form.Check
                          key={item.id}
                          type="checkbox"
                          id={`line-checkbox-${item.id}`}
                          checked={isSelected}
                          onChange={(e) =>
                            handleToggleRow(item.id, e.target.checked)
                          }
                          className="mb-2"
                          label={
                            <div>
                              <div className="fw-medium text-dark">
                                {itemName}
                              </div>
                              <small
                                className="text-muted d-block mt-0.5"
                                style={{ fontSize: '0.75rem' }}
                              >
                                Qty:{' '}
                                <span className="fw-semibold text-dark">
                                  {qty}
                                </span>{' '}
                                • Price:{' '}
                                <span className="fw-semibold text-dark">
                                  {formatCurrency(price)}
                                </span>{' '}
                                • Total:{' '}
                                <span className="fw-semibold text-dark">
                                  {formatCurrency(lineTotal)}
                                </span>
                              </small>
                              {itemSku && itemSku !== '—' && (
                                <small
                                  className="text-muted d-block"
                                  style={{ fontSize: '0.7rem' }}
                                >
                                  SKU/Code: {itemSku}
                                </small>
                              )}
                            </div>
                          }
                        />
                      );
                    })}
                  </>
                )}
              </div>
            </>
          )}
          {errors?.line_item_ids && (
            <div className="text-danger small mt-1">
              {errors.line_item_ids.message}
            </div>
          )}
        </div>
      )}

      <RHFTextarea
        name="remarks"
        label="Remarks"
        rows={3}
        placeholder="Enter remarks..."
        disabled={submitting}
      />
    </CrudModal>
  );
}

export default RaiseRequisitionModal;
