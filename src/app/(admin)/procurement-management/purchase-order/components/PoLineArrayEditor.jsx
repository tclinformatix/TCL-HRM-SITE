'use client';

import React, { useMemo, useState } from 'react';
import { Controller, useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { Card, Row, Col, Table, Form, Badge, Button } from 'react-bootstrap';
import {
  AppButton,
  IconifyIcon,
  UniversalSearchableDropdown,
} from '@/core';
import { formatAmount } from '@/utils/numberFormatter';
import { computeLine, computePoTotals, round3 } from '../utils/poCalculations';
import {
  CREATE_PO_LINE_DEFAULT,
  SETTLE_EMPLOYEE,
} from '../config/form.config';
import {
  SignedHeader,
  LineTotalWithReceipt,
  TotalsWaterfall,
  buildWaterfallRows,
} from './PoCalculationParts';
import PoAdjustmentsEditor from './PoAdjustmentsEditor';
import { shopBillLabel } from './ShopBillsEditor';
import ItemPriceHistoryModal from './ItemPriceHistoryModal';

const PoLineArrayEditor = ({
  isDirect = true,
  isEmployeeSettled = false,
  itemOptions = [],
  uomOptions = [],
  currencyOptions = [],
  employeeOptions = [],
  loadingSourceLines = false,
  companyId = '',
}) => {
  const {
    control,
    register,
    setValue,
    formState: { errors },
  } = useFormContext();

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'line_items',
  });

  const watchedLines = useWatch({ control, name: 'line_items' }) || [];
  const watchedAdjustments = useWatch({ control, name: 'adjustments' }) || [];
  const watchedShopBills = useWatch({ control, name: 'shop_bills' }) || [];
  const defaultVat =
    useWatch({ control, name: 'default_value_added_tax_percentage' }) || '15.000';
  const defaultAit =
    useWatch({ control, name: 'default_advance_income_tax_percentage' }) || '5.000';
  const advanceRecoveryPct =
    useWatch({ control, name: 'advance_recovery_percent' }) || '';
  const purchaseCurrencyId =
    useWatch({ control, name: 'purchase_currency_id' }) || '';
  const exchangeCurrencyId =
    useWatch({ control, name: 'exchange_currency_id' }) || '';
  const exchangeRate = useWatch({ control, name: 'exchange_rate' }) || '1';
  const settlementEmployeeId =
    useWatch({ control, name: 'settlement_employee_id' }) || '';

  const [priceHistoryItem, setPriceHistoryItem] = useState(null);

  const selectedCurrency = useMemo(
    () =>
      currencyOptions.find(
        (c) => String(c.value) === String(purchaseCurrencyId)
      ),
    [currencyOptions, purchaseCurrencyId]
  );
  const currencySymbol = selectedCurrency?.symbol || selectedCurrency?.code || '';

  const exchangeCurrency = useMemo(
    () =>
      currencyOptions.find(
        (c) => String(c.value) === String(exchangeCurrencyId)
      ),
    [currencyOptions, exchangeCurrencyId]
  );
  const exchangeSymbol = exchangeCurrency?.symbol || exchangeCurrency?.code || '';

  const shopBillDropdownOptions = useMemo(
    () =>
      watchedShopBills.map((bill, idx) => ({
        value: bill.ref,
        label: `Bill #${idx + 1}: ${shopBillLabel(bill)}`,
      })),
    [watchedShopBills]
  );

  const settlementEmployeeLabel = useMemo(() => {
    if (!isEmployeeSettled) return undefined;
    const found = employeeOptions.find(
      (e) => String(e.value) === String(settlementEmployeeId)
    );
    return found?.label || 'the employee';
  }, [isEmployeeSettled, employeeOptions, settlementEmployeeId]);

  const activeLines = useMemo(
    () =>
      isDirect
        ? watchedLines
        : watchedLines.filter((line) => Boolean(line?.checked)),
    [isDirect, watchedLines]
  );

  const totals = useMemo(() => {
    const computed = activeLines.map((line) =>
      computeLine({
        qty: line.ordered_quantity,
        unitPrice: line.unit_price,
        vatPct: line.value_added_tax_percentage,
        aitPct: isEmployeeSettled ? 0 : line.advance_income_tax_percentage,
        discount: line.discount_amount,
      })
    );
    return computePoTotals(computed, { adjustments: watchedAdjustments });
  }, [activeLines, watchedAdjustments, isEmployeeSettled]);

  const handleAddLine = () => {
    append({
      ...CREATE_PO_LINE_DEFAULT,
      value_added_tax_percentage: round3(defaultVat || 0).toFixed(3),
      advance_income_tax_percentage: isEmployeeSettled
        ? '0.000'
        : round3(defaultAit || 0).toFixed(3),
      shop_bill_ref:
        isEmployeeSettled && watchedShopBills.length === 1
          ? watchedShopBills[0].ref
          : '',
    });
  };

  const handleToggleAll = (checked) => {
    watchedLines.forEach((_, idx) => {
      setValue(`line_items.${idx}.checked`, checked, {
        shouldValidate: true,
        shouldDirty: true,
      });
    });
  };

  const handleApplyDefaultsToLines = () => {
    watchedLines.forEach((_, idx) => {
      setValue(
        `line_items.${idx}.value_added_tax_percentage`,
        round3(defaultVat || 0).toFixed(3),
        { shouldValidate: true, shouldDirty: true }
      );
      setValue(
        `line_items.${idx}.advance_income_tax_percentage`,
        isEmployeeSettled ? '0.000' : round3(defaultAit || 0).toFixed(3),
        { shouldValidate: true, shouldDirty: true }
      );
    });
  };

  const allChecked =
    watchedLines.length > 0 && watchedLines.every((l) => Boolean(l?.checked));

  const lineItemsRootError = errors?.line_items?.message;
  const adjustmentsError = errors?.adjustments?.message;

  const advanceRecoveryAmount = useMemo(() => {
    const pct = Number(advanceRecoveryPct || 0);
    if (!pct || isEmployeeSettled) return 0;
    return round3((totals.grandTotal * pct) / 100);
  }, [advanceRecoveryPct, totals.grandTotal, isEmployeeSettled]);

  const showExchangePreview =
    exchangeCurrencyId &&
    purchaseCurrencyId &&
    String(exchangeCurrencyId) !== String(purchaseCurrencyId) &&
    Number(exchangeRate) > 0;

  return (
    <>
      <Card className="border shadow-none mb-3">
        <Card.Header className="bg-light-subtle d-flex flex-wrap justify-content-between align-items-center gap-2 py-2 px-3">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:box-broken" className="text-primary fs-18" />
            <span className="fw-semibold text-dark">Line Items</span>
            <Badge bg="primary-subtle" text="primary" className="fw-semibold">
              {activeLines.length} selected
            </Badge>
          </div>
          <div className="d-flex align-items-center gap-2">
            {watchedLines.length > 0 && (
              <Button
                type="button"
                variant="outline-secondary"
                size="sm"
                onClick={handleApplyDefaultsToLines}
                title="Copy header default VAT/AIT percentages onto all rows below"
              >
                <IconifyIcon icon="solar:copy-broken" className="me-1" />
                Apply Default Rates
              </Button>
            )}
            {!isDirect && watchedLines.length > 0 && (
              <Button
                type="button"
                variant="outline-primary"
                size="sm"
                onClick={() => handleToggleAll(!allChecked)}
              >
                {allChecked ? 'Deselect All' : 'Select All'}
              </Button>
            )}
            {isDirect && (
              <AppButton variant="soft-primary" size="sm" onClick={handleAddLine}>
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                Add Item
              </AppButton>
            )}
          </div>
        </Card.Header>

        <Card.Body className="p-0">
          {lineItemsRootError && (
            <div className="alert alert-danger rounded-0 mb-0 py-2 px-3 fs-13">
              {lineItemsRootError}
            </div>
          )}

          {loadingSourceLines ? (
            <div className="p-4 text-center text-muted">
              Loading source requisition lines...
            </div>
          ) : fields.length === 0 ? (
            <div className="p-4 text-center text-muted">
              {isDirect
                ? 'Click "Add Item" to add items to this purchase order.'
                : 'Select a source document above to load its requisition lines.'}
            </div>
          ) : (
            <div className="table-responsive">
              <Table hover size="sm" className="align-middle mb-0 po-lines-table">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: 40 }} className="text-center">
                      {isDirect ? '#' : 'Use'}
                    </th>
                    {isDirect && isEmployeeSettled && (
                      <th style={{ minWidth: 165 }}>Shop Bill *</th>
                    )}
                    <th style={{ minWidth: 210 }}>Item *</th>
                    <th style={{ minWidth: 120 }}>UOM *</th>
                    <th style={{ minWidth: 100 }} className="text-end">
                      Qty *
                    </th>
                    <th style={{ minWidth: 135 }} className="text-end">
                      Unit Price *
                    </th>
                    <th style={{ minWidth: 150 }}>Description</th>
                    <th style={{ minWidth: 105 }} className="text-end">
                      <SignedHeader sign="−" hint="Flat discount on this row">
                        Discount
                      </SignedHeader>
                    </th>
                    <th style={{ minWidth: 95 }} className="text-end">
                      <SignedHeader sign="+" hint="VAT % on discounted value">
                        VAT %
                      </SignedHeader>
                    </th>
                    {!isEmployeeSettled && (
                      <th style={{ minWidth: 95 }} className="text-end">
                        <SignedHeader sign="−" hint="AIT % withheld">
                          AIT %
                        </SignedHeader>
                      </th>
                    )}
                    <th style={{ minWidth: 125 }} className="text-end">
                      <SignedHeader sign="=" hint="Net payable for row">
                        Net Total
                      </SignedHeader>
                    </th>
                    {isDirect && <th style={{ width: 46 }} />}
                  </tr>
                </thead>
                <tbody>
                  {fields.map((field, index) => {
                    const row = watchedLines[index] || {};
                    const isChecked = isDirect || Boolean(row.checked);
                    const rowErrors = errors?.line_items?.[index] || {};
                    const calc = computeLine({
                      qty: row.ordered_quantity,
                      unitPrice: row.unit_price,
                      vatPct: row.value_added_tax_percentage,
                      aitPct: isEmployeeSettled
                        ? 0
                        : row.advance_income_tax_percentage,
                      discount: row.discount_amount,
                    });
                    const selectedItemObj = itemOptions.find(
                      (i) => String(i.value) === String(row.item_id)
                    );
                    const selectedUomObj = uomOptions.find(
                      (u) => String(u.value) === String(row.order_unit_id)
                    );
                    const unitSym =
                      row.unit_symbol || selectedUomObj?.symbol || '';

                    return (
                      <tr
                        key={field.id}
                        className={!isChecked ? 'opacity-50 bg-light-subtle' : ''}
                      >
                        <td className="text-center">
                          {isDirect ? (
                            <span className="text-muted fs-12">{index + 1}</span>
                          ) : (
                            <Form.Check
                              type="checkbox"
                              checked={Boolean(row.checked)}
                              onChange={(e) =>
                                setValue(
                                  `line_items.${index}.checked`,
                                  e.target.checked,
                                  { shouldValidate: true, shouldDirty: true }
                                )
                              }
                            />
                          )}
                        </td>

                        {isDirect && isEmployeeSettled && (
                          <td>
                            <Controller
                              control={control}
                              name={`line_items.${index}.shop_bill_ref`}
                              render={({ field: f }) => (
                                <UniversalSearchableDropdown
                                  compact
                                  options={shopBillDropdownOptions}
                                  value={f.value || ''}
                                  onChange={(val) => f.onChange(val || '')}
                                  placeholder="Pick shop bill"
                                  isInvalid={Boolean(rowErrors.shop_bill_ref)}
                                  minMenuWidth={220}
                                />
                              )}
                            />
                          </td>
                        )}

                        <td>
                          {isDirect ? (
                            <Controller
                              control={control}
                              name={`line_items.${index}.item_id`}
                              render={({ field: f }) => (
                                <UniversalSearchableDropdown
                                  compact
                                  options={itemOptions}
                                  value={f.value || ''}
                                  onChange={(val) => {
                                    const nextId = val ? String(val) : '';
                                    f.onChange(nextId);
                                    const matched = itemOptions.find(
                                      (it) => String(it.value) === nextId
                                    );
                                    if (matched) {
                                      setValue(
                                        `line_items.${index}.item_name`,
                                        matched.name || ''
                                      );
                                      setValue(
                                        `line_items.${index}.item_sku`,
                                        matched.sku || ''
                                      );
                                      if (
                                        matched.unitId &&
                                        !row.order_unit_id
                                      ) {
                                        setValue(
                                          `line_items.${index}.order_unit_id`,
                                          String(matched.unitId),
                                          { shouldValidate: true }
                                        );
                                      }
                                    }
                                  }}
                                  placeholder="Select item"
                                  isInvalid={Boolean(rowErrors.item_id)}
                                  minMenuWidth={260}
                                />
                              )}
                            />
                          ) : (
                            <div>
                              <div className="fw-semibold text-dark fs-13">
                                {row.item_name ||
                                  selectedItemObj?.name ||
                                  `Item #${row.item_id}`}
                              </div>
                              {row.item_sku && (
                                <div className="text-muted fs-11">
                                  SKU: {row.item_sku}
                                </div>
                              )}
                            </div>
                          )}
                        </td>

                        <td>
                          {isDirect ? (
                            <Controller
                              control={control}
                              name={`line_items.${index}.order_unit_id`}
                              render={({ field: f }) => (
                                <UniversalSearchableDropdown
                                  compact
                                  options={uomOptions}
                                  value={f.value || ''}
                                  onChange={(val) =>
                                    f.onChange(val ? String(val) : '')
                                  }
                                  placeholder="UOM"
                                  isInvalid={Boolean(rowErrors.order_unit_id)}
                                  minMenuWidth={160}
                                />
                              )}
                            />
                          ) : (
                            <span className="badge bg-light text-dark border">
                              {row.unit_symbol ||
                                row.unit_name ||
                                selectedUomObj?.label ||
                                '—'}
                            </span>
                          )}
                        </td>

                        <td>
                          <Form.Control
                            size="sm"
                            type="number"
                            step="0.001"
                            min="0"
                            className="text-end"
                            disabled={!isChecked}
                            isInvalid={Boolean(rowErrors.ordered_quantity)}
                            {...register(`line_items.${index}.ordered_quantity`)}
                          />
                          {!isDirect && row.remaining_quantity != null && (
                            <div className="text-muted text-end fs-11">
                              Rem: {formatAmount(row.remaining_quantity)}
                            </div>
                          )}
                        </td>

                        <td>
                          <div className="input-group input-group-sm">
                            <Form.Control
                              type="number"
                              step="0.01"
                              min="0"
                              className="text-end"
                              disabled={!isChecked}
                              isInvalid={Boolean(rowErrors.unit_price)}
                              {...register(`line_items.${index}.unit_price`)}
                            />
                            {row.item_id && (
                              <Button
                                type="button"
                                variant="outline-secondary"
                                size="sm"
                                title="View item price history across prior POs"
                                onClick={() =>
                                  setPriceHistoryItem({
                                    id: row.item_id,
                                    name:
                                      row.item_name ||
                                      selectedItemObj?.name ||
                                      'Item',
                                    sku: row.item_sku || selectedItemObj?.sku || '',
                                    currentUnitPrice: row.unit_price,
                                  })
                                }
                              >
                                <IconifyIcon icon="solar:graph-up-broken" />
                              </Button>
                            )}
                          </div>
                        </td>

                        <td>
                          <Form.Control
                            size="sm"
                            type="text"
                            placeholder="Optional note"
                            disabled={!isChecked}
                            {...register(`line_items.${index}.description`)}
                          />
                        </td>

                        <td>
                          <Form.Control
                            size="sm"
                            type="number"
                            step="0.001"
                            min="0"
                            className="text-end"
                            disabled={!isChecked}
                            isInvalid={Boolean(rowErrors.discount_amount)}
                            {...register(`line_items.${index}.discount_amount`)}
                          />
                        </td>

                        <td>
                          <Form.Control
                            size="sm"
                            type="number"
                            step="0.001"
                            min="0"
                            className="text-end"
                            disabled={!isChecked}
                            isInvalid={Boolean(
                              rowErrors.value_added_tax_percentage
                            )}
                            {...register(
                              `line_items.${index}.value_added_tax_percentage`
                            )}
                          />
                        </td>

                        {!isEmployeeSettled && (
                          <td>
                            <Form.Control
                              size="sm"
                              type="number"
                              step="0.001"
                              min="0"
                              className="text-end"
                              disabled={!isChecked}
                              isInvalid={Boolean(
                                rowErrors.advance_income_tax_percentage
                              )}
                              {...register(
                                `line_items.${index}.advance_income_tax_percentage`
                              )}
                            />
                          </td>
                        )}

                        <td className="text-end">
                          {isChecked ? (
                            <LineTotalWithReceipt
                              calc={calc}
                              qty={row.ordered_quantity}
                              unitPrice={row.unit_price}
                              unitSymbol={unitSym}
                              currency={currencySymbol}
                              preview
                            />
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>

                        {isDirect && (
                          <td className="text-center">
                            {fields.length > 1 && (
                              <Button
                                type="button"
                                variant="soft-danger"
                                size="sm"
                                className="px-1 py-0"
                                title="Remove line item"
                                onClick={() => remove(index)}
                              >
                                <IconifyIcon icon="solar:trash-bin-trash-broken" />
                              </Button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            </div>
          )}
        </Card.Body>
      </Card>

      <Row className="g-3 mb-3">
        <Col lg={7}>
          <PoAdjustmentsEditor
            rows={watchedAdjustments}
            onChange={(nextRows) =>
              setValue('adjustments', nextRows, {
                shouldValidate: true,
                shouldDirty: true,
              })
            }
            linesTotal={totals.linesTotal}
            currency={currencySymbol}
          />
          {adjustmentsError && (
            <div className="text-danger fs-12 mt-1">{adjustmentsError}</div>
          )}
        </Col>

        <Col lg={5}>
          <Card className="border shadow-none h-100">
            <Card.Header className="bg-light-subtle py-2 px-3">
              <div className="fw-semibold text-dark d-flex align-items-center gap-1">
                <IconifyIcon
                  icon="solar:calculator-broken"
                  className="text-primary fs-16"
                />
                Order Financial Summary
              </div>
            </Card.Header>
            <Card.Body className="py-2 px-3">
              <TotalsWaterfall
                rows={buildWaterfallRows(totals, {
                  settleWith:
                    isEmployeeSettled && settlementEmployeeLabel
                      ? settlementEmployeeLabel
                      : undefined,
                })}
                currency={currencySymbol}
              />

              {advanceRecoveryAmount > 0 && (
                <div className="border-top pt-2 mt-2 d-flex justify-content-between fs-12 text-info">
                  <span>
                    Advance Recovery ({round3(advanceRecoveryPct).toFixed(2)}%):
                  </span>
                  <span className="fw-semibold font-monospace">
                    {currencySymbol ? `${currencySymbol} ` : ''}
                    {formatAmount(advanceRecoveryAmount)}
                  </span>
                </div>
              )}

              {showExchangePreview && (
                <div className="border-top pt-2 mt-2 d-flex justify-content-between fs-12 text-muted">
                  <span>
                    Converted ({exchangeCurrency?.code || exchangeSymbol} @{' '}
                    {exchangeRate}):
                  </span>
                  <span className="fw-semibold font-monospace text-dark">
                    {exchangeSymbol ? `${exchangeSymbol} ` : ''}
                    {formatAmount(round3(totals.grandTotal * Number(exchangeRate)))}
                  </span>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {priceHistoryItem && (
        <ItemPriceHistoryModal
          show={Boolean(priceHistoryItem)}
          onHide={() => setPriceHistoryItem(null)}
          item={priceHistoryItem}
          companyId={companyId}
          currentUnitPrice={priceHistoryItem.currentUnitPrice}
        />
      )}
    </>
  );
};

export default PoLineArrayEditor;
