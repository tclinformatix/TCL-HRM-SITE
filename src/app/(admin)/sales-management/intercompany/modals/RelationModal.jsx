'use client';

import { useEffect, useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { Col, Form, Row, Spinner } from 'react-bootstrap';
import {
  CrudModal,
  RHFSwitch,
  RHFTextarea,
  UniversalSearchableDropdown,
  showToast,
  zodResolver,
} from '@/core';
import {
  INTERCOMPANY_RELATION_SCHEMA,
  getIntercompanyDefaults,
  toIntercompanyPayload,
} from '../config/form.config';
import { intercompanyApi } from '../utils/intercompanyApi';

const opts = (rows, label) =>
  (rows || []).map((r) => ({
    value: String(r.id ?? r.employee_id),
    label: label(r),
  }));
const accountLabel = (a) => `${a.code} - ${a.name}`;
const readVal = (e) => {
  const raw = e && typeof e === 'object' && 'target' in e ? e.target?.value : e;
  return raw == null ? '' : String(raw);
};

const Field = ({ label, required, help, error, children, md = 6 }) => (
  <Col md={md}>
    <Form.Label className="fs-12 fw-semibold mb-1">
      {label} {required && <span className="text-danger">*</span>}
    </Form.Label>
    {children}
    {help && <div className="fs-11 text-muted mt-1">{help}</div>}
    {error && <div className="text-danger fs-12 mt-1">{error}</div>}
  </Col>
);

/** Create or edit an inter-company relation. Pickers on each side load from that side's company. */
export default function RelationModal({
  show = false,
  onHide = () => {},
  relation = null,
  record = null,
  recordId = null,
  defaultCompany = '',
  companyId = '',
  onSaved = null,
  onSubmit = null,
  onSuccess = null,
  submitting = false,
  guideId,
}) {
  const active = relation || record || null;
  const resolvedId = active?.id || recordId || null;
  const isEdit = Boolean(resolvedId);
  const resolvedDefaultCompany = defaultCompany || companyId || '';

  const form = useForm({
    resolver: zodResolver(INTERCOMPANY_RELATION_SCHEMA),
    defaultValues: getIntercompanyDefaults(null, resolvedDefaultCompany),
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = form;

  const sellerCo = useWatch({ control, name: 'company' }) || '';
  const buyerCo = useWatch({ control, name: 'buyer_company' }) || '';

  const { data: detailData, isLoading: loadingDetail } = useQuery({
    queryKey: ['intercompany-relation-modal', resolvedId],
    enabled: Boolean(show && isEdit),
    queryFn: () => intercompanyApi.getById(resolvedId),
  });

  const { data: lookupRes, isLoading: loadingLookups } = useQuery({
    queryKey: ['intercompany-lookups', sellerCo, buyerCo],
    enabled: Boolean(show),
    staleTime: 30_000,
    queryFn: () =>
      intercompanyApi.getLookups(
        sellerCo || undefined,
        buyerCo || undefined
      ),
  });

  const effectiveRelation = detailData || active;

  useEffect(() => {
    if (!show) return;
    if (isEdit) {
      if (effectiveRelation?.seller_customer !== undefined || detailData) {
        reset(getIntercompanyDefaults(effectiveRelation));
      }
      return;
    }
    reset(getIntercompanyDefaults(null, resolvedDefaultCompany));
  }, [show, isEdit, effectiveRelation, detailData, resolvedDefaultCompany, reset]);

  const lookups = lookupRes?.data || { companies: [] };
  const seller = lookups.seller || {};
  const buyer = lookups.buyer || {};

  const companyOptions = useMemo(
    () =>
      (lookups.companies || []).map((c) => ({
        value: String(c.id),
        label: c.name,
      })),
    [lookups.companies]
  );
  const buyerOptions = useMemo(
    () => companyOptions.filter((c) => c.value !== sellerCo),
    [companyOptions, sellerCo]
  );

  const clearSide = (key) => {
    if (key === 'company') {
      setValue('seller_customer', '');
      setValue('due_from_account', '');
      setValue('ic_revenue_account', '');
      setValue('price_list', '');
    } else {
      setValue('buyer_vendor', '');
      setValue('due_to_account', '');
      setValue('receiving_warehouse', '');
      setValue('buyer_agent', '');
      setValue('seller_customer', '');
    }
  };

  const handleValidSubmit = async (values) => {
    const payload = toIntercompanyPayload(values);
    if (onSubmit) {
      await onSubmit(payload, form);
      return;
    }
    const res = isEdit
      ? await intercompanyApi.update(resolvedId, payload)
      : await intercompanyApi.create(payload);
    showToast(res?.message || 'Saved', 'success');
    onSaved?.(res?.data ?? res);
    onSuccess?.();
    onHide?.();
  };

  const renderDropdown = (name, options, placeholder, disabled, onPick) => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <UniversalSearchableDropdown
          options={options}
          value={field.value ? String(field.value) : ''}
          onChange={(e) => {
            const next = readVal(e);
            field.onChange(next);
            onPick?.(next);
          }}
          placeholder={placeholder}
          showIcon={false}
          disabled={disabled}
          isInvalid={Boolean(errors?.[name])}
        />
      )}
    />
  );

  const busy = Boolean(submitting || isSubmitting);
  const loading = Boolean(isEdit && loadingDetail && !detailData);

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="xl"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={busy}
      submitDisabled={loading}
      title={
        isEdit
          ? 'Edit Inter-company Relation'
          : 'Add Inter-company Relation'
      }
      submitLabel={isEdit ? 'Save Changes' : 'Create Relation'}
      guideId={
        guideId || (isEdit ? 'intercompany/detail.edit' : 'intercompany.create')
      }
    >
      {loading ? (
        <div className="text-center py-4">
          <Spinner animation="border" size="sm" className="me-2" />
          Loading relation…
        </div>
      ) : (
        <Row className="g-3">
          <Field
            label="Selling Company"
            required
            error={errors.company?.message}
          >
            {renderDropdown(
              'company',
              companyOptions,
              'Select company',
              isEdit,
              () => clearSide('company')
            )}
          </Field>
          <Field
            label="Buying Company"
            required
            help="A sister company. You need access to both companies."
            error={errors.buyer_company?.message}
          >
            {renderDropdown(
              'buyer_company',
              buyerOptions,
              'Select company',
              isEdit || !sellerCo,
              () => clearSide('buyer_company')
            )}
          </Field>

          <Col xs={12}>
            <div className="fs-13 fw-semibold border-bottom pb-1">
              Seller side
            </div>
          </Col>
          <Field
            label="Customer for the Buyer"
            required
            help="An inter-company customer whose sister company is the buyer."
            error={errors.seller_customer?.message}
          >
            {renderDropdown(
              'seller_customer',
              opts(
                seller.customers,
                (c) =>
                  `${c.customer_name}${c.customer_code ? ` (${c.customer_code})` : ''}`
              ),
              buyerCo ? 'Select customer' : 'Choose both companies first',
              !buyerCo || loadingLookups
            )}
          </Field>
          <Field
            label="Due-from Account"
            required
            help="Debited instead of trade receivable (asset)."
            error={errors.due_from_account?.message}
          >
            {renderDropdown(
              'due_from_account',
              opts(seller.asset_accounts, accountLabel),
              'Select account',
              !sellerCo
            )}
          </Field>
          <Field
            label="Inter-company Revenue"
            help="Optional. Blank = each item's revenue account."
          >
            {renderDropdown(
              'ic_revenue_account',
              opts(seller.revenue_accounts, accountLabel),
              'Item revenue account',
              !sellerCo
            )}
          </Field>
          <Field
            label="Inter-company Price List"
            help="Optional default for inter-company orders."
          >
            {renderDropdown(
              'price_list',
              opts(
                seller.price_lists,
                (p) => `${p.name}${p.code ? ` (${p.code})` : ''} · ${p.status}`
              ),
              'None',
              !sellerCo
            )}
          </Field>

          <Col xs={12}>
            <div className="fs-13 fw-semibold border-bottom pb-1">
              Buyer side
            </div>
          </Col>
          <Field
            label="Vendor for the Seller"
            required
            error={errors.buyer_vendor?.message}
          >
            {renderDropdown(
              'buyer_vendor',
              opts(
                buyer.vendors,
                (v) =>
                  `${v.supplier_name}${v.vendor_code ? ` (${v.vendor_code})` : ''}`
              ),
              'Select vendor',
              !buyerCo
            )}
          </Field>
          <Field
            label="Due-to Account"
            required
            help="Credited instead of accounts payable (liability)."
            error={errors.due_to_account?.message}
          >
            {renderDropdown(
              'due_to_account',
              opts(buyer.liability_accounts, accountLabel),
              'Select account',
              !buyerCo
            )}
          </Field>
          <Field
            label="Receiving Warehouse"
            required
            help="Mirrored goods receipts land here."
            error={errors.receiving_warehouse?.message}
          >
            {renderDropdown(
              'receiving_warehouse',
              opts(
                buyer.warehouses,
                (w) => `${w.name}${w.code ? ` (${w.code})` : ''}`
              ),
              'Select warehouse',
              !buyerCo
            )}
          </Field>
          <Field
            label="Buyer Document Owner"
            required
            help="Buyer employee who owns the mirrored PO, receipts and bills."
            error={errors.buyer_agent?.message}
          >
            {renderDropdown(
              'buyer_agent',
              opts(
                buyer.employees,
                (e) => `${e.employee_full_name} (${e.employee_id})`
              ),
              'Select employee',
              !buyerCo
            )}
          </Field>

          <Col md={9}>
            <RHFTextarea name="notes" label="Notes" rows={2} />
          </Col>
          <Col md={3} className="d-flex align-items-end pb-1">
            <RHFSwitch name="is_active" label="Active" />
          </Col>
        </Row>
      )}
    </CrudModal>
  );
}
