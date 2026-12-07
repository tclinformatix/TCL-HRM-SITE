'use client';

import { Form } from 'react-bootstrap';
import { UniversalSearchableDropdown } from '@/core';
import { salesOrderCrudApi } from '@/app/(admin)/sales-management/_shared/salesO2cApi';
import SalesDocumentModal, { Field } from './SalesDocumentModal';
import { ORDER_TYPES, priceKindForOrder } from './salesHelpers';

const FULFILMENTS = [
  { value: 'STOCK', label: 'From stock' },
  { value: 'MAKE_TO_ORDER', label: 'Make to order' },
];

const readVal = (e) => {
  const raw = e && typeof e === 'object' && 'target' in e ? e.target?.value : e;
  return raw == null ? '' : String(raw);
};

/**
 * Create / edit / amend a sales order. On an open order the server treats a save as an amendment:
 * a lower value applies at once, a higher one goes back to the approvers.
 */
const SalesOrderModal = ({
  show,
  onHide,
  companyId,
  orderId,
  record,
  initialType = 'STANDARD',
  amend = false,
  onSaved,
  onSubmit,
  submitting,
  guideId,
}) => {
  const resolvedId = orderId || record?.id;
  const isAmend =
    amend ||
    ['APPROVED', 'PARTIALLY_DELIVERED', 'ON_HOLD'].includes(
      String(record?.status || '').toUpperCase()
    );
  const warehouseOptions = (lookups) =>
    (lookups.warehouses || []).map((w) => ({
      value: String(w.id),
      label: `${w.name} (${w.code})`,
    }));

  return (
    <SalesDocumentModal
      show={show}
      onHide={onHide}
      companyId={companyId}
      api={salesOrderCrudApi}
      documentId={resolvedId}
      record={record}
      onSaved={onSaved}
      onSubmit={onSubmit}
      submitting={submitting}
      guideId={guideId}
      kind={(form) => priceKindForOrder(form.order_type)}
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
      extraFields={[
        { key: 'order_type', initial: record?.order_type || initialType },
        { key: 'warehouse' },
        { key: 'requested_date' },
        { key: 'valid_until' },
        { key: 'advance_percent', initial: '0' },
      ]}
      lineExtras={['warehouse', 'fulfilment']}
      validate={(form) => {
        if (form.order_type === 'INTERNAL_PROJECT' && !form.project)
          return 'An own-project supply order needs the project.';
        if (form.order_type === 'BLANKET' && !form.valid_until)
          return 'A blanket order needs the last date for call-offs.';
        return null;
      }}
      renderExtra={({ form, set, lookups }) => (
        <>
          <Field label="Order Type" required>
            <UniversalSearchableDropdown
              options={ORDER_TYPES}
              value={form.order_type || 'STANDARD'}
              showIcon={false}
              disabled={isAmend}
              onChange={(e) => set('order_type', readVal(e))}
            />
          </Field>
          {form.order_type !== 'SERVICE' && (
            <Field
              label="Ship From Warehouse"
              hint="Default for the lines; stock is reserved here on approval."
            >
              <UniversalSearchableDropdown
                options={warehouseOptions(lookups)}
                value={form.warehouse ? String(form.warehouse) : ''}
                onChange={(e) => set('warehouse', readVal(e))}
                placeholder="Choose warehouse"
                showIcon={false}
              />
            </Field>
          )}
          <Field label="Requested Delivery">
            <Form.Control
              size="sm"
              type="date"
              value={form.requested_date || ''}
              onChange={(e) => set('requested_date', e.target.value)}
            />
          </Field>
          {form.order_type === 'BLANKET' && (
            <Field label="Call-offs Until" required>
              <Form.Control
                size="sm"
                type="date"
                value={form.valid_until || ''}
                onChange={(e) => set('valid_until', e.target.value)}
              />
            </Field>
          )}
          {form.order_type !== 'INTERNAL_PROJECT' && (
            <Field label="Advance %" hint="Asked for on the proforma.">
              <Form.Control
                size="sm"
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={form.advance_percent ?? ''}
                onChange={(e) => set('advance_percent', e.target.value)}
              />
            </Field>
          )}
        </>
      )}
      extraColumns={(lookups, form) =>
        form.order_type === 'SERVICE'
          ? []
          : [
              {
                key: 'warehouse',
                header: 'Warehouse',
                width: 160,
                render: (row, patch) => (
                  <UniversalSearchableDropdown
                    options={warehouseOptions(lookups)}
                    value={row.warehouse ? String(row.warehouse) : ''}
                    onChange={(e) => patch({ warehouse: readVal(e) })}
                    placeholder="Order default"
                    showIcon={false}
                  />
                ),
              },
              {
                key: 'fulfilment',
                header: 'Fulfil',
                width: 140,
                render: (row, patch) => (
                  <UniversalSearchableDropdown
                    options={FULFILMENTS}
                    value={row.fulfilment || 'STOCK'}
                    onChange={(e) => patch({ fulfilment: readVal(e) })}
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

export default SalesOrderModal;
