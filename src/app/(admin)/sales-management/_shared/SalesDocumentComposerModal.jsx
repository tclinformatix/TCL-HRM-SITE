'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  DocumentTotalsCard,
  IconifyIcon,
  RHFCompanyField,
  RHFDatePicker,
  RHFLineItemsGrid,
  RHFNumberInput,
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
import CustomerPicker from '@/components/form/CustomerPicker';
import { computeDocument } from '@/utils/salesCalculations';
import {
  customerDetailsLookupApi,
  priceResolveO2cApi,
} from './salesO2cApi';

export const EMPTY_SALES_LINE = {
  item: '',
  item_label: '',
  uom_symbol: '',
  quantity: '1',
  unit_price: '',
  price_source: '',
  discount_percent: '',
  discount_amount: '',
  tax_code: '',
  description: '',
};

/** Converts a saved document line into an editable row (preserving id for updates). */
export const salesLineToRow = (line, extra = []) => ({
  id: line.id,
  item: line.item ? String(line.item) : '',
  item_label: `${line.item_name} (${line.item_sku})`,
  uom_symbol: line.uom_symbol || '',
  quantity: String(line.quantity ?? '1'),
  unit_price: line.unit_price != null ? String(line.unit_price) : '',
  price_source: line.price_source || '',
  discount_percent: Number(line.discount_percent)
    ? String(line.discount_percent)
    : '',
  discount_amount: Number(line.discount_amount)
    ? String(line.discount_amount)
    : '',
  tax_code: line.tax_code ? String(line.tax_code) : '',
  description: line.description || '',
  ...Object.fromEntries(extra.map((k) => [k, line[k] ?? ''])),
});

/** Serializes editable line rows to the ERP document payload contract. */
export const salesRowsToPayload = (rows, extra = []) =>
  (rows || []).map((r) => ({
    ...(r.id ? { id: r.id } : {}),
    item: r.item,
    quantity: r.quantity,
    unit_price: r.unit_price === '' ? null : r.unit_price,
    discount_percent: r.discount_percent === '' ? null : r.discount_percent,
    discount_amount: r.discount_amount ? r.discount_amount : null,
    tax_code: r.tax_code || null,
    description: r.description || '',
    ...Object.fromEntries(extra.filter((k) => r[k]).map((k) => [k, r[k]])),
  }));

const PRICE_SOURCE_LABELS = {
  customer: 'Customer list',
  group: 'Group list',
  company: 'Company list',
  explicit: 'Chosen list',
  manual: 'Manual',
};

const BASE_HEADER = {
  company: '',
  customer: '',
  document_date: '',
  payment_term: '',
  price_list: '',
  salesperson: '',
  ship_to: '',
  project: '',
  customer_reference: '',
  header_discount_percent: '',
  header_discount_amount: '',
  notes: '',
  terms: '',
};

const optStr = () =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v)));

export function buildSalesComposerSchema(extraValidate, { requireCompany = false } = {}) {
  return z
    .object({
      company: requireCompany
        ? z
            .union([z.string(), z.number()])
            .transform((v) => String(v ?? '').trim())
            .refine((v) => v.length > 0, 'Select a company.')
        : optStr(),
      customer: z
        .union([z.string(), z.number()])
        .transform((v) => String(v ?? '').trim())
        .refine((v) => v.length > 0, 'Choose the customer.'),
      document_date: z
        .union([z.string(), z.null(), z.undefined()])
        .transform((v) => String(v ?? '').trim())
        .refine((v) => v.length > 0, 'Date is required.'),
      payment_term: optStr(),
      price_list: optStr(),
      salesperson: optStr(),
      ship_to: optStr(),
      project: optStr(),
      customer_reference: optStr(),
      header_discount_percent: optStr(),
      header_discount_amount: optStr(),
      notes: optStr(),
      terms: optStr(),
      lines: z.array(z.any()).default([]),
    })
    .passthrough()
    .superRefine((vals, ctx) => {
      const pickedLines = (vals.lines || []).filter((r) => r?.item);
      if (pickedLines.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['lines'],
          message: 'Add at least one line.',
        });
      } else if (pickedLines.some((r) => !(Number(r.quantity) > 0))) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['lines'],
          message: 'Every line needs a quantity greater than 0.',
        });
      }
      if (typeof extraValidate === 'function') {
        const extraMsg = extraValidate(vals);
        if (extraMsg) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['customer'],
            message: extraMsg,
          });
        }
      }
    });
}

