'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { Alert, Col, Form, Row, Spinner, Table } from 'react-bootstrap';
import {
  AppButton,
  CrudModal,
  IconifyIcon,
  RHFCompanyField,
  RHFDatePicker,
  RHFNumberInput,
  RHFTextInput,
  RHFTextarea,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  useCompanySolver,
  zodResolver,
} from '@/core';
import { priceListApi } from '../utils/priceListApi';
import { PRICE_LIST_KIND_OPTIONS } from '../utils/helper';
import {
  EMPTY_PRICE_LIST_LINE,
  PRICE_LIST_SCHEMA,
  getPriceListDefaults,
  toPriceListPayload,
} from '../config/form.config';

const mapOpts = (rows, valueKey, labelKey) =>
  (rows || []).map((r) => ({
    value: String(r[valueKey]),
    label: typeof labelKey === 'function' ? labelKey(r) : r[labelKey],
  }));

export default function PriceListModal({
  show = false,
  onHide = () => {},
  companyId: propCompanyId = '',
  companies: propCompanies,
  record = null,
  recordId = null,
  onSaved = null,
  onSubmit = null,
  onSuccess = null,
  submitting = false,
  guideId,
}) {
  const resolvedId = record?.id || recordId || null;
  const isEdit = Boolean(resolvedId);
  const fixedCompanyId = propCompanyId || record?.company || '';

  const [itemSearch, setItemSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(itemSearch.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [itemSearch]);

  const form = useForm({
    resolver: zodResolver(PRICE_LIST_SCHEMA),
    defaultValues: {
      ...getPriceListDefaults(null),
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
    utilsApi: () => priceListApi.getUtils({ static: 'true' }),
    companies: propCompanies,
    companyId: fixedCompanyId,
    setValue,
    name: 'company',
    autoSelectSingle: true,
    enabled: show && !isEdit,
  });

  const watchedCompany = useWatch({ control, name: 'company' }) || '';
  const resolvedCompanyId =
    watchedCompany || fixedCompanyId || solvedCompanyId || '';

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'lines',
  });
  const watchedLines = useWatch({ control, name: 'lines' }) || [];

  const { data: lookupRes, isLoading: loadingLookups } = useQuery({
    queryKey: ['price-list-lookups', resolvedCompanyId],
    enabled: Boolean(show && resolvedCompanyId),
    staleTime: 60_000,
    queryFn: async () => {
      const res = await priceListApi.getLookups(resolvedCompanyId);
      return res?.data ?? res;
    },
  });

  const { data: itemsRes, isFetching: loadingItems } = useQuery({
    queryKey: ['price-list-items', resolvedCompanyId, debouncedSearch],
    enabled: Boolean(show && resolvedCompanyId),
    staleTime: 30_000,
    queryFn: async () => {
      const res = await priceListApi.getItems(
        resolvedCompanyId,
        debouncedSearch
      );
      return res?.data ?? res ?? [];
    },
  });

  const { data: detailRecord, isLoading: loadingDetail } = useQuery({
    queryKey: ['price-list-modal-detail', resolvedId],
    enabled: Boolean(show && isEdit),
    queryFn: () => priceListApi.getById(resolvedId),
  });

  const effectiveRecord = detailRecord || record || null;
  const isVersionLocked = Boolean(
    isEdit && Number(effectiveRecord?.version || 1) > 1
  );

  useEffect(() => {
    if (!show) return;
    if (isEdit) {
      if (effectiveRecord) {
        reset({
          ...getPriceListDefaults(effectiveRecord),
          company: effectiveRecord?.company ? String(effectiveRecord.company) : '',
        });
      }
      return;
    }
    reset({
      ...getPriceListDefaults(null),
      company: fixedCompanyId || form.getValues('company') || '',
    });
    setItemSearch('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, isEdit, effectiveRecord, reset]);

  const lookups = lookupRes || {};
  const loadedItems = Array.isArray(itemsRes) ? itemsRes : [];
  const maxDiscount = lookups.max_discount_percent;

  const itemsById = useMemo(() => {
    const map = new Map();
    loadedItems.forEach((it) => map.set(String(it.id), it));
    return map;
  }, [loadedItems]);

  const optionLists = useMemo(
    () => ({
      kinds:
        Array.isArray(lookups.kinds) && lookups.kinds.length > 0
          ? lookups.kinds
          : PRICE_LIST_KIND_OPTIONS,
      currencies: mapOpts(lookups.currencies, 'id', (c) =>
        c.name ? `${c.code} — ${c.name}` : c.code
      ),
      customers: mapOpts(lookups.customers, 'id', (c) =>
        c.customer_code
          ? `${c.customer_code} — ${c.customer_name}`
          : c.customer_name
      ),
      groups: mapOpts(lookups.customer_groups, 'id', (g) =>
        g.code ? `${g.code} — ${g.name}` : g.name
      ),
      items: mapOpts(loadedItems, 'id', (it) =>
        it.sku ? `${it.sku} — ${it.name}` : it.name
      ),
    }),
    [lookups, loadedItems]
  );

  const handleValidSubmit = async (values) => {
    if (!isEdit && !resolvedCompanyId) {
      showToast('Select a company first.', 'warning');
      return;
    }
    const payload = toPriceListPayload(values, {
      companyId: resolvedCompanyId,
      isEdit,
      isVersionLocked,
    });
    if (onSubmit) {
      await onSubmit(payload, form);
      return;
    }
    try {
      if (isEdit) {
        await priceListApi.update(resolvedId, payload);
        showToast('Price list updated.', 'success');
      } else {
        await priceListApi.create(payload);
        showToast('Price list created.', 'success');
      }
      onSaved?.();
      onSuccess?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to save price list.');
      throw err;
    }
  };

  const renderDropdown = (name, options, placeholder, { disabled = false, onSelect } = {}) => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <UniversalSearchableDropdown
          options={options}
          value={field.value ? String(field.value) : ''}
          onChange={(e) => {
            const raw = readEventValue(e);
            const next = raw != null && raw !== '' ? String(raw) : '';
            field.onChange(next);
            onSelect?.(next);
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
  const loading = Boolean(loadingLookups || (isEdit && loadingDetail && !record));

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={
        isEdit
          ? `Edit Price List — ${effectiveRecord?.code || effectiveRecord?.name || ''}`
          : 'New Price List'
      }
      size="xl"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={busy}
      submitDisabled={loading}
      submitLabel={isEdit ? 'Save Changes' : 'Create Price List'}
      guideId={
        guideId || (isEdit ? 'price-lists/detail.edit' : 'price-lists.create')
      }
    >
      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" size="sm" className="me-2" />
          Loading price list…
        </div>
      ) : (
        <Row className="g-3">
          {!isEdit && !fixedCompanyId && (
            <Col md={12}>
              <RHFCompanyField
                name="company"
                label="Company"
                companies={companies}
                loading={companiesLoading}
                required
                disabled={busy}
                onCompanyChange={() => {
                  setValue('currency', '');
                  setValue('customer', '');
                  setValue('customer_group', '');
                  setValue('lines', [{ ...EMPTY_PRICE_LIST_LINE }]);
                }}
              />
            </Col>
          )}

          {isVersionLocked && (
            <Col xs={12}>
              <Alert variant="info" className="py-2 fs-13 mb-0">
                This is v{effectiveRecord?.version}. Kind, currency, customer,
                and customer group stay fixed across versions — you can edit
                validity dates, priority, notes, and item prices.
              </Alert>
            </Col>
          )}

          <Col md={6}>
            <RHFTextInput name="name" label="Name" required />
          </Col>

          <Col md={3}>
            <Form.Group>
              <Form.Label className="text-dark fs-12 mb-1 fw-semibold">
                Kind <span className="text-danger">*</span>
              </Form.Label>
              {renderDropdown('kind', optionLists.kinds, 'Select kind', {
                disabled: isVersionLocked,
              })}
              {errors.kind?.message && (
                <div className="text-danger fs-12 mt-1">
                  {errors.kind.message}
                </div>
              )}
            </Form.Group>
          </Col>

          <Col md={3}>
            <RHFNumberInput
              name="priority"
              label="Priority (lower wins)"
              min={1}
              step={1}
            />
          </Col>

          <Col md={4}>
            <Form.Group>
              <Form.Label className="text-dark fs-12 mb-1 fw-semibold">
                Currency
              </Form.Label>
              {renderDropdown(
                'currency',
                optionLists.currencies,
                'Base currency',
                { disabled: isVersionLocked }
              )}
            </Form.Group>
          </Col>

          <Col md={4}>
            <Form.Group>
              <Form.Label className="text-dark fs-12 mb-1 fw-semibold">
                Customer (optional)
              </Form.Label>
              {renderDropdown(
                'customer',
                optionLists.customers,
                'All customers',
                {
                  disabled: isVersionLocked,
                  onSelect: (val) => {
                    if (val) setValue('customer_group', '');
                  },
                }
              )}
            </Form.Group>
          </Col>

          <Col md={4}>
            <Form.Group>
              <Form.Label className="text-dark fs-12 mb-1 fw-semibold">
                Customer Group (optional)
              </Form.Label>
              {renderDropdown(
                'customer_group',
                optionLists.groups,
                'None (or customer above)',
                {
                  disabled: isVersionLocked,
                  onSelect: (val) => {
                    if (val) setValue('customer', '');
                  },
                }
              )}
              {errors.customer_group?.message && (
                <div className="text-danger fs-12 mt-1">
                  {errors.customer_group.message}
                </div>
              )}
            </Form.Group>
          </Col>

          <Col md={3}>
            <RHFDatePicker name="valid_from" label="Valid From" required />
          </Col>

          <Col md={3}>
            <RHFDatePicker name="valid_to" label="Valid To (optional)" />
          </Col>

          <Col md={6}>
            <RHFTextarea name="notes" label="Notes" rows={1} />
          </Col>

          <Col xs={12}>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 border-top pt-3 mt-1 mb-2">
              <div>
                <h6 className="mb-0 fw-bold text-primary d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:box-minimalistic-broken" />
                  Item Price Lines ({fields.length})
                </h6>
                {maxDiscount != null && (
                  <small className="text-muted">
                    Sales max discount cap: {maxDiscount}%
                  </small>
                )}
              </div>

              <div className="d-flex align-items-center gap-2">
                <Form.Control
                  size="sm"
                  type="search"
                  placeholder="Filter item lookup…"
                  value={itemSearch}
                  onChange={(e) => setItemSearch(e.target.value)}
                  style={{ width: 210 }}
                />
                {loadingItems && <Spinner animation="border" size="sm" />}
                <AppButton
                  variant="soft-primary"
                  size="sm"
                  icon="solar:add-circle-broken"
                  onClick={() => append({ ...EMPTY_PRICE_LIST_LINE })}
                >
                  Add Line
                </AppButton>
              </div>
            </div>

            {errors.lines?.message && (
              <div className="text-danger fs-12 mb-2">
                {errors.lines.message}
              </div>
            )}

            <Table bordered hover responsive size="sm" className="align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th style={{ minWidth: 260 }}>Item *</th>
                  <th style={{ width: 90 }}>Unit</th>
                  <th style={{ width: 110 }}>Min Qty</th>
                  <th style={{ width: 140 }}>Unit Price *</th>
                  <th style={{ width: 120 }}>Discount %</th>
                  <th style={{ width: 50 }} />
                </tr>
              </thead>
              <tbody>
                {fields.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center text-muted py-3">
                      No item lines yet. Click Add Line to set item prices.
                    </td>
                  </tr>
                )}
                {fields.map((fieldItem, idx) => {
                  const rowVals = watchedLines[idx] || {};
                  const selectedItem = rowVals.item
                    ? itemsById.get(String(rowVals.item))
                    : null;
                  const rowOptions =
                    rowVals.item &&
                    !itemsById.has(String(rowVals.item)) &&
                    rowVals.item_label
                      ? [
                          {
                            value: String(rowVals.item),
                            label: rowVals.item_label,
                          },
                          ...optionLists.items,
                        ]
                      : optionLists.items;

                  const lineErr = errors.lines?.[idx];
                  const unitLabel =
                    rowVals.uom_symbol ||
                    selectedItem?.sale_uom_symbol ||
                    selectedItem?.base_uom_symbol ||
                    '—';

                  return (
                    <tr key={fieldItem.id}>
                      <td>
                        <Controller
                          control={control}
                          name={`lines.${idx}.item`}
                          render={({ field }) => (
                            <UniversalSearchableDropdown
                              options={rowOptions}
                              value={field.value ? String(field.value) : ''}
                              onChange={(e) => {
                                const raw = e && typeof e === 'object' && 'target' in e ? e.target?.value : e;
                                const next = raw != null && raw !== '' ? String(raw) : '';
                                field.onChange(next);
                                const picked = itemsById.get(next);
                                if (picked) {
                                  setValue(
                                    `lines.${idx}.item_label`,
                                    picked.sku
                                      ? `${picked.sku} — ${picked.name}`
                                      : picked.name
                                  );
                                  const uomId =
                                    picked.sale_uom || picked.base_uom || '';
                                  const uomSym =
                                    picked.sale_uom_symbol ||
                                    picked.base_uom_symbol ||
                                    '';
                                  setValue(
                                    `lines.${idx}.uom`,
                                    uomId ? String(uomId) : ''
                                  );
                                  setValue(`lines.${idx}.uom_symbol`, uomSym);
                                }
                              }}
                              placeholder="Select sellable item…"
                              showIcon={false}
                              isInvalid={Boolean(lineErr?.item)}
                            />
                          )}
                        />
                        {lineErr?.item?.message && (
                          <div className="text-danger fs-11 mt-1">
                            {lineErr.item.message}
                          </div>
                        )}
                      </td>
                      <td className="text-center text-muted fs-12">
                        {unitLabel}
                      </td>
                      <td>
                        <RHFNumberInput
                          name={`lines.${idx}.min_quantity`}
                          min={0.001}
                          step="any"
                        />
                      </td>
                      <td>
                        <RHFNumberInput
                          name={`lines.${idx}.unit_price`}
                          min={0}
                          step="any"
                        />
                      </td>
                      <td>
                        <RHFNumberInput
                          name={`lines.${idx}.discount_percent`}
                          min={0}
                          max={100}
                          step="any"
                        />
                      </td>
                      <td className="text-center">
                        <AppButton
                          variant="soft-danger"
                          size="sm"
                          icon="solar:trash-bin-trash-broken"
                          aria-label="Remove line"
                          onClick={() => remove(idx)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </Col>
        </Row>
      )}
    </CrudModal>
  );
}
