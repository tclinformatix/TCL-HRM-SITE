'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { Alert, Badge, Col, Form, Row, Spinner, Table } from 'react-bootstrap';
import {
  AppButton,
  CrudModal,
  IconifyIcon,
  RHFCompanyField,
  RHFDatePicker,
  RHFTextInput,
  UniversalSearchableDropdown,
  formatAmount as fmt,
  handleFormError,
  readEventValue,
  showToast,
  sumMoney,
  useCompanySolver,
  zodResolver,
} from '@/core';
import { vendorAdjustmentApi } from '../utils/vendorAdjustmentApi';
import {
  VENDOR_ADJUSTMENT_SCHEMA,
  getVendorAdjustmentDefaults,
  toVendorAdjustmentPayload,
  validateAdjustmentCreditLimits,
} from '../config/form.config';

const num = (v) => parseFloat(v) || 0;

const AdjustmentModal = ({
  show = false,
  companyId: propCompanyId = '',
  companies: propCompanies,
  adjustment = null,
  record = null,
  recordId = null,
  onHide = () => {},
  onSaved = null,
  onSubmit = null,
  onSuccess = null,
  submitting = false,
  guideId,
}) => {
  const initialDoc = adjustment || record || null;
  const resolvedId = initialDoc?.id || recordId || null;
  const editing = Boolean(resolvedId);
  const fixedCompanyId = propCompanyId || initialDoc?.company || '';

  const form = useForm({
    resolver: zodResolver(VENDOR_ADJUSTMENT_SCHEMA),
    defaultValues: {
      ...getVendorAdjustmentDefaults(null),
      company: fixedCompanyId ? String(fixedCompanyId) : '',
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = form;

  const {
    companies,
    loading: companiesLoading,
    companyId: solvedCompanyId,
  } = useCompanySolver({
    utilsApi: () => vendorAdjustmentApi.lookups.companies(),
    companies: propCompanies,
    companyId: fixedCompanyId,
    setValue,
    name: 'company',
    autoSelectSingle: true,
    enabled: show && !editing,
  });

  const watchedCompany = useWatch({ control, name: 'company' }) || '';
  const resolvedCompanyId =
    watchedCompany || fixedCompanyId || solvedCompanyId || '';

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: 'lines',
  });

  const supplier = useWatch({ control, name: 'supplier' }) || '';
  const watchedLines = useWatch({ control, name: 'lines' }) || [];
  const [creditError, setCreditError] = useState('');

  // Ensure full lines are loaded when opening Edit from list rows lacking nested lines
  const { data: loadedDoc, isFetching: loadingDetail } = useQuery({
    queryKey: ['vendor-adjustment-detail-edit', resolvedId],
    enabled: Boolean(
      show && resolvedId && !Array.isArray(initialDoc?.lines)
    ),
    staleTime: 0,
    queryFn: () => vendorAdjustmentApi.getById(resolvedId),
  });

  const activeDoc = Array.isArray(initialDoc?.lines)
    ? initialDoc
    : loadedDoc || initialDoc;

  useEffect(() => {
    if (!show) return;
    setCreditError('');
    if (editing) {
      if (activeDoc && Array.isArray(activeDoc.lines)) {
        reset(getVendorAdjustmentDefaults(activeDoc));
      }
    } else {
      reset({
        ...getVendorAdjustmentDefaults(null),
        company: fixedCompanyId || form.getValues('company') || '',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, editing, activeDoc, reset]);

  const { data: initialSuppliersRes } = useQuery({
    queryKey: ['vendor-adjustment-suppliers', resolvedCompanyId],
    enabled: Boolean(show && resolvedCompanyId),
    staleTime: 30_000,
    queryFn: () =>
      vendorAdjustmentApi.lookups.suppliers(resolvedCompanyId, ''),
  });

  const supplierOptions = useMemo(() => {
    const base = (initialSuppliersRes?.results || []).map((s) => ({
      value: String(s.id),
      label: s.label || s.supplier_name || String(s.id),
    }));
    if (
      activeDoc?.supplier &&
      activeDoc?.supplier_name &&
      !base.some((s) => s.value === String(activeDoc.supplier))
    ) {
      base.unshift({
        value: String(activeDoc.supplier),
        label: activeDoc.supplier_name,
      });
    }
    return base;
  }, [initialSuppliersRes, activeDoc]);

  const fetchSuppliers = useCallback(
    async (search) => {
      try {
        const res = await vendorAdjustmentApi.lookups.suppliers(
          resolvedCompanyId,
          search || ''
        );
        return {
          results: (res?.results || []).map((s) => ({
            value: String(s.id),
            label: s.label || s.supplier_name || String(s.id),
          })),
          next: false,
        };
      } catch {
        return { results: [], next: false };
      }
    },
    [resolvedCompanyId]
  );

  const {
    data: creditsAndBills,
    isFetching: loadingCreditsBills,
    error: lookupError,
  } = useQuery({
    queryKey: [
      'vendor-adjustment-open-credits-bills',
      supplier,
      resolvedId,
    ],
    enabled: Boolean(show && supplier),
    staleTime: 10_000,
    queryFn: async () => {
      const [c, b] = await Promise.all([
        vendorAdjustmentApi.lookups.openCredits(supplier, resolvedId),
        vendorAdjustmentApi.lookups.openBills(supplier, resolvedId),
      ]);
      return {
        credits: c?.results || [],
        bills: b?.results || [],
      };
    },
  });

  const credits = creditsAndBills?.credits || [];
  const bills = creditsAndBills?.bills || [];

  const creditOptions = useMemo(
    () =>
      credits.map((c) => ({
        value: String(c.id),
        label: `${c.advance_no} · ${
          c.kind === 'AP_CREDIT' ? 'AP credit' : 'Advance'
        }${c.po_no ? ` · PO ${c.po_no}` : ''} · available ${fmt(
          c.available
        )}`,
      })),
    [credits]
  );

  const billOptions = useMemo(
    () =>
      bills.map((b) => ({
        value: String(b.id),
        label: `${b.bill_no} · ${b.supplier_invoice_date || ''} · available ${fmt(
          b.available
        )}`,
      })),
    [bills]
  );

  const billById = useMemo(
    () => Object.fromEntries(bills.map((b) => [String(b.id), b])),
    [bills]
  );

  const totalUsed = useMemo(
    () => sumMoney(watchedLines, 3, (l) => l?.amount || 0),
    [watchedLines]
  );

  const suggestFor = async (billId) => {
    try {
      const res = await vendorAdjustmentApi.suggest(billId);
      const proposed = (res?.results || []).map((l) => ({
        advance: String(l.advance),
        vendor_bill: String(l.vendor_bill),
        amount: l.amount != null ? String(l.amount) : '',
      }));
      if (!proposed.length) {
        setCreditError('No advance or credit can be used on that bill.');
        return;
      }
      setCreditError('');
      const kept = watchedLines.filter(
        (l) => String(l.vendor_bill) !== String(billId)
      );
      replace([...kept, ...proposed]);
    } catch (err) {
      setCreditError(err?.message || 'Could not suggest an adjustment.');
    }
  };

  const handleValidSubmit = async (values) => {
    setCreditError('');
    const limitErr = validateAdjustmentCreditLimits(values.lines, credits);
    if (limitErr) {
      setCreditError(limitErr);
      return;
    }

    const payload = toVendorAdjustmentPayload(values);
    if (onSubmit) {
      await onSubmit(payload, form);
      return;
    }

    try {
      const saved = editing
        ? await vendorAdjustmentApi.update(resolvedId, payload)
        : await vendorAdjustmentApi.create(payload);
      showToast(
        editing
          ? 'Vendor Adjustment updated.'
          : 'Vendor Adjustment draft created.',
        'success'
      );
      onSaved?.(saved?.data ?? saved);
      onSuccess?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to save Vendor Adjustment.');
      throw err;
    }
  };

  const busy = Boolean(submitting || isSubmitting);
  const displayError =
    creditError ||
    lookupError?.message ||
    errors?.lines?.message ||
    '';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={
        editing
          ? `Edit ${activeDoc?.adjustment_no || 'Vendor Adjustment'}`
          : 'New Vendor Adjustment'
      }
      size="xl"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={busy}
      submitDisabled={!resolvedCompanyId || loadingDetail}
      submitLabel={editing ? 'Save changes' : 'Create draft'}
      submitIcon="solar:diskette-broken"
      guideId={
        guideId ||
        (editing ? 'vendor-adjustment/detail.edit' : 'vendor-adjustment.create')
      }
      extraFooterContent={
        <span className="fw-semibold">Total used: {fmt(totalUsed)}</span>
      }
    >
      {displayError && <Alert variant="danger">{displayError}</Alert>}

      <div className="small text-muted mb-3">
        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
        Uses advances already paid (or credits the supplier owes back) to settle
        their posted bills. Posting books <em>Dr Accounts Payable / Cr Advance to Suppliers</em>;
        when the advance had AIT withheld, the bill&apos;s AIT on the covered
        part is released so tax is withheld once.
      </div>

      <Row className="g-3 mb-3">
        {!editing && !fixedCompanyId && (
          <Col md={12}>
            <RHFCompanyField
              name="company"
              label="Company"
              companies={companies}
              loading={companiesLoading}
              required
              disabled={busy}
              onCompanyChange={() => {
                setValue('supplier', '');
                replace([]);
                setCreditError('');
              }}
            />
          </Col>
        )}

        <Col md={5}>
          <Form.Label className="fw-semibold">
            Supplier <span className="text-danger">*</span>
          </Form.Label>
          <Controller
            control={control}
            name="supplier"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={supplierOptions}
                fetchOptions={resolvedCompanyId ? fetchSuppliers : null}
                serverSearch={Boolean(resolvedCompanyId)}
                value={field.value || ''}
                onChange={(val) => {
                  const next = readEventValue(val);
                  field.onChange(next ? String(next) : '');
                  replace([]);
                  setCreditError('');
                }}
                disabled={!resolvedCompanyId || editing}
                placeholder="Suppliers holding an advance or credit"
                showIcon={false}
                emptyPlaceholder="No supplier holds an open advance or credit"
                isInvalid={Boolean(errors.supplier)}
              />
            )}
          />
          {errors.supplier?.message && (
            <div className="text-danger fs-12 mt-1">
              {errors.supplier.message}
            </div>
          )}
        </Col>

        <Col md={3}>
          <RHFDatePicker
            name="adjustment_date"
            label="Adjustment date"
            required
          />
        </Col>

        <Col md={4}>
          <RHFTextInput
            name="narration"
            label="Narration"
            placeholder="Optional"
          />
        </Col>
      </Row>

      {(loadingCreditsBills || loadingDetail) && (
        <div className="py-3">
          <Spinner size="sm" animation="border" className="me-2" />
          Loading credits and bills…
        </div>
      )}

      {supplier && !loadingCreditsBills && !loadingDetail && (
        <>
          <div className="d-flex justify-content-between align-items-center mb-2">
            <div className="fw-semibold">Open bills</div>
            <div className="small text-muted">
              Click “Suggest” to fill the recovery for a bill.
            </div>
          </div>

          <Table size="sm" className="align-middle mb-3">
            <thead className="bg-light-subtle small">
              <tr>
                <th>Bill</th>
                <th>Invoice date</th>
                <th>PO</th>
                <th className="text-end">Open</th>
                <th className="text-end">Available</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {bills.map((b) => (
                <tr key={b.id}>
                  <td className="fw-semibold">
                    {b.bill_no}
                    {b.payment_hold && (
                      <Badge bg="danger" className="ms-1">
                        On hold
                      </Badge>
                    )}
                  </td>
                  <td>{b.supplier_invoice_date}</td>
                  <td>{b.po_no || '—'}</td>
                  <td className="text-end">{fmt(b.remaining)}</td>
                  <td className="text-end">{fmt(b.available)}</td>
                  <td className="text-end">
                    <AppButton
                      size="sm"
                      variant="soft-primary"
                      icon="solar:magic-stick-3-broken"
                      onClick={() => suggestFor(b.id)}
                      disabled={num(b.available) <= 0}
                    >
                      Suggest
                    </AppButton>
                  </td>
                </tr>
              ))}
              {!bills.length && (
                <tr>
                  <td colSpan={6} className="text-muted">
                    No posted bill of this supplier has anything left to settle.
                  </td>
                </tr>
              )}
            </tbody>
          </Table>

          <div className="d-flex justify-content-between align-items-center mb-2">
            <div className="fw-semibold">Lines</div>
            <AppButton
              size="sm"
              variant="soft-secondary"
              icon="solar:add-circle-broken"
              onClick={() =>
                append({ advance: '', vendor_bill: '', amount: '' })
              }
            >
              Add line
            </AppButton>
          </div>

          <Table size="sm" className="align-middle">
            <thead className="bg-light-subtle small">
              <tr>
                <th style={{ width: '38%' }}>Advance / credit</th>
                <th style={{ width: '38%' }}>Bill</th>
                <th className="text-end">Amount</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {fields.map((fieldItem, i) => {
                const currentLine = watchedLines[i] || {};
                const selectedBill = currentLine.vendor_bill
                  ? billById[String(currentLine.vendor_bill)]
                  : null;
                return (
                  <tr key={fieldItem.id}>
                    <td>
                      <Controller
                        control={control}
                        name={`lines.${i}.advance`}
                        render={({ field }) => (
                          <UniversalSearchableDropdown
                            value={field.value || ''}
                            options={creditOptions}
                            onChange={(val) =>
                              field.onChange(val ? String(val) : '')
                            }
                            placeholder="Select credit"
                            showIcon={false}
                          />
                        )}
                      />
                    </td>
                    <td>
                      <Controller
                        control={control}
                        name={`lines.${i}.vendor_bill`}
                        render={({ field }) => (
                          <UniversalSearchableDropdown
                            value={field.value || ''}
                            options={billOptions}
                            onChange={(val) =>
                              field.onChange(val ? String(val) : '')
                            }
                            placeholder="Select bill"
                            showIcon={false}
                          />
                        )}
                      />
                    </td>
                    <td className="text-end">
                      <Controller
                        control={control}
                        name={`lines.${i}.amount`}
                        render={({ field }) => (
                          <Form.Control
                            type="number"
                            step="0.001"
                            min="0"
                            value={field.value ?? ''}
                            onChange={(e) => field.onChange(e.target.value)}
                            placeholder="0.000"
                          />
                        )}
                      />
                      {selectedBill && (
                        <Form.Text className="text-muted">
                          bill available {fmt(selectedBill.available)}
                        </Form.Text>
                      )}
                    </td>
                    <td className="text-end">
                      <AppButton
                        size="sm"
                        variant="soft-danger"
                        icon="solar:trash-bin-minimalistic-broken"
                        onClick={() => remove(i)}
                        aria-label="Remove line"
                      />
                    </td>
                  </tr>
                );
              })}
              {fields.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-muted">
                    No lines yet.
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </>
      )}
    </CrudModal>
  );
};

export default AdjustmentModal;
