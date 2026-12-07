'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useFieldArray, useWatch } from 'react-hook-form';
import { Form, Table } from 'react-bootstrap';
import {
  AppButton,
  IconifyIcon,
  UniversalSearchableDropdown,
  formatMoney,
} from '@/core';
import { computeDocument } from '@/utils/salesCalculations';
import { priceResolveO2cApi } from '@/app/(admin)/sales-management/_shared/salesO2cApi';

export const EMPTY_LINE = {
  item: '',
  quantity: '1',
  unit_price: '',
  discount_percent: '',
  tax_code: '',
  description: '',
};

/** A saved document line as an editable row (keeps its id so the server updates, not replaces, it). */
export const lineToRow = (line, extra = []) => ({
  id: line.id,
  item: line.item,
  item_label: `${line.item_name} (${line.item_sku})`,
  uom_symbol: line.uom_symbol,
  quantity: String(line.quantity),
  unit_price: String(line.unit_price),
  price_source: line.price_source,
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

/** Rows as the API's line payload: a blank price is priced by the server from the price lists. */
export const rowsToPayload = (rows, extra = []) =>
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

const SOURCE_LABELS = {
  customer: 'Customer list',
  group: 'Group list',
  company: 'Company list',
  explicit: 'Chosen list',
  manual: 'Manual',
};

const readDropdownVal = (e) => {
  const raw = e && typeof e === 'object' && 'target' in e ? e.target?.value : e;
  return raw == null ? '' : String(raw);
};

/**
 * RHF `useFieldArray` line-item editor for quotations, sales orders, direct invoices, and notes.
 * Resolves unit prices live via the ERP `resolve_price` endpoint when an item or quantity changes,
 * unless manually overridden, and calculates totals with identical server rounding.
 */
const SalesLinesEditor = ({
  control,
  setValue,
  name = 'lines',
  companyId,
  customerId,
  priceListId,
  documentDate,
  kind = 'SALES',
  taxCodes = [],
  headerDiscountPercent = 0,
  headerDiscountAmount = 0,
  extraColumns = [],
  disabled = false,
}) => {
  const { fields, append, remove, update } = useFieldArray({
    control,
    name,
    keyName: 'fieldKey',
  });
  const rows = useWatch({ control, name }) || [];

  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const pending = useRef({});

  useEffect(() => {
    if (!companyId) {
      setItems([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      priceResolveO2cApi
        .getItems(companyId, search)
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
  }, [companyId, search]);

  const rateOf = useCallback(
    (taxCode) =>
      Number(
        taxCodes.find((t) => String(t.id) === String(taxCode))?.rate || 0
      ),
    [taxCodes]
  );

  const patchRow = useCallback(
    (index, patch) => {
      const current = rows[index] || {};
      update(index, { ...current, ...patch });
    },
    [rows, update]
  );

  const fetchPrice = useCallback(
    async (index, row) => {
      if (!row.item || !companyId) return;
      const token = Symbol('price');
      pending.current[index] = token;
      try {
        const res = await priceResolveO2cApi.resolve({
          company: companyId,
          item: row.item,
          customer: customerId || undefined,
          quantity: row.quantity || 1,
          date: documentDate || undefined,
          price_list: priceListId || undefined,
          kind,
        });
        if (pending.current[index] !== token) return;
        const price = res?.data;
        if (price?.found) {
          setValue(`${name}.${index}.unit_price`, String(price.unit_price ?? ''));
          setValue(`${name}.${index}.price_source`, price.source || '');
          setValue(
            `${name}.${index}.discount_percent`,
            Number(price.discount_percent) ? String(price.discount_percent) : ''
          );
        } else {
          setValue(`${name}.${index}.unit_price`, '');
          setValue(`${name}.${index}.price_source`, 'none');
        }
      } catch {
        if (pending.current[index] === token) {
          setValue(`${name}.${index}.price_source`, 'none');
        }
      }
    },
    [companyId, customerId, documentDate, kind, name, priceListId, setValue]
  );

  const onItem = (index, rawId) => {
    const itemId = rawId ? String(rawId) : '';
    const item = items.find((i) => String(i.id) === itemId);
    const current = rows[index] || {};
    const nextRow = {
      ...current,
      item: item?.id ?? itemId,
      item_label: item ? `${item.name} (${item.sku})` : current.item_label || '',
      uom_symbol: item?.sale_uom_symbol || '',
      description: item?.name || current.description || '',
      tax_code:
        current.tax_code ||
        (item?.default_tax_code ? String(item.default_tax_code) : ''),
      unit_price: '',
      price_source: '',
    };
    update(index, nextRow);
    fetchPrice(index, nextRow);
    setSearch('');
  };

  const onQuantity = (index, quantity) => {
    setValue(`${name}.${index}.quantity`, quantity);
    const current = rows[index] || {};
    if (current.price_source && current.price_source !== 'manual') {
      fetchPrice(index, { ...current, quantity });
    }
  };

  const totals = useMemo(
    () =>
      computeDocument(
        rows.map((r) => ({ ...r, tax_rate: rateOf(r.tax_code) })),
        headerDiscountPercent,
        headerDiscountAmount
      ),
    [rows, rateOf, headerDiscountPercent, headerDiscountAmount]
  );

  const itemOptions = useMemo(() => {
    const known = items.map((i) => ({
      value: String(i.id),
      label: `${i.name} (${i.sku})`,
    }));
    rows.forEach((r) => {
      if (r?.item && !known.some((o) => String(o.value) === String(r.item))) {
        known.push({
          value: String(r.item),
          label: r.item_label || String(r.item),
        });
      }
    });
    return known;
  }, [items, rows]);

  const taxOptions = useMemo(
    () =>
      taxCodes.map((t) => ({
        value: String(t.id),
        label: `${t.code} (${Number(t.rate)}%)`,
      })),
    [taxCodes]
  );

  return (
    <div>
      <div className="table-responsive">
        <Table bordered size="sm" className="align-middle fs-13 mb-2">
          <thead className="table-light">
            <tr>
              <th style={{ minWidth: 240 }}>Item</th>
              <th style={{ minWidth: 110 }}>Qty</th>
              <th style={{ minWidth: 60 }}>Unit</th>
              <th style={{ minWidth: 130 }}>Unit Price</th>
              <th style={{ minWidth: 90 }}>Disc %</th>
              <th style={{ minWidth: 140 }}>VAT</th>
              {extraColumns.map((c) => (
                <th key={c.key} style={{ minWidth: c.width || 150 }}>
                  {c.header}
                </th>
              ))}
              <th className="text-end" style={{ minWidth: 120 }}>
                Net
              </th>
              <th className="text-end" style={{ minWidth: 120 }}>
                Total
              </th>
              <th style={{ width: 40 }} />
            </tr>
          </thead>
          <tbody>
            {fields.length === 0 && (
              <tr>
                <td
                  colSpan={9 + extraColumns.length}
                  className="text-center text-muted py-3"
                >
                  No lines yet
                </td>
              </tr>
            )}
            {fields.map((fieldItem, i) => {
              const row = rows[i] || fieldItem;
              return (
                <tr key={fieldItem.fieldKey}>
                  <td>
                    <UniversalSearchableDropdown
                      options={itemOptions}
                      value={row.item ? String(row.item) : ''}
                      onChange={(e) => onItem(i, readDropdownVal(e))}
                      onSearchChange={setSearch}
                      placeholder="Search item"
                      showIcon={false}
                      disabled={disabled || Boolean(row.locked)}
                    />
                    {row.price_source === 'none' && (
                      <div className="text-danger fs-11 mt-1">
                        No list price — enter one.
                      </div>
                    )}
                  </td>
                  <td>
                    <Form.Control
                      size="sm"
                      type="number"
                      min="0"
                      step="0.001"
                      value={row.quantity ?? ''}
                      disabled={disabled}
                      onChange={(e) => onQuantity(i, e.target.value)}
                    />
                  </td>
                  <td className="text-muted">{row.uom_symbol || '—'}</td>
                  <td>
                    <Controller
                      control={control}
                      name={`${name}.${i}.unit_price`}
                      render={({ field }) => (
                        <Form.Control
                          size="sm"
                          type="number"
                          min="0"
                          step="0.001"
                          value={field.value ?? ''}
                          disabled={disabled}
                          placeholder="From price list"
                          onChange={(e) => {
                            field.onChange(e.target.value);
                            setValue(`${name}.${i}.price_source`, 'manual');
                          }}
                        />
                      )}
                    />
                    {row.price_source && row.price_source !== 'none' && (
                      <div className="text-muted fs-11 mt-1">
                        {SOURCE_LABELS[row.price_source] || row.price_source}
                      </div>
                    )}
                  </td>
                  <td>
                    <Controller
                      control={control}
                      name={`${name}.${i}.discount_percent`}
                      render={({ field }) => (
                        <Form.Control
                          size="sm"
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          value={field.value ?? ''}
                          disabled={disabled}
                          onChange={(e) => {
                            field.onChange(e.target.value);
                            setValue(`${name}.${i}.discount_amount`, '');
                          }}
                        />
                      )}
                    />
                  </td>
                  <td>
                    <Controller
                      control={control}
                      name={`${name}.${i}.tax_code`}
                      render={({ field }) => (
                        <UniversalSearchableDropdown
                          options={taxOptions}
                          value={field.value ? String(field.value) : ''}
                          onChange={(e) => field.onChange(readDropdownVal(e))}
                          placeholder="No VAT"
                          showIcon={false}
                          disabled={disabled}
                        />
                      )}
                    />
                  </td>
                  {extraColumns.map((c) => (
                    <td key={c.key}>
                      {c.render(row, (patch) => patchRow(i, patch))}
                    </td>
                  ))}
                  <td className="text-end font-monospace">
                    {formatMoney(totals.lines[i]?.net || 0)}
                  </td>
                  <td className="text-end font-monospace">
                    {formatMoney(totals.lines[i]?.total || 0)}
                  </td>
                  <td className="text-center">
                    {!disabled && !row.locked && (
                      <button
                        type="button"
                        className="btn btn-link text-danger p-0"
                        aria-label="Remove line"
                        onClick={() => remove(i)}
                      >
                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </div>
      <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
        {!disabled && (
          <AppButton
            size="sm"
            variant="soft-primary"
            icon="solar:add-circle-broken"
            onClick={() => append({ ...EMPTY_LINE })}
          >
            Add Line
          </AppButton>
        )}
        <SalesTotals totals={totals} className="ms-auto" />
      </div>
      {totals.headerExceedsBase && (
        <div className="text-danger fs-12 mt-1">
          The order discount is more than the order value.
        </div>
      )}
    </div>
  );
};

/** Gross -> discount -> net -> VAT -> total; takes computeDocument output or a saved document. */
export const SalesTotals = ({ totals, className = '' }) => {
  const rows = [
    ['Gross', totals.gross],
    ['Discount', -Number(totals.discount || 0)],
    ['Net (taxable)', totals.net],
    ['VAT', totals.tax],
  ];
  return (
    <Table
      size="sm"
      borderless
      className={`fs-13 mb-0 ${className}`}
      style={{ maxWidth: 320 }}
    >
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label}>
            <td className="text-muted">{label}</td>
            <td className="text-end font-monospace">
              {formatMoney(Number(value || 0))}
            </td>
          </tr>
        ))}
        <tr className="border-top">
          <td className="fw-bold">Total</td>
          <td className="text-end font-monospace fw-bold">
            {formatMoney(Number(totals.total || 0))}
          </td>
        </tr>
      </tbody>
    </Table>
  );
};

export default SalesLinesEditor;
