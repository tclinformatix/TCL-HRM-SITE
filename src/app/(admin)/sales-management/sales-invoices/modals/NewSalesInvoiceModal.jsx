'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Alert, ButtonGroup, Col, Form, Row, Table } from 'react-bootstrap';
import {
  AppButton,
  CrudModal,
  RHFCompanyField,
  RHFDatePicker,
  RHFLineItemsGrid,
  RHFNumberInput,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  useCompanySolver,
  zodResolver,
} from '@/core';
import {
  salesInvoiceCrudApi,
  salesOrderCrudApi,
} from '../../_shared/salesO2cApi';

const INVOICEABLE_STATUSES =
  'APPROVED,PARTIALLY_DELIVERED,DELIVERED,ON_HOLD,CLOSED';

const NEW_INVOICE_SCHEMA = z
  .object({
    company: z.string().optional().default(''),
    mode: z.enum(['deliveries', 'order', 'milestone']).default('deliveries'),
    document_date: z.string().optional().default(''),
    order: z.string().optional().default(''),
    percent: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v == null ? '' : String(v).trim())),
    lines: z.array(z.any()).default([]),
  })
  .superRefine((vals, ctx) => {
    if (vals.mode === 'order') {
      if (!vals.order) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['order'],
          message: 'Choose a sales order.',
        });
        return;
      }
      const chosen = (vals.lines || []).filter(
        (l) => Boolean(l?.selected) && Number(l?.quantity) > 0
      );
      if (chosen.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['lines'],
          message: 'Select at least one order line to bill.',
        });
      }
      chosen.forEach((l) => {
        const idx = (vals.lines || []).indexOf(l);
        if (Number(l.quantity) > Number(l.left)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['lines', idx, 'quantity'],
            message: `Cannot exceed billable quantity (${l.left}).`,
          });
        }
      });
    } else if (vals.mode === 'milestone') {
      if (!vals.order) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['order'],
          message: 'Choose a sales order.',
        });
      }
      const pct = Number(vals.percent);
      if (!(pct > 0 && pct <= 100)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['percent'],
          message: 'Enter a milestone percentage between 0 and 100.',
        });
      }
    }
  });

/**
 * Raise a draft invoice from dispatched deliveries (one or multiple of the same customer and site),
 * or from an order (chosen lines via RHFLineItemsGrid `mode="pick"` or milestone %).
 */