export const ComposerSection = ({ title, icon }) => (
  <Col xs={12}>
    <div className="d-flex align-items-center gap-2 border-bottom pb-1 mb-1 mt-2">
      <IconifyIcon icon={icon} className="text-primary fs-18" />
      <h6 className="text-primary mb-0 fw-bold">{title}</h6>
    </div>
  </Col>
);

export const ComposerField = ({ label, required, md = 4, children, hint, error }) => (
  <Col md={md}>
    <Form.Group>
      <Form.Label className="text-dark fs-12 mb-1 fw-semibold">
        {label} {required && <span className="text-danger">*</span>}
      </Form.Label>
      {children}
      {hint && <Form.Text className="text-muted fs-11">{hint}</Form.Text>}
      {error && <div className="text-danger fs-12 mt-1">{error}</div>}
    </Form.Group>
  </Col>
);

const toOptions = (rows, valueKey, labelKey) =>
  (rows || []).map((r) => ({
    value: String(r[valueKey]),
    label: typeof labelKey === 'function' ? labelKey(r) : r[labelKey],
  }));

/**
 * Standard Architecture D Multi-Line Sales Document Composer Modal.
 *
 * Built on `@/core` CrudModal + autonomous RHFCompanyField/useCompanySolver +
 * RHFLineItemsGrid (`mode="editable"`) + DocumentTotalsCard + live ERP price resolution.
 */
