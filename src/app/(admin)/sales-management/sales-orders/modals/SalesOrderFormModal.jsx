'use client';

import { useMemo } from 'react';
import { Controller } from 'react-hook-form';
import { Col } from 'react-bootstrap';
import {
  RHFDatePicker,
  RHFNumberInput,
  UniversalSearchableDropdown,
  readEventValue,
} from '@/core';
import { ORDER_TYPES, priceKindForOrder } from '@/components/sales/salesHelpers';
import { salesOrderCrudApi } from '../../_shared/salesO2cApi';
import SalesDocumentComposerModal, {
  ComposerField,
} from '../../_shared/SalesDocumentComposerModal';

const FULFILMENTS = [
  { value: 'STOCK', label: 'From stock' },
  { value: 'MAKE_TO_ORDER', label: 'Make to order' },
];

const SALES_ORDER_LINE_EXTRAS = ['warehouse', 'fulfilment'];

export const validateSalesOrder = (vals) => {
  if (vals.order_type === 'INTERNAL_PROJECT' && !vals.project) {
    return 'An own-project supply order needs the project.';
  }
  if (vals.order_type === 'BLANKET' && !vals.valid_until) {
    return 'A blanket order needs the last date for call-offs.';
  }
  return null;
};

const toWarehouseOptions = (lookups) =>
  (lookups?.warehouses || []).map((w) => ({
    value: String(w.id),
    label: `${w.name} (${w.code})`,
  }));

/**
 * Create / edit / amend a sales order. On an open order the server treats a save as an amendment:
 * a lower value applies at once, a higher one goes back to the approvers.
 */
const SalesOrderFormModal = ({
  show,
  onHide,
  companies,
  company,
  orderId,
  record,
  initialType = 'STANDARD',
  amend = false,
  onSaved,
  onSubmit,
  onSuccess,
  submitting,
  guideId,
}) => {
  const resolvedId = orderId || record?.id;
  const isAmend =
    amend ||
    ['APPROVED', 'PARTIALLY_DELIVERED', 'ON_HOLD'].includes(
      String(record?.status || '').toUpperCase()
    );

  const initialOrderType = record?.order_type || initialType;
  const extraFields = useMemo(
    () => [
      { key: 'order_type', initial: initialOrderType },
      { key: 'warehouse' },
      { key: 'requested_date' },
      { key: 'valid_until' },
      { key: 'advance_percent', initial: '0' },
    ],
    [initialOrderType]
  );

  return (
    <SalesDocumentComposerModal
      show={show}
      onHide={onHide}
      companies={companies}
      company={company}
      api={salesOrderCrudApi}
      documentId={resolvedId}
      record={record}
      onSaved={onSaved}
      onSubmit={onSubmit}
      onSuccess={onSuccess}
      submitting={submitting}
      guideId={guideId}
      kind={(vals) => priceKindForOrder(vals.order_type)}
      title={
        isAmend
          ? 'Amend Sales Order'
          : resolvedId
            ? 'Edit Sales Order'
            : 'New Sales Order'
      }
      submitLabel={
        isAmend
          ? 'Save Amendment'
          : resolvedId
            ? 'Save Changes'
            : 'Create Sales Order'
      }
      lockCustomer={isAmend}
      extraFields={extraFields}
      lineExtras={SALES_ORDER_LINE_EXTRAS}
      validate={validateSalesOrder}
      renderExtra={({ values, control, lookups }) => (
        <>
          <ComposerField label="Order Type" required>
            <Controller
              control={control}
              name="order_type"
              render={({ field }) => (
                <UniversalSearchableDropdown
                  options={ORDER_TYPES}
                  value={field.value || 'STANDARD'}
                  showIcon={false}
                  isClearable={false}
                  disabled={isAmend}
                  onChange={(e) => field.onChange(readEventValue(e))}
                />
              )}
            />
          </ComposerField>
          {values.order_type !== 'SERVICE' && (
            <ComposerField
              label="Ship From Warehouse"
              hint="Default for the lines; stock is reserved here on approval."
            >
              <Controller
                control={control}
                name="warehouse"
                render={({ field }) => (
                  <UniversalSearchableDropdown
                    options={toWarehouseOptions(lookups)}
                    value={field.value ? String(field.value) : ''}
                    onChange={(e) => field.onChange(readEventValue(e))}
                    placeholder="Choose warehouse"
                    showIcon={false}
                  />
                )}
              />
            </ComposerField>
          )}
          <Col md={4}>
            <RHFDatePicker name="requested_date" label="Requested Delivery" />
          </Col>
          {values.order_type === 'BLANKET' && (
            <Col md={4}>
              <RHFDatePicker
                name="valid_until"
                label="Call-offs Until"
                required
              />
            </Col>
          )}
          {values.order_type !== 'INTERNAL_PROJECT' && (
            <Col md={4}>
              <RHFNumberInput
                name="advance_percent"
                label="Advance %"
                helperText="Asked for on the proforma."
                min={0}
                max={100}
                step="0.01"
              />
            </Col>
          )}
        </>
      )}
      extraColumns={(lookups, vals) =>
        vals.order_type === 'SERVICE'
          ? []
          : [
              {
                key: 'warehouse',
                label: 'Warehouse',
                minWidth: 160,
                render: (row, patch) => (
                  <UniversalSearchableDropdown
                    options={toWarehouseOptions(lookups)}
                    value={row.warehouse ? String(row.warehouse) : ''}
                    onChange={(e) => patch({ warehouse: readEventValue(e) })}
                    placeholder="Order default"
                    showIcon={false}
                  />
                ),
              },
              {
                key: 'fulfilment',
                label: 'Fulfil',
                minWidth: 140,
                render: (row, patch) => (
                  <UniversalSearchableDropdown
                    options={FULFILMENTS}
                    value={row.fulfilment || 'STOCK'}
                    onChange={(e) => patch({ fulfilment: readEventValue(e) })}
                    showIcon={false}
                    isClearable={false}
                  />
                ),
              },
            ]
      }
    />
  );
};

export default SalesOrderFormModal;
