'use client';

import { useEffect, useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFDatePicker,
  RHFNumberInput,
  RHFTextInput,
  RHFTextarea,
  UniversalSearchableDropdown,
  showToast,
  zodResolver,
} from '@/core';
import CustomerPicker from '@/components/form/CustomerPicker';
import { customerDetailsLookupApi } from '@/app/(admin)/sales-management/_shared/salesO2cApi';
import SalesLinesEditor, {
  EMPTY_LINE,
  lineToRow,
  rowsToPayload,
} from './SalesLinesEditor';

const today = () => new Date().toISOString().slice(0, 10);

const BASE_HEADER = {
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

export function buildSalesDocumentSchema(extraValidate) {
  return z
    .object({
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

export const Section = ({ title, icon }) => (
  <Col xs={12}>
    <div className="d-flex align-items-center gap-2 border-bottom pb-1 mb-1 mt-2">
      <IconifyIcon icon={icon} className="text-primary fs-18" />
      <h6 className="text-primary mb-0 fw-bold">{title}</h6>
    </div>
  </Col>
);

export const Field = ({ label, required, md = 4, children, hint, error }) => (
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

const opts = (rows, value, label) =>
  (rows || []).map((r) => ({
    value: String(r[value]),
    label: typeof label === 'function' ? label(r) : r[label],
  }));

const readDropdownVal = (e) => {
  const raw = e && typeof e === 'object' && 'target' in e ? e.target?.value : e;
  return raw == null ? '' : String(raw);
};

/**
 * RHF + Zod + CrudModal composer for sales quotations, sales orders, direct invoices,
 * and free-standing credit/debit notes.
 */
const SalesDocumentModal = ({
  show = false,
  onHide = () => {},
  companyId = '',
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
  const resolvedCompanyId = companyId || record?.company || '';

  const schema = useMemo(() => buildSalesDocumentSchema(validate), [validate]);
  const initialExtra = useMemo(
    () => Object.fromEntries(extraFields.map((f) => [f.key, f.initial ?? ''])),
    [extraFields]
  );

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      ...BASE_HEADER,
      ...initialExtra,
      document_date: today(),
      lines: [{ ...EMPTY_LINE }],
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = form;

  const values = useWatch({ control }) || {};
  const customerId = values.customer || '';
  const priceKind = typeof kind === 'function' ? kind(values) : kind;

  const { data: lookupRes, isLoading: loadingLookups } = useQuery({
    queryKey: ['sales-doc-lookups', api?.basePath, resolvedCompanyId],
    enabled: Boolean(show && resolvedCompanyId && api),
    staleTime: 60_000,
    queryFn: () =>
      typeof api.getLookups === 'function'
        ? api.getLookups(resolvedCompanyId)
        : api.lookups(resolvedCompanyId),
  });

  const { data: detailRes, isLoading: loadingDetail } = useQuery({
    queryKey: ['sales-doc-detail', api?.basePath, resolvedId],
    enabled: Boolean(show && isEdit && api),
    queryFn: () =>
      typeof api.getById === 'function'
        ? api.getById(resolvedId)
        : api.detail(resolvedId),
  });

  const { data: customerDetail } = useQuery({
    queryKey: ['sales-doc-customer-addresses', customerId],
    enabled: Boolean(show && customerId),
    staleTime: 30_000,
    queryFn: () => customerDetailsLookupApi.getDetail(customerId),
  });

  useEffect(() => {
    if (!show || !resolvedCompanyId) return;
    if (isEdit) {
      const doc = detailRes?.data ?? detailRes;
      if (!doc || !doc.id) return;
      const allKeys = [...Object.keys(BASE_HEADER), ...extraFields.map((f) => f.key)];
      reset({
        ...BASE_HEADER,
        ...initialExtra,
        ...Object.fromEntries(
          allKeys.map((k) => [k, doc[k] != null ? String(doc[k]) : ''])
        ),
        lines: (doc.lines || []).map((l) => lineToRow(l, lineExtras)),
      });
    } else {
      reset({
        ...BASE_HEADER,
        ...initialExtra,
        document_date: today(),
        lines: [{ ...EMPTY_LINE }],
      });
    }
  }, [show, resolvedCompanyId, isEdit, detailRes, reset]); // eslint-disable-line react-hooks/exhaustive-deps

  const lookups = lookupRes?.data || {};
  const addresses = customerDetail?.data?.addresses || [];

  const options = useMemo(
    () => ({
      terms: opts(
        lookups.payment_terms,
        'id',
        (t) => `${t.name} — ${t.due_days} days`
      ),
      priceLists: opts(
        (lookups.price_lists || []).filter((p) => p.kind === priceKind),
        'id',
        (p) => `${p.code} v${p.version} — ${p.name}`
      ),
      projects: opts(
        lookups.projects,
        'project_code',
        (p) => `${p.project_code} — ${p.project_name}`
      ),
      salespeople: opts(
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
    }),
    [lookups, addresses, priceKind]
  );

  const onCustomer = (id, customer) => {
    setValue('customer', id ? String(id) : '', { shouldValidate: true });
    setValue('ship_to', '');
    if (!values.payment_term && customer?.payment_term) {
      setValue('payment_term', String(customer.payment_term));
    }
    const nextTax = customer?.default_tax_code
      ? String(customer.default_tax_code)
      : '';
    if (nextTax) {
      const currentLines = form.getValues('lines') || [];
      setValue(
        'lines',
        currentLines.map((r) => ({ ...r, tax_code: r.tax_code || nextTax }))
      );
    }
  };

  const handleValidSubmit = async (vals) => {
    const pickedLines = (vals.lines || []).filter((r) => r?.item);
    const allHeaderKeys = [
      ...Object.keys(BASE_HEADER),
      ...extraFields.map((f) => f.key),
    ];
    const headerObj = Object.fromEntries(
      allHeaderKeys.map((k) => [k, vals[k] ?? ''])
    );
    const payload = {
      company: resolvedCompanyId,
      ...headerObj,
      lines: rowsToPayload(pickedLines, lineExtras),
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
  };

  const handleInvalidSubmit = (formErrs) => {
    const first =
      formErrs?.lines?.message ||
      formErrs?.customer?.message ||
      formErrs?.document_date?.message;
    if (first) showToast(first, 'warning');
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
          onChange={(e) => field.onChange(readDropdownVal(e))}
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
      onInvalidSubmit={handleInvalidSubmit}
      submitting={busy}
      loading={loading}
      loadingMessage="Loading…"
      submitLabel={submitLabel}
      guideId={guideId}
    >
      <Row className="g-3">
        <Section title="Customer & Terms" icon="solar:user-id-broken" />
        <Col md={4}>
          <CustomerPicker
            companyId={resolvedCompanyId}
            value={customerId}
            onChange={onCustomer}
            required
            disabled={lockCustomer}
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
        <Field label="Payment Term">
          {renderDropdown('payment_term', options.terms, "Customer's term")}
        </Field>
        <Field
          label="Price List"
          hint="Blank picks the best list for the customer."
        >
          {renderDropdown('price_list', options.priceLists, 'Automatic')}
        </Field>
        <Field label="Salesperson">
          {renderDropdown(
            'salesperson',
            options.salespeople,
            "Customer's salesperson"
          )}
        </Field>
        <Field label="Ship To / Site">
          {renderDropdown(
            'ship_to',
            options.addresses,
            customerId ? 'No delivery address' : 'Choose customer first'
          )}
        </Field>
        <Field label="Project">
          {renderDropdown('project', options.projects, 'None')}
        </Field>

        {renderExtra?.({
          form: values,
          values,
          set: setField,
          lookups,
          control,
          errors,
        })}

        <Section title="Lines" icon="solar:list-check-broken" />
        <Col xs={12}>
          <SalesLinesEditor
            control={control}
            setValue={setValue}
            name="lines"
            companyId={resolvedCompanyId}
            customerId={customerId}
            priceListId={values.price_list}
            documentDate={values.document_date}
            kind={priceKind}
            taxCodes={lookups.tax_codes || []}
            headerDiscountPercent={values.header_discount_percent}
            headerDiscountAmount={values.header_discount_amount}
            extraColumns={extraColumns?.(lookups, values)}
          />
          {errors.lines?.message && (
            <div className="text-danger fs-12 mt-1">{errors.lines.message}</div>
          )}
        </Col>

        <Section title="Discount, Notes & Terms" icon="solar:document-text-broken" />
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

export default SalesDocumentModal;
