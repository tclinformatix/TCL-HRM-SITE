'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { Alert, Badge, Col, Form, Row, Table } from 'react-bootstrap';
import {
  AppButton,
  CrudModal,
  RHFCompanyField,
  RHFDatePicker,
  RHFNumberInput,
  RHFTextInput,
  UniversalSearchableDropdown,
  addMoney,
  handleFormError,
  mulMoney,
  readEventValue,
  showToast,
  subMoney,
  useCompanySolver,
  zodResolver,
} from '@/core';
import { vendorBillApi } from '../utils/vendorBillApi';
import { BILL_TYPES, fmt, toArray, toOpt } from '../utils/helper';
import {
  CREATE_VENDOR_BILL_SCHEMA,
  buildCreateVendorBillPayload,
  getCreateVendorBillDefaults,
} from '../config/form.config';

const num = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

const shareFor = (row, qty, amount) => {
  const available = num(row?.available_to_bill);
  return available > 0 ? (num(amount) * num(qty)) / available : 0;
};

const newLineSelection = (r) => ({
  include: true,
  billed_quantity: r.available_to_bill ?? r.received_quantity ?? '',
  invoice_unit_price: r.po_unit_price ?? '',
  vat_percentage: '',
  ait_percentage: '',
  discount_amount: '',
});