const SalesDocumentComposerModal = ({
  show = false,
  onHide = () => {},
  companies = null,
  company = '',
  api,
  documentId = null,
  record = null,
  recordId = null,
  title,
  submitLabel,
  onSaved,
  onSubmit,
  onSuccess,
  submitting = false,
  kind = 'SALES',
  extraFields = [],
  renderExtra,
  lineExtras = [],
  extraColumns,
  lockCustomer = false,
  validate,
  guideId,
}) => {
  const resolvedId = documentId || record?.id || recordId || null;
  const isEdit = Boolean(resolvedId);
  const fixedCompanyId = company ? String(company) : '';

  const schema = useMemo(
    () =>
      buildSalesComposerSchema(validate, {
        requireCompany: !isEdit && !fixedCompanyId,
      }),
    [validate, isEdit, fixedCompanyId]
  );

  const initialExtra = useMemo(
    () => Object.fromEntries(extraFields.map((f) => [f.key, f.initial ?? ''])),
    [extraFields]
  );

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      ...BASE_HEADER,
      ...initialExtra,
      company: fixedCompanyId || (record?.company ? String(record.company) : ''),
      document_date: todayDhaka(),
      lines: [{ ...EMPTY_SALES_LINE }],
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = form;

  const utilsApiFn = useMemo(
    () => (api?.getUtils ? () => api.getUtils({ static: 'true' }) : undefined),
    [api]
  );

  const { companyId: solvedCompanyId } = useCompanySolver({
    utilsApi: utilsApiFn,
    companies,
    companyId: fixedCompanyId || undefined,
    setValue,
    name: 'company',
    autoSelectSingle: true,
    enabled: Boolean(show && !isEdit),
  });

  const values = useWatch({ control }) || {};
  const customerId = values.customer || '';
  const watchedLines = useMemo(
    () => (Array.isArray(values.lines) ? values.lines : []),
    [values.lines]
  );
  const priceKind = typeof kind === 'function' ? kind(values) : kind;

  const { data: detailRes, isLoading: loadingDetail } = useQuery({
    queryKey: ['sales-doc-detail', api?.basePath, resolvedId],
    enabled: Boolean(show && isEdit && api),
    queryFn: () =>
      typeof api.getById === 'function'
        ? api.getById(resolvedId)
        : api.detail(resolvedId),
  });

  const detailDoc = detailRes?.data ?? detailRes;
  const resolvedCompanyId = String(
    isEdit
      ? detailDoc?.company || record?.company || fixedCompanyId || values.company || ''
      : fixedCompanyId || values.company || solvedCompanyId || ''
  );

  const { data: lookupRes, isLoading: loadingLookups } = useQuery({
    queryKey: ['sales-doc-lookups', api?.basePath, resolvedCompanyId],
    enabled: Boolean(show && resolvedCompanyId && api),
    staleTime: 60_000,
    queryFn: () =>
      typeof api.getLookups === 'function'
        ? api.getLookups(resolvedCompanyId)
        : api.lookups(resolvedCompanyId),
  });

  const { data: customerDetail } = useQuery({
    queryKey: ['sales-doc-customer-addresses', customerId],
    enabled: Boolean(show && customerId),
    staleTime: 30_000,
    queryFn: () => customerDetailsLookupApi.getDetail(customerId),
  });

  const initializedKeyRef = useRef(null);

  useEffect(() => {
    if (!show) {
      initializedKeyRef.current = null;
      return;
    }
    if (isEdit) {
      if (!detailDoc || !detailDoc.id) return;
      const editKey = `edit:${detailDoc.id}`;
      if (initializedKeyRef.current === editKey) return;
      initializedKeyRef.current = editKey;
      const allKeys = [
        ...Object.keys(BASE_HEADER),
        ...extraFields.map((f) => f.key),
      ];
      reset({
        ...BASE_HEADER,
        ...initialExtra,
        ...Object.fromEntries(
          allKeys.map((k) => [k, detailDoc[k] != null ? String(detailDoc[k]) : ''])
        ),
        lines: (detailDoc.lines || []).map((l) => salesLineToRow(l, lineExtras)),
      });
    } else if (initializedKeyRef.current !== 'create') {
      initializedKeyRef.current = 'create';
      reset({
        ...BASE_HEADER,
        ...initialExtra,
        company: fixedCompanyId || solvedCompanyId || '',
        document_date: todayDhaka(),
        lines: [{ ...EMPTY_SALES_LINE }],
      });
    }
  }, [show, isEdit, detailDoc, reset, fixedCompanyId, solvedCompanyId, extraFields, initialExtra, lineExtras]);

  // Item search + live price resolution
  const [items, setItems] = useState([]);
  const [itemSearch, setItemSearch] = useState('');
  const pendingPriceRef = useRef({});

  useEffect(() => {
    if (!show || !resolvedCompanyId) {
      setItems([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      priceResolveO2cApi
        .getItems(resolvedCompanyId, itemSearch)
        .then((res) => {
          if (!cancelled) setItems(res?.data || []);
        })
        .catch(() => {
          if (!cancelled) setItems([]);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [show, resolvedCompanyId, itemSearch]);

  const lookups = useMemo(() => lookupRes?.data || {}, [lookupRes]);
  const taxCodes = useMemo(() => lookups.tax_codes || [], [lookups]);
  const addresses = useMemo(
    () => customerDetail?.data?.addresses || [],
    [customerDetail]
  );

  const options = useMemo(
    () => ({
      terms: toOptions(
        lookups.payment_terms,
        'id',
        (t) => `${t.name} — ${t.due_days} days`
      ),
      priceLists: toOptions(
        (lookups.price_lists || []).filter((p) => p.kind === priceKind),
        'id',
        (p) => `${p.code} v${p.version} — ${p.name}`
      ),
      projects: toOptions(
        lookups.projects,
        'project_code',
        (p) => `${p.project_code} — ${p.project_name}`
      ),
      salespeople: toOptions(
        lookups.salespeople,
        'employee_id',
        'employee_full_name'
      ),
      addresses: addresses
        .filter((a) => a.address_type !== 'BILLING')
        .map((a) => ({
          value: String(a.id),
          label: a.label || a.address_line,
        })),
      taxCodes: taxCodes.map((t) => ({
        value: String(t.id),
        label: `${t.code} (${Number(t.rate)}%)`,
      })),
    }),
    [lookups, addresses, priceKind, taxCodes]
  );

  const itemOptions = useMemo(() => {
    const known = items.map((i) => ({
      value: String(i.id),
      label: `${i.name} (${i.sku})`,
    }));
    watchedLines.forEach((r) => {
      if (r?.item && !known.some((o) => String(o.value) === String(r.item))) {
        known.push({
          value: String(r.item),
          label: r.item_label || String(r.item),
        });
      }
    });
    return known;
  }, [items, watchedLines]);

  const rateOf = useCallback(
    (taxCode) =>
      Number(
        taxCodes.find((t) => String(t.id) === String(taxCode))?.rate || 0
      ),
    [taxCodes]
  );

  const fetchPrice = useCallback(
    async (index, row) => {
      if (!row?.item || !resolvedCompanyId) return;
      const token = Symbol('price');
      pendingPriceRef.current[index] = token;
      try {
        const res = await priceResolveO2cApi.resolve({
          company: resolvedCompanyId,
          item: row.item,
          customer: customerId || undefined,
          quantity: row.quantity || 1,
          date: values.document_date || undefined,
          price_list: values.price_list || undefined,
          kind: priceKind,
        });
        if (pendingPriceRef.current[index] !== token) return;
        const price = res?.data;
        if (price?.found) {
          setValue(`lines.${index}.unit_price`, String(price.unit_price ?? ''));
          setValue(`lines.${index}.price_source`, price.source || '');
          setValue(
            `lines.${index}.discount_percent`,
            Number(price.discount_percent) ? String(price.discount_percent) : ''
          );
        } else {
          setValue(`lines.${index}.unit_price`, '');
          setValue(`lines.${index}.price_source`, 'none');
        }
      } catch {
        if (pendingPriceRef.current[index] === token) {
          setValue(`lines.${index}.price_source`, 'none');
        }
      }
    },
    [
      resolvedCompanyId,
      customerId,
      values.document_date,
      values.price_list,
      priceKind,
      setValue,
    ]
  );

  const handleCompanyChange = useCallback(() => {
    setValue('customer', '');
    setValue('payment_term', '');
    setValue('price_list', '');
    setValue('salesperson', '');
    setValue('ship_to', '');
    setValue('project', '');
    setValue('lines', [{ ...EMPTY_SALES_LINE }]);
  }, [setValue]);

  const handleCustomerChange = (id, customer) => {
    setValue('customer', id ? String(id) : '', { shouldValidate: true });
    setValue('ship_to', '');
    if (!getValues('payment_term') && customer?.payment_term) {
      setValue('payment_term', String(customer.payment_term));
    }
    const nextTax = customer?.default_tax_code
      ? String(customer.default_tax_code)
      : '';
    if (nextTax) {
      const currentLines = getValues('lines') || [];
      setValue(
        'lines',
        currentLines.map((r) => ({ ...r, tax_code: r.tax_code || nextTax }))
      );
    }
  };

  const totals = useMemo(
    () =>
      computeDocument(
        watchedLines.map((r) => ({ ...r, tax_rate: rateOf(r.tax_code) })),
        values.header_discount_percent,
        values.header_discount_amount
      ),
    [
      watchedLines,
      rateOf,
      values.header_discount_percent,
      values.header_discount_amount,
    ]
  );

  const totalsCardSummary = useMemo(
    () => ({
      subtotal: totals.gross,
      lineDiscountTotal: totals.lineDiscount,
      headerDiscount: totals.headerDiscount,
      discountTotal: totals.discount,
      netTotal: totals.net,
      taxTotal: totals.tax,
      grandTotal: totals.total,
    }),
    [totals]
  );

  const resolvedExtraCols = useMemo(() => {
    const raw =
      typeof extraColumns === 'function'
        ? extraColumns(lookups, values) || []
        : Array.isArray(extraColumns)
          ? extraColumns
          : [];
    return raw.map((c) => ({
      key: c.key,
      label: c.label || c.header,
      minWidth: c.minWidth || c.width || 150,
      render: ({ row, patchRow }) => c.render(row, patchRow),
    }));
  }, [extraColumns, lookups, values]);

  const gridColumns = useMemo(
    () => [
      {
        key: 'item',
        name: 'item',
        label: 'Item',
        minWidth: 230,
        required: true,
        render: ({ row, index, disabled, patchRow }) => (
          <div>
            <UniversalSearchableDropdown
              options={itemOptions}
              value={row.item ? String(row.item) : ''}
              onChange={(e) => {
                const rawId = readEventValue(e);
                const item = items.find((i) => String(i.id) === String(rawId));
                const nextPatch = {
                  item: item?.id != null ? String(item.id) : rawId,
                  item_label: item
                    ? `${item.name} (${item.sku})`
                    : row.item_label || '',
                  uom_symbol: item?.sale_uom_symbol || '',
                  description: item?.name || row.description || '',
                  tax_code:
                    row.tax_code ||
                    (item?.default_tax_code ? String(item.default_tax_code) : ''),
                  unit_price: '',
                  price_source: '',
                };
                patchRow(nextPatch);
                fetchPrice(index, { ...row, ...nextPatch });
                setItemSearch('');
              }}
              onSearchChange={setItemSearch}
              placeholder="Search item"
              showIcon={false}
              disabled={disabled || Boolean(row.locked)}
            />
            {row.price_source === 'none' && (
              <div className="text-danger fs-11 mt-1">
                No list price — enter one.
              </div>
            )}
          </div>
        ),
      },
      {
        key: 'quantity',
        name: 'quantity',
        label: 'Qty',
        type: 'quantity',
        minWidth: 105,
        step: '0.001',
        onValueChange: (val, { index, row }) => {
          if (row?.price_source && row.price_source !== 'manual') {
            fetchPrice(index, { ...row, quantity: val });
          }
        },
      },
      {
        key: 'uom_symbol',
        name: 'uom_symbol',
        label: 'Unit',
        type: 'readonly',
        minWidth: 64,
        cellClassName: 'text-muted',
      },
      {
        key: 'unit_price',
        name: 'unit_price',
        label: 'Unit Price',
        align: 'end',
        minWidth: 130,
        render: ({ row, index, disabled }) => (
          <div>
            <Controller
              control={control}
              name={`lines.${index}.unit_price`}
              render={({ field }) => (
                <Form.Control
                  size="sm"
                  type="number"
                  min="0"
                  step="0.001"
                  className="text-end font-monospace"
                  value={field.value ?? ''}
                  disabled={disabled}
                  placeholder="From price list"
                  onBlur={field.onBlur}
                  onChange={(e) => {
                    field.onChange(e.target.value);
                    setValue(`lines.${index}.price_source`, 'manual');
                  }}
                />
              )}
            />
            {row.price_source && row.price_source !== 'none' && (
              <div className="text-muted fs-11 mt-1 text-start">
                {PRICE_SOURCE_LABELS[row.price_source] || row.price_source}
              </div>
            )}
          </div>
        ),
      },
      {
        key: 'discount_percent',
        name: 'discount_percent',
        label: 'Disc %',
        type: 'percent',
        minWidth: 92,
        min: 0,
        max: 100,
        step: '0.01',
        onValueChange: (_val, { index }) => {
          setValue(`lines.${index}.discount_amount`, '');
        },
      },
      {
        key: 'tax_code',
        name: 'tax_code',
        label: 'VAT',
        type: 'select',
        minWidth: 140,
        placeholder: 'No VAT',
        options: options.taxCodes,
      },
      ...resolvedExtraCols,
      {
        key: 'net',
        label: 'Net',
        type: 'computed',
        align: 'end',
        isMoney: true,
        minWidth: 110,
        compute: (_row, index) => totals.lines[index]?.net || 0,
      },
      {
        key: 'total',
        label: 'Total',
        type: 'computed',
        align: 'end',
        isMoney: true,
        bold: true,
        minWidth: 115,
        compute: (_row, index) => totals.lines[index]?.total || 0,
      },
    ],
    [
      itemOptions,
      items,
      fetchPrice,
      control,
      setValue,
      options.taxCodes,
      resolvedExtraCols,
      totals.lines,
    ]
  );

  const handleValidSubmit = async (vals) => {
    const targetCompany = resolvedCompanyId || vals.company;
    if (!targetCompany) {
      showToast('Select a company first.', 'warning');
      return;
    }

    const pickedLines = (vals.lines || []).filter((r) => r?.item);
    const allHeaderKeys = [
      ...Object.keys(BASE_HEADER).filter((k) => k !== 'company'),
      ...extraFields.map((f) => f.key),
    ];
    const headerObj = Object.fromEntries(
      allHeaderKeys.map((k) => [k, vals[k] ?? ''])
    );
    const payload = {
      company: targetCompany,
      ...headerObj,
      lines: salesRowsToPayload(pickedLines, lineExtras),
    };
    Object.keys(payload).forEach((k) => {
      if (payload[k] === '') {
        payload[k] =
          k === 'notes' || k === 'terms' || k === 'customer_reference'
            ? ''
            : null;
      }
    });
    ['header_discount_percent', 'header_discount_amount'].forEach((k) => {
      if (payload[k] === null || payload[k] === '') payload[k] = '0';
    });

    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      const res = isEdit
        ? await api.update(resolvedId, payload)
        : await api.create(payload);
      showToast(res?.message || 'Saved', 'success');
      onSaved?.(res?.data ?? res);
      onSuccess?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to save document.');
    }
  };

  const setField = (key, val) => setValue(key, val);

  const renderDropdown = (key, list, placeholder) => (
    <Controller
      control={control}
      name={key}
      render={({ field }) => (
        <UniversalSearchableDropdown
          options={list}
          value={field.value ? String(field.value) : ''}
          onChange={(e) => field.onChange(readEventValue(e))}
          placeholder={placeholder}
          showIcon={false}
        />
      )}
    />
  );

  const busy = Boolean(submitting || isSubmitting);
  const loading = Boolean(loadingLookups || (isEdit && loadingDetail));

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={title}
      size="xl"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={busy}
      loading={loading}
      loadingMessage="Loading…"
      submitLabel={submitLabel}
      guideId={guideId}
    >
      <Row className="g-3">
        <ComposerSection title="Customer & Terms" icon="solar:user-id-broken" />

        {!fixedCompanyId && (
          <RHFCompanyField
            name="company"
            isEdit={isEdit}
            record={detailDoc || record}
            companies={companies}
            utilsApi={utilsApiFn}
            col={isEdit ? 12 : 4}
            onValueChange={handleCompanyChange}
          />
        )}

        <Col md={4}>
          <CustomerPicker
            companyId={resolvedCompanyId}
            value={customerId}
            onChange={handleCustomerChange}
            required
            disabled={lockCustomer || !resolvedCompanyId}
            params={
              priceKind === 'INTERCOMPANY'
                ? { customer_type: 'INTERCOMPANY' }
                : undefined
            }
          />
          {errors.customer?.message && (
            <div className="text-danger fs-12 mt-1">
              {errors.customer.message}
            </div>
          )}
        </Col>
        <Col md={4}>
          <RHFDatePicker name="document_date" label="Date" required />
        </Col>
        <Col md={4}>
          <RHFTextInput
            name="customer_reference"
            label="Customer Reference / PO"
          />
        </Col>
        <ComposerField label="Payment Term">
          {renderDropdown('payment_term', options.terms, "Customer's term")}
        </ComposerField>
        <ComposerField
          label="Price List"
          hint="Blank picks the best list for the customer."
        >
          {renderDropdown('price_list', options.priceLists, 'Automatic')}
        </ComposerField>
        <ComposerField label="Salesperson">
          {renderDropdown(
            'salesperson',
            options.salespeople,
            "Customer's salesperson"
          )}
        </ComposerField>
        <ComposerField label="Ship To / Site">
          {renderDropdown(
            'ship_to',
            options.addresses,
            customerId ? 'No delivery address' : 'Choose customer first'
          )}
        </ComposerField>
        <ComposerField label="Project">
          {renderDropdown('project', options.projects, 'None')}
        </ComposerField>

        {renderExtra?.({
          form: values,
          values,
          set: setField,
          lookups,
          control,
          errors,
        })}

        <ComposerSection title="Lines" icon="solar:list-check-broken" />
        <Col xs={12}>
          <RHFLineItemsGrid
            control={control}
            setValue={setValue}
            name="lines"
            mode="editable"
            columns={gridColumns}
            emptyRow={EMPTY_SALES_LINE}
            addLabel="Add Line"
            emptyText="No lines yet"
            showIndex={false}
            disabled={busy}
            renderFooter={() => (
              <div className="mt-2">
                <DocumentTotalsCard
                  compact
                  totals={totalsCardSummary}
                  subtotalLabel="Gross"
                  discountLabel="Discount"
                  headerDiscountLabel="Order Discount"
                  netLabel="Net (taxable)"
                  taxLabel="VAT"
                  totalLabel="Total"
                  showZeroRows
                />
                {totals.headerExceedsBase && (
                  <Alert
                    variant="danger"
                    className="py-2 px-3 mt-2 mb-0 fs-12 d-flex align-items-center gap-2"
                  >
                    <IconifyIcon
                      icon="solar:danger-circle-broken"
                      className="fs-16 flex-shrink-0"
                    />
                    <span>The order discount is more than the order value.</span>
                  </Alert>
                )}
              </div>
            )}
          />
        </Col>

        <ComposerSection
          title="Discount, Notes & Terms"
          icon="solar:document-text-broken"
        />
        <Col md={3}>
          <RHFNumberInput
            name="header_discount_percent"
            label="Order Discount %"
            min={0}
            max={100}
            step="0.01"
          />
        </Col>
        <Col md={3}>
          <RHFNumberInput
            name="header_discount_amount"
            label="Or Order Discount Amount"
            min={0}
            step="0.01"
          />
        </Col>
        <Col md={6}>
          <RHFTextarea name="notes" label="Notes" rows={2} />
        </Col>
        <Col md={12}>
          <RHFTextarea name="terms" label="Terms & Conditions" rows={2} />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default SalesDocumentComposerModal;