const NewSalesInvoiceModal = ({
  show = false,
  onHide = () => {},
  companies = null,
  company = '',
  onCreated,
  initialOrder = '',
  onDirect,
  guideId,
}) => {
  const fixedCompanyId = company ? String(company) : '';
  const [pickedDeliveries, setPickedDeliveries] = useState([]);

  const form = useForm({
    resolver: zodResolver(NEW_INVOICE_SCHEMA),
    defaultValues: {
      company: fixedCompanyId,
      mode: initialOrder ? 'order' : 'deliveries',
      document_date: '',
      order: initialOrder ? String(initialOrder) : '',
      percent: '',
      lines: [],
    },
  });

  const {
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = form;

  const utilsApiFn = useMemo(
    () => () => salesInvoiceCrudApi.getUtils({ static: 'true' }),
    []
  );

  const { companyId: solvedCompanyId } = useCompanySolver({
    utilsApi: utilsApiFn,
    companies,
    companyId: fixedCompanyId || undefined,
    setValue,
    name: 'company',
    autoSelectSingle: true,
    enabled: Boolean(show),
  });

  const watchedCompany = useWatch({ control, name: 'company' }) || '';
  const mode = useWatch({ control, name: 'mode' }) || 'deliveries';
  const order = useWatch({ control, name: 'order' }) || '';
  const percent = useWatch({ control, name: 'percent' }) || '';
  const watchedLines = useWatch({ control, name: 'lines' });
  const lines = useMemo(
    () => (Array.isArray(watchedLines) ? watchedLines : []),
    [watchedLines]
  );

  const resolvedCompanyId = String(
    fixedCompanyId || watchedCompany || solvedCompanyId || ''
  );

  const initializedRef = useRef(false);
  useEffect(() => {
    if (!show) {
      initializedRef.current = false;
      return;
    }
    if (initializedRef.current) return;
    initializedRef.current = true;
    setPickedDeliveries([]);
    reset({
      company: fixedCompanyId || solvedCompanyId || '',
      mode: initialOrder ? 'order' : 'deliveries',
      document_date: '',
      order: initialOrder ? String(initialOrder) : '',
      percent: '',
      lines: [],
    });
  }, [show, fixedCompanyId, solvedCompanyId, initialOrder, reset]);

  const { data: deliveriesRes, isLoading: loadingDeliveries } = useQuery({
    queryKey: ['sales-invoice-invoiceable-deliveries', resolvedCompanyId],
    enabled: Boolean(show && resolvedCompanyId),
    queryFn: () =>
      salesInvoiceCrudApi
        .invoiceableDeliveries(resolvedCompanyId)
        .catch(() => ({ data: [] })),
  });

  const { data: ordersRes, isLoading: loadingOrders } = useQuery({
    queryKey: ['sales-invoice-invoiceable-orders', resolvedCompanyId],
    enabled: Boolean(show && resolvedCompanyId),
    queryFn: () =>
      salesOrderCrudApi
        .get({
          company: resolvedCompanyId,
          status: INVOICEABLE_STATUSES,
          page_size: 100,
        })
        .catch(() => ({ results: [] })),
  });

  const { data: orderLinesRes, isLoading: loadingOrderLines } = useQuery({
    queryKey: ['sales-invoice-order-lines', order],
    enabled: Boolean(show && order),
    queryFn: () =>
      salesInvoiceCrudApi.orderLines(order).catch(() => ({ data: [] })),
  });

  const deliveries = useMemo(() => deliveriesRes?.data || [], [deliveriesRes]);
  const orders = useMemo(
    () =>
      (ordersRes?.results || []).filter(
        (o) =>
          o.order_type !== 'INTERNAL_PROJECT' && o.order_type !== 'BLANKET'
      ),
    [ordersRes]
  );

  useEffect(() => {
    if (!show) return;
    if (!order) {
      setValue('lines', []);
      return;
    }
    const rawLines = orderLinesRes?.data || [];
    setValue(
      'lines',
      rawLines.map((l) => ({
        id: l.id,
        item_name: l.item_name,
        is_stock_item: Boolean(l.is_stock_item),
        uom_symbol: l.uom_symbol || '',
        ordered: Number(l.quantity ?? 0),
        delivered: Number(l.delivered ?? 0),
        left: Number(l.left ?? 0),
        quantity: String(Number(l.left ?? 0)),
        selected: Number(l.left ?? 0) > 0,
      }))
    );
  }, [show, order, orderLinesRes, setValue]);

  const firstPicked = deliveries.find(
    (d) => String(d.id) === String(pickedDeliveries[0])
  );
  const eligibleDeliveries = useMemo(
    () =>
      deliveries.filter(
        (d) =>
          !firstPicked ||
          (d.customer === firstPicked.customer &&
            d.ship_to === firstPicked.ship_to)
      ),
    [deliveries, firstPicked]
  );

  const toggleDelivery = (deliveryId) =>
    setPickedDeliveries((list) =>
      list.includes(deliveryId)
        ? list.filter((x) => x !== deliveryId)
        : [...list, deliveryId]
    );

  const chosenLines = lines.filter(
    (l) => Boolean(l?.selected) && Number(l?.quantity) > 0
  );
  const tooMuch = chosenLines.some(
    (l) => Number(l.quantity) > Number(l.left)
  );

  const ready =
    mode === 'deliveries'
      ? pickedDeliveries.length > 0
      : mode === 'order'
        ? Boolean(order) && chosenLines.length > 0 && !tooMuch
        : Boolean(order) && Number(percent) > 0 && Number(percent) <= 100;

  const orderLineColumns = useMemo(
    () => [
      {
        key: 'item_name',
        name: 'item_name',
        label: 'Item',
        minWidth: 190,
        render: ({ row }) => (
          <span>
            {row.item_name}
            {row.is_stock_item ? (
              <span className="text-muted fs-11"> · goods</span>
            ) : null}
          </span>
        ),
      },
      {
        key: 'ordered',
        name: 'ordered',
        label: 'Ordered',
        type: 'computed',
        align: 'end',
        monospace: true,
        minWidth: 100,
        compute: (row) => `${row.ordered} ${row.uom_symbol || ''}`.trim(),
      },
      {
        key: 'delivered',
        name: 'delivered',
        label: 'Delivered',
        type: 'readonly',
        align: 'end',
        monospace: true,
        minWidth: 90,
      },
      {
        key: 'left',
        name: 'left',
        label: 'Can Bill',
        type: 'readonly',
        align: 'end',
        monospace: true,
        minWidth: 90,
      },
      {
        key: 'quantity',
        name: 'quantity',
        label: 'Quantity',
        type: 'quantity',
        minWidth: 130,
        maxField: 'left',
        step: '0.001',
        disabled: (row) => Number(row?.left) <= 0,
      },
    ],
    []
  );

  const handleValidSubmit = async (vals) => {
    if (vals.mode === 'deliveries' && pickedDeliveries.length === 0) {
      showToast('Select at least one delivery.', 'warning');
      return;
    }

    const header = vals.document_date
      ? { document_date: vals.document_date }
      : {};
    try {
      const selectedPayload = (vals.lines || [])
        .filter((l) => Boolean(l?.selected) && Number(l?.quantity) > 0)
        .map((l) => ({ line: l.id, quantity: l.quantity }));
      const body =
        vals.mode === 'order'
          ? { lines: selectedPayload }
          : { percent: vals.percent };

      const res =
        vals.mode === 'deliveries'
          ? await salesInvoiceCrudApi.fromDeliveries({
              deliveries: pickedDeliveries,
              ...header,
            })
          : await salesInvoiceCrudApi.fromOrder({
              sales_order: vals.order,
              ...header,
              ...body,
            });
      showToast(res?.message || 'Invoice created', 'success');
      onCreated?.(res?.data ?? res, resolvedCompanyId);
    } catch (err) {
      handleFormError(err, form, 'Could not create the invoice');
    }
  };

  const handleCompanyChange = () => {
    setPickedDeliveries([]);
    setValue('order', '');
    setValue('lines', []);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="New Invoice"
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Create Draft Invoice"
      submitting={isSubmitting}
      loading={Boolean(loadingDeliveries && loadingOrders)}
      submitDisabled={!ready}
      guideId={guideId}
    >
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <ButtonGroup>
          {[
            ['deliveries', 'From Deliveries'],
            ['order', 'From Order Lines'],
            ['milestone', 'Milestone %'],
          ].map(([value, label]) => (
            <AppButton
              key={value}
              size="sm"
              variant={mode === value ? 'primary' : 'outline-primary'}
              onClick={() => setValue('mode', value)}
            >
              {label}
            </AppButton>
          ))}
        </ButtonGroup>
        {onDirect && (
          <AppButton
            size="sm"
            variant="link"
            className="p-0"
            onClick={() => onDirect(resolvedCompanyId)}
          >
            Walk-in sale without an order? Direct invoice
          </AppButton>
        )}
      </div>

      <Row className="g-3 mb-3">
        {!fixedCompanyId && (
          <RHFCompanyField
            name="company"
            companies={companies}
            utilsApi={utilsApiFn}
            col={6}
            onValueChange={handleCompanyChange}
          />
        )}
        <Col md={6}>
          <RHFDatePicker
            name="document_date"
            label="Invoice Date"
            helperText="Blank means today."
          />
        </Col>
      </Row>

      {mode === 'deliveries' &&
        (deliveries.length === 0 ? (
          <Alert variant="info" className="fs-13 mb-0">
            No dispatched deliveries are waiting to be invoiced.
          </Alert>
        ) : (
          <>
            <p className="fs-12 text-muted mb-2">
              Pick one delivery, or several of the same customer and site to
              consolidate them.
            </p>
            <Table bordered hover size="sm" className="fs-13 align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th style={{ width: 40 }} />
                  <th>Delivery</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Order</th>
                  <th className="text-end">Lines</th>
                </tr>
              </thead>
              <tbody>
                {eligibleDeliveries.map((d) => (
                  <tr
                    key={d.id}
                    className="cursor-pointer"
                    onClick={() => toggleDelivery(d.id)}
                  >
                    <td className="text-center">
                      <Form.Check
                        readOnly
                        checked={pickedDeliveries.includes(d.id)}
                      />
                    </td>
                    <td className="font-monospace">{d.delivery_no}</td>
                    <td>{d.delivery_date}</td>
                    <td>{d.customer_name}</td>
                    <td className="font-monospace">{d.order_no}</td>
                    <td className="text-end font-monospace">{d.lines}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </>
        ))}

      {mode !== 'deliveries' && (
        <Form.Group className="mb-3">
          <Form.Label className="fs-12 fw-semibold">
            Sales Order <span className="text-danger">*</span>
          </Form.Label>
          <Controller
            control={control}
            name="order"
            render={({ field }) => (
              <UniversalSearchableDropdown
                showIcon={false}
                value={field.value ? String(field.value) : ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                options={orders.map((o) => ({
                  value: String(o.id),
                  label: `${o.order_no} · ${o.customer_name}`,
                }))}
                placeholder="Choose sales order"
                error={errors.order?.message}
              />
            )}
          />
        </Form.Group>
      )}

      {mode === 'order' && order && (
        <RHFLineItemsGrid
          control={control}
          setValue={setValue}
          name="lines"
          mode="pick"
          pickField="selected"
          columns={orderLineColumns}
          showIndex={false}
          allowAdd={false}
          allowRemove={false}
          disabled={loadingOrderLines}
          emptyText={
            loadingOrderLines
              ? 'Loading order lines…'
              : 'No billable lines left on this order.'
          }
        />
      )}

      {mode === 'milestone' && order && (
        <Row>
          <Col md={6}>
            <RHFNumberInput
              name="percent"
              label="Percentage of the Order"
              required
              min={0}
              max={100}
              step="0.001"
              helperText="Bills this share of every order line (capped at what is left)."
            />
          </Col>
        </Row>
      )}
    </CrudModal>
  );
};

export default NewSalesInvoiceModal;