const VendorBillModal = ({
  show = false,
  companyId: propCompanyId = '',
  companies: propCompanies,
  suppliers = [],
  onHide = () => {},
  onSaved = null,
  onSubmit = null,
  submitting = false,
  showAlert = null,
  guideId = 'vendor-bill.create',
}) => {
  const notify = showAlert || showToast;
  const fixedCompanyId = propCompanyId || '';
  const form = useForm({
    resolver: zodResolver(CREATE_VENDOR_BILL_SCHEMA),
    defaultValues: {
      ...getCreateVendorBillDefaults(),
      company: fixedCompanyId,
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
    utilsApi: () => vendorBillApi.lookups.companies(),
    companies: propCompanies,
    companyId: fixedCompanyId,
    setValue,
    name: 'company',
    autoSelectSingle: true,
    enabled: show,
  });

  const watchedCompany = useWatch({ control, name: 'company' }) || '';
  const companyId = watchedCompany || fixedCompanyId || solvedCompanyId || '';
  const supplierId = useWatch({ control, name: 'supplier' }) || '';
  const poId = useWatch({ control, name: 'purchase_order' }) || '';
  const otherCharges = useWatch({ control, name: 'other_charges' }) || '';

  const [selected, setSelected] = useState({});
  const [adjustmentOverrides, setAdjustmentOverrides] = useState({});
  const [lineError, setLineError] = useState('');

  useEffect(() => {
    if (!show) return;
    reset({
      ...getCreateVendorBillDefaults(),
      company: fixedCompanyId || form.getValues('company') || '',
    });
    setSelected({});
    setAdjustmentOverrides({});
    setLineError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, reset]);

  const { data: fetchedSuppliersRes } = useQuery({
    queryKey: ['vendor-bill-suppliers', companyId],
    enabled: Boolean(show && companyId && (!suppliers || suppliers.length === 0)),
    staleTime: 30_000,
    queryFn: () => vendorBillApi.lookups.suppliers(companyId, ''),
  });

  const supplierOptions = useMemo(() => {
    const sourceList =
      suppliers && suppliers.length > 0
        ? suppliers
        : toArray(
            fetchedSuppliersRes?.results ??
              fetchedSuppliersRes?.data ??
              fetchedSuppliersRes
          );
    return toOpt(
      sourceList,
      (s) => String(s.id),
      (s) => s.supplier_name || s.name || s.label || String(s.id)
    );
  }, [suppliers, fetchedSuppliersRes]);

  const fetchSupplierOptions = useCallback(
    async (search) => {
      try {
        const res = await vendorBillApi.lookups.suppliers(companyId, search || '');
        const list = toArray(res?.results ?? res?.data ?? res);
        return {
          results: list.map((s) => ({
            value: String(s.id),
            label: s.supplier_name || s.name || s.label || String(s.id),
          })),
          next: false,
        };
      } catch {
        return { results: [], next: false };
      }
    },
    [companyId]
  );

  const {
    data: billableRes,
    isFetching: loadingRows,
    error: billableErr,
  } = useQuery({
    queryKey: ['vendor-bill-billable-grns', supplierId],
    enabled: Boolean(show && supplierId),
    staleTime: 10_000,
    queryFn: () => vendorBillApi.billableGrns({ supplier: supplierId }),
  });

  const rows = useMemo(
    () => toArray(billableRes?.data ?? billableRes?.results ?? billableRes),
    [billableRes]
  );

  const poOptions = useMemo(() => {
    const map = new Map();
    rows.forEach((r) => {
      if (r.purchase_order && !map.has(String(r.purchase_order))) {
        map.set(String(r.purchase_order), r.po_no || String(r.purchase_order));
      }
    });
    return Array.from(map, ([value, label]) => ({ value, label }));
  }, [rows]);

  const poRows = useMemo(
    () =>
      poId
        ? rows.filter((r) => String(r.purchase_order) === String(poId))
        : [],
    [rows, poId]
  );

  const toggleRow = (row) => {
    setSelected((prev) => {
      const id = row.grn_line;
      if (prev[id]?.include) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return { ...prev, [id]: newLineSelection(row) };
    });
  };

  const selectAll = () => {
    setSelected((prev) => {
      const next = { ...prev };
      poRows.forEach((r) => {
        if (!next[r.grn_line]?.include) next[r.grn_line] = newLineSelection(r);
      });
      return next;
    });
  };

  const unselectAll = () => {
    setSelected((prev) => {
      const next = { ...prev };
      poRows.forEach((r) => {
        delete next[r.grn_line];
      });
      return next;
    });
  };

  const setLine = (id, field, value) =>
    setSelected((prev) => ({
      ...prev,
      [id]: { ...prev[id], [field]: value },
    }));

  const chosen = useMemo(
    () => poRows.filter((r) => selected[r.grn_line]?.include),
    [poRows, selected]
  );

  const expectedAdjustments = useMemo(() => {
    const map = new Map();
    chosen.forEach((r) => {
      const qty = selected[r.grn_line]?.billed_quantity;
      (r.expected_adjustments || []).forEach((a) => {
        const prev = map.get(a.po_adjustment) || { ...a, amount: 0 };
        prev.amount += shareFor(r, qty, a.amount);
        map.set(a.po_adjustment, prev);
      });
    });
    return Array.from(map.values());
  }, [chosen, selected]);

  const estimate = useMemo(() => {
    let goods = 0;
    let discount = 0;
    chosen.forEach((r) => {
      const l = selected[r.grn_line] || {};
      goods = addMoney(
        goods,
        mulMoney(l.billed_quantity || 0, l.invoice_unit_price || 0, 3),
        3
      );
      const lineDisc =
        l.discount_amount !== '' && l.discount_amount != null
          ? l.discount_amount
          : shareFor(r, l.billed_quantity, r.expected_discount);
      discount = addMoney(discount, lineDisc, 3);
    });
    const adjustments = expectedAdjustments.reduce((sum, a) => {
      const override = adjustmentOverrides[a.po_adjustment];
      const amount =
        override !== undefined && override !== '' ? num(override) : a.amount;
      return a.direction === 'DEDUCT'
        ? subMoney(sum, amount, 3)
        : addMoney(sum, amount, 3);
    }, 0);
    const net = addMoney(
      addMoney(subMoney(goods, discount, 3), adjustments, 3),
      otherCharges || 0,
      3
    );
    return {
      goods,
      discount,
      adjustments,
      net,
    };
  }, [chosen, selected, expectedAdjustments, adjustmentOverrides, otherCharges]);

  const handleValidSubmit = async (values) => {
    setLineError('');
    if (chosen.length === 0) {
      setLineError('Select at least one GRN line to bill.');
      return;
    }

    const payload = buildCreateVendorBillPayload(
      values,
      chosen,
      selected,
      adjustmentOverrides
    );

    if (payload.line_items.some((li) => li.billed_quantity <= 0)) {
      setLineError(
        'Billed quantity must be greater than zero on every selected line.'
      );
      return;
    }

    if (
      payload.adjustments.some((a) => !Number.isFinite(a.amount) || a.amount < 0)
    ) {
      setLineError('Adjustment amounts must be zero or more.');
      return;
    }

    if (onSubmit) {
      await onSubmit(payload, form);
      return;
    }

    try {
      const created = await vendorBillApi.create(payload);
      notify('Vendor Bill created', 'success');
      onSaved?.(created?.data ?? created);
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to create Vendor Bill.');
      throw err;
    }
  };

  const busy = Boolean(submitting || isSubmitting);
  const displayError = lineError || billableErr?.message || '';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="New Vendor Bill"
      size="xl"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={busy}
      submitLabel="Create Draft"
      submitIcon="solar:diskette-broken"
      guideId={guideId}
      extraFooterContent={
        <span className="fw-semibold fs-13">
          <Badge bg="info" className="me-2">
            {chosen.length} line(s)
          </Badge>
          Est. before tax: {fmt(estimate.net)}
          <span className="text-muted small ms-1">
            (goods {fmt(estimate.goods)} − discount {fmt(estimate.discount)} ±
            adjustments {fmt(estimate.adjustments)}; VAT/AIT added on save)
          </span>
        </span>
      }
    >
      {displayError && <Alert variant="danger">{displayError}</Alert>}

      <Row className="g-3">
        {!fixedCompanyId && (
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
                setValue('purchase_order', '');
                setSelected({});
                setAdjustmentOverrides({});
              }}
            />
          </Col>
        )}

        <Col md={4}>
          <Form.Label className="fw-semibold">
            Supplier <span className="text-danger">*</span>
          </Form.Label>
          <Controller
            control={control}
            name="supplier"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={supplierOptions}
                fetchOptions={companyId ? fetchSupplierOptions : null}
                serverSearch={Boolean(companyId)}
                value={field.value || ''}
                onChange={(val) => {
                  const next = readEventValue(val)
                    ? String(readEventValue(val))
                    : '';
                  field.onChange(next);
                  setValue('purchase_order', '');
                  setSelected({});
                  setAdjustmentOverrides({});
                }}
                disabled={!companyId && (!suppliers || suppliers.length === 0)}
                placeholder="Select a supplier…"
                showIcon={false}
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

        <Col md={4}>
          <Form.Label className="fw-semibold">
            Purchase Order <span className="text-danger">*</span>
          </Form.Label>
          <Controller
            control={control}
            name="purchase_order"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={poOptions}
                value={field.value || ''}
                onChange={(val) => {
                  const next = val ? String(val) : '';
                  field.onChange(next);
                  setSelected({});
                  setAdjustmentOverrides({});
                }}
                placeholder={loadingRows ? 'Loading billable GRNs…' : 'Select a PO…'}
                disabled={!supplierId || loadingRows}
                loading={loadingRows}
                showIcon={false}
                isInvalid={Boolean(errors.purchase_order)}
              />
            )}
          />
          {errors.purchase_order?.message && (
            <div className="text-danger fs-12 mt-1">
              {errors.purchase_order.message}
            </div>
          )}
        </Col>

        <Col md={4}>
          <Form.Label className="fw-semibold">Bill Type</Form.Label>
          <Controller
            control={control}
            name="bill_type"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={BILL_TYPES}
                value={field.value || 'GOODS'}
                onChange={(val) => field.onChange(val || 'GOODS')}
                isClearable={false}
                searchable={false}
                showIcon={false}
              />
            )}
          />
        </Col>

        <Col md={4}>
          <RHFTextInput
            name="supplier_invoice_no"
            label="Supplier Invoice No"
            placeholder="e.g. INV-2026-001"
            required
          />
        </Col>

        <Col md={4}>
          <RHFDatePicker
            name="supplier_invoice_date"
            label="Invoice Date"
            required
          />
        </Col>

        <Col md={4}>
          <RHFDatePicker
            name="supplier_invoice_received_date"
            label="Invoice Received Date"
          />
        </Col>

        <Col md={4}>
          <RHFNumberInput
            name="exchange_rate"
            label="Exchange Rate (optional)"
            step="0.000001"
            min="0"
            placeholder="from PO"
          />
        </Col>

        <Col md={4}>
          <RHFNumberInput
            name="other_charges"
            label="Unplanned Charges (price variance)"
            step="0.001"
            min="0"
            placeholder="0.000"
          />
        </Col>

        <Col md={4}>
          <RHFTextInput name="remarks" label="Remarks" />
        </Col>

        <Col xs={12}>
          <div className="border rounded p-2 bg-light-subtle">
            <div className="d-flex align-items-center justify-content-between gap-2 mb-2 flex-wrap">
              <div className="small text-muted">
                Billable GRN lines{' '}
                {poId ? '' : '— select a PO to list its received goods'}
              </div>
              {poId && poRows.length > 0 && (
                <div className="d-flex gap-2">
                  <AppButton
                    variant="soft-secondary"
                    size="sm"
                    icon="solar:close-square-broken"
                    onClick={unselectAll}
                    disabled={busy || chosen.length === 0}
                  >
                    Unselect All
                  </AppButton>
                  <AppButton
                    variant="soft-primary"
                    size="sm"
                    icon="solar:check-square-broken"
                    onClick={selectAll}
                    disabled={busy || chosen.length === poRows.length}
                  >
                    Select All
                  </AppButton>
                </div>
              )}
            </div>

            {poId && poRows.length === 0 ? (
              <div className="text-muted p-2">
                No billable GRN lines for this PO.
              </div>
            ) : poId ? (
              <div className="table-responsive">
                <Table size="sm" className="align-middle mb-0">
                  <thead>
                    <tr>
                      <th style={{ width: 40 }} />
                      <th>Item</th>
                      <th>GRN</th>
                      <th className="text-end">Available</th>
                      <th className="text-end" style={{ width: 120 }}>
                        Bill Qty
                      </th>
                      <th className="text-end" style={{ width: 130 }}>
                        Inv. Price
                      </th>
                      <th
                        className="text-end"
                        style={{ width: 120 }}
                        title="Blank follows the PO line discount for this quantity"
                      >
                        Discount
                      </th>
                      <th className="text-end" style={{ width: 90 }}>
                        VAT %
                      </th>
                      <th className="text-end" style={{ width: 90 }}>
                        AIT %
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {poRows.map((r) => {
                      const l = selected[r.grn_line];
                      const on = Boolean(l?.include);
                      return (
                        <tr key={r.grn_line} className={on ? 'table-active' : ''}>
                          <td>
                            <Form.Check
                              type="checkbox"
                              checked={on}
                              onChange={() => toggleRow(r)}
                            />
                          </td>
                          <td>{r.item_name || r.item || '—'}</td>
                          <td className="small text-muted">{r.grn_no}</td>
                          <td className="text-end">{fmt(r.available_to_bill)}</td>
                          <td className="text-end">
                            <Form.Control
                              size="sm"
                              type="number"
                              step="0.001"
                              min="0"
                              disabled={!on}
                              value={l?.billed_quantity ?? ''}
                              onChange={(e) =>
                                setLine(
                                  r.grn_line,
                                  'billed_quantity',
                                  e.target.value
                                )
                              }
                            />
                          </td>
                          <td className="text-end">
                            <Form.Control
                              size="sm"
                              type="number"
                              step="0.000001"
                              min="0"
                              disabled={!on}
                              value={l?.invoice_unit_price ?? ''}
                              onChange={(e) =>
                                setLine(
                                  r.grn_line,
                                  'invoice_unit_price',
                                  e.target.value
                                )
                              }
                            />
                          </td>
                          <td className="text-end">
                            <Form.Control
                              size="sm"
                              type="number"
                              step="0.001"
                              min="0"
                              disabled={!on}
                              placeholder={
                                on
                                  ? fmt(
                                      shareFor(
                                        r,
                                        l?.billed_quantity,
                                        r.expected_discount
                                      )
                                    )
                                  : 'PO'
                              }
                              value={l?.discount_amount ?? ''}
                              onChange={(e) =>
                                setLine(
                                  r.grn_line,
                                  'discount_amount',
                                  e.target.value
                                )
                              }
                            />
                          </td>
                          <td className="text-end">
                            <Form.Control
                              size="sm"
                              type="number"
                              step="0.01"
                              min="0"
                              disabled={!on}
                              placeholder={
                                r.vat_percentage != null
                                  ? String(Number(r.vat_percentage))
                                  : 'PO'
                              }
                              value={l?.vat_percentage ?? ''}
                              onChange={(e) =>
                                setLine(
                                  r.grn_line,
                                  'vat_percentage',
                                  e.target.value
                                )
                              }
                            />
                          </td>
                          <td className="text-end">
                            <Form.Control
                              size="sm"
                              type="number"
                              step="0.01"
                              min="0"
                              disabled={!on}
                              placeholder={
                                r.ait_percentage != null
                                  ? String(Number(r.ait_percentage))
                                  : 'PO'
                              }
                              value={l?.ait_percentage ?? ''}
                              onChange={(e) =>
                                setLine(
                                  r.grn_line,
                                  'ait_percentage',
                                  e.target.value
                                )
                              }
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              </div>
            ) : null}
          </div>
        </Col>

        {expectedAdjustments.length > 0 && (
          <Col xs={12}>
            <div className="border rounded p-2">
              <div className="small text-muted mb-2">
                PO charges &amp; deductions for the billed quantity — leave blank
                to follow the PO; type the invoiced amount if the supplier
                billed a different figure (the difference shows as a variance).
              </div>
              <Table size="sm" className="align-middle mb-0">
                <thead>
                  <tr>
                    <th>Adjustment</th>
                    <th>Treatment</th>
                    <th className="text-end">Per PO</th>
                    <th className="text-end" style={{ width: 160 }}>
                      Invoiced
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {expectedAdjustments.map((a) => (
                    <tr key={a.po_adjustment}>
                      <td>
                        <span
                          className={`font-monospace fw-bold me-1 ${
                            a.direction === 'DEDUCT'
                              ? 'text-danger'
                              : 'text-success'
                          }`}
                        >
                          {a.direction === 'DEDUCT' ? '−' : '+'}
                        </span>
                        {a.name}
                      </td>
                      <td className="small text-muted">
                        {a.in_item_cost
                          ? 'In item cost (clears GR-IR)'
                          : 'Not in item cost (expense account)'}
                      </td>
                      <td className="text-end font-monospace">
                        {fmt(a.amount)}
                      </td>
                      <td className="text-end">
                        <Form.Control
                          size="sm"
                          type="number"
                          step="0.001"
                          min="0"
                          placeholder={fmt(a.amount)}
                          value={adjustmentOverrides[a.po_adjustment] ?? ''}
                          onChange={(e) =>
                            setAdjustmentOverrides((prev) => ({
                              ...prev,
                              [a.po_adjustment]: e.target.value,
                            }))
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </Col>
        )}
      </Row>
    </CrudModal>
  );
};

export default VendorBillModal;
