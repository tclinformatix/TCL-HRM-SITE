'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFDatePicker,
  RHFLineItemsGrid,
  RHFSwitch,
  RHFTextInput,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  todayDhaka,
  zodResolver,
} from '@/core';
import { bomApi, productionReceiptApi } from '@/components/production/productionApi';
import {
  OUTPUT_ROLES,
  backflushQuantity,
  labelOf,
} from '@/components/production/productionHelpers';

const qty = (v) => Number(v || 0).toFixed(3);
const serialList = (text) =>
  String(text || '')
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

const EMPTY_SCRAP_ROW = {
  item: '',
  item_label: '',
  quantity: '',
  unit_value: '',
};

const RECEIPT_SCHEMA = z
  .object({
    receipt_date: z.string().trim().min(1, 'Date is required.'),
    qc_required: z.boolean().default(false),
    remarks: z.string().optional().default(''),
    output_lines: z.array(z.any()).default([]),
    scrap_lines: z.array(z.any()).default([]),
  })
  .superRefine((vals, ctx) => {
    const pickedOutputs = (vals.output_lines || []).filter(
      (r) => Number(r?.quantity) > 0
    );
    const pickedScrap = (vals.scrap_lines || []).filter((s) => s?.item);

    if (pickedScrap.some((s) => !(Number(s.quantity) > 0))) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scrap_lines'],
        message: 'Every scrap line needs a quantity above zero.',
      });
    }

    pickedOutputs.forEach((r) => {
      if (r.is_batch_tracked && !String(r.batch_number || '').trim()) {
        const idx = (vals.output_lines || []).indexOf(r);
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['output_lines', idx, 'batch_number'],
          message: 'Enter a batch number for batch-tracked output.',
        });
      }
    });

    if (pickedOutputs.length === 0 && pickedScrap.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['output_lines'],
        message: 'Enter a quantity on at least one output.',
      });
    }
  });

const SectionHeading = ({ title, icon }) => (
  <Col xs={12} className="mt-2">
    <div className="d-flex align-items-center gap-2 border-bottom pb-1 mb-1 text-primary fw-semibold fs-13">
      {icon && <IconifyIcon icon={icon} />}
      <span>{title}</span>
    </div>
  </Col>
);

/**
 * Receive an order's output (draft; enters stock once approved) built on Arch D
 * `CrudModal` + two `RHFLineItemsGrid` sections (Outputs & Recoverable Scrap) + live backflush preview.
 */
const ProductionReceiptModal = ({
  show = false,
  onHide = () => {},
  order,
  receiptId,
  recordId,
  record,
  onSaved,
  onSubmit,
  onSuccess,
  submitting = false,
}) => {
  const resolvedId = receiptId || record?.id || recordId || null;
  const isEdit = Boolean(resolvedId);

  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');

  const form = useForm({
    resolver: zodResolver(RECEIPT_SCHEMA),
    defaultValues: {
      receipt_date: todayDhaka(),
      qc_required: false,
      remarks: '',
      output_lines: [],
      scrap_lines: [],
    },
  });

  const {
    control,
    setValue,
    reset,
    formState: { isSubmitting },
  } = form;

  const { data: detailRes, isLoading: loadingDetail } = useQuery({
    queryKey: ['prod-receipt-detail', resolvedId],
    enabled: Boolean(show && isEdit),
    queryFn: () => productionReceiptApi.detail(resolvedId),
  });

  const existing = isEdit ? detailRes?.data : null;

  const initializedKeyRef = useRef(null);
  useEffect(() => {
    if (!show || !order) {
      initializedKeyRef.current = null;
      return;
    }
    if (isEdit && !existing) return;
    const key = isEdit ? `edit:${existing.id}` : `create:${order.id}`;
    if (initializedKeyRef.current === key) return;
    initializedKeyRef.current = key;

    const lineFor = (output) =>
      existing?.lines?.find((l) => l.output === output.id);

    const outputRows = (order.outputs || [])
      .filter((o) => o.role !== 'SCRAP')
      .map((o) => {
        const line = lineFor(o);
        const open = Math.max(
          0,
          Number(o.planned_quantity) - Number(o.received_quantity)
        );
        return {
          output: o.id,
          role: o.role,
          item_name: o.item_name,
          item_sku: o.item_sku,
          uom_symbol: o.uom_symbol || '',
          planned_quantity: Number(o.planned_quantity || 0),
          received_quantity: Number(o.received_quantity || 0),
          std_unit_value: o.std_unit_value ?? 0,
          is_batch_tracked: Boolean(o.is_batch_tracked),
          is_serial_tracked: Boolean(o.is_serial_tracked),
          quantity: line
            ? String(Number(line.quantity))
            : isEdit
              ? ''
              : String(open || ''),
          batch_number: line?.batch_number || '',
          serials: (line?.serial_numbers || []).join(', '),
        };
      });

    const scrapRows = (existing?.lines || [])
      .filter((l) => l.role === 'SCRAP')
      .map((l) => ({
        item: String(l.item),
        item_label: `${l.item_name} (${l.item_sku})`,
        quantity: String(Number(l.quantity)),
        unit_value: String(Number(l.unit_value)),
      }));

    reset({
      receipt_date: existing?.receipt_date || todayDhaka(),
      qc_required: Boolean(existing?.qc_required),
      remarks: existing?.remarks || '',
      output_lines: outputRows,
      scrap_lines: scrapRows,
    });
  }, [show, order, isEdit, existing, reset]);

  useEffect(() => {
    if (!show || !order?.company) {
      setItems([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      bomApi
        .items(order.company, search)
        .then((r) => {
          if (!cancelled) setItems(r?.data || []);
        })
        .catch(() => {
          if (!cancelled) setItems([]);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [show, order?.company, search]);

  const watchedOutputsRaw = useWatch({ control, name: 'output_lines' });
  const watchedScrapRaw = useWatch({ control, name: 'scrap_lines' });
  const watchedOutputs = useMemo(
    () => (Array.isArray(watchedOutputsRaw) ? watchedOutputsRaw : []),
    [watchedOutputsRaw]
  );
  const watchedScrap = useMemo(
    () => (Array.isArray(watchedScrapRaw) ? watchedScrapRaw : []),
    [watchedScrapRaw]
  );

  const mainQuantity = Number(
    watchedOutputs.find((r) => r.role === 'MAIN')?.quantity || 0
  );

  const backflush = useMemo(
    () =>
      (order?.components || [])
        .filter((c) => c.issue_method === 'BACKFLUSH')
        .map((c) => ({
          ...c,
          quantity: backflushQuantity(c, order, mainQuantity),
        }))
        .filter((c) => c.quantity > 0),
    [order, mainQuantity]
  );

  const scrapOptions = useMemo(() => {
    const list = items.map((i) => ({
      value: String(i.id),
      label: `${i.name} (${i.sku})`,
    }));
    watchedScrap.forEach((s) => {
      if (s?.item && !list.some((o) => o.value === String(s.item))) {
        list.push({
          value: String(s.item),
          label: s.item_label || String(s.item),
        });
      }
    });
    return list;
  }, [items, watchedScrap]);

  const outputColumns = useMemo(
    () => [
      {
        key: 'item_name',
        name: 'item_name',
        label: 'Item',
        minWidth: 185,
        render: ({ row }) => (
          <span>
            <span className="fw-semibold">{row.item_name}</span>{' '}
            <span className="text-muted fs-11">{row.item_sku}</span>
          </span>
        ),
      },
      {
        key: 'role',
        name: 'role',
        label: 'Role',
        type: 'computed',
        minWidth: 110,
        compute: (row) => labelOf(OUTPUT_ROLES, row.role),
      },
      {
        key: 'planned_quantity',
        name: 'planned_quantity',
        label: 'Planned',
        type: 'computed',
        align: 'end',
        monospace: true,
        minWidth: 105,
        compute: (row) => `${qty(row.planned_quantity)} ${row.uom_symbol}`,
      },
      {
        key: 'received_quantity',
        name: 'received_quantity',
        label: 'Received',
        type: 'computed',
        align: 'end',
        monospace: true,
        minWidth: 90,
        compute: (row) => qty(row.received_quantity),
      },
      {
        key: 'quantity',
        name: 'quantity',
        label: 'Quantity',
        type: 'quantity',
        minWidth: 125,
        step: '0.001',
      },
      {
        key: 'std_unit_value',
        name: 'std_unit_value',
        label: 'Standard / unit',
        type: 'computed',
        align: 'end',
        isMoney: true,
        minWidth: 115,
        compute: (row) => Number(row.std_unit_value || 0),
      },
      {
        key: 'batch_number',
        name: 'batch_number',
        label: 'Batch / Serials',
        minWidth: 165,
        render: ({ row, index, disabled }) => {
          if (!row.is_batch_tracked && !row.is_serial_tracked) {
            return <span className="text-muted">—</span>;
          }
          return (
            <div className="d-flex flex-column gap-1">
              {row.is_batch_tracked && (
                <Controller
                  control={control}
                  name={`output_lines.${index}.batch_number`}
                  render={({ field }) => (
                    <Form.Control
                      size="sm"
                      placeholder="Batch number"
                      disabled={disabled}
                      value={field.value ?? ''}
                      onChange={field.onChange}
                    />
                  )}
                />
              )}
              {row.is_serial_tracked && (
                <Controller
                  control={control}
                  name={`output_lines.${index}.serials`}
                  render={({ field }) => (
                    <Form.Control
                      size="sm"
                      placeholder="Serials, comma separated"
                      disabled={disabled}
                      value={field.value ?? ''}
                      onChange={field.onChange}
                    />
                  )}
                />
              )}
            </div>
          );
        },
      },
    ],
    [control]
  );

  const scrapColumns = useMemo(
    () => [
      {
        key: 'item',
        name: 'item',
        label: 'Item',
        minWidth: 250,
        render: ({ row, disabled, patchRow }) => (
          <UniversalSearchableDropdown
            options={scrapOptions}
            value={row.item ? String(row.item) : ''}
            placeholder="Search item"
            showIcon={false}
            disabled={disabled}
            onSearchChange={setSearch}
            onChange={(e) => {
              const val = readEventValue(e);
              patchRow({
                item: val,
                item_label:
                  scrapOptions.find((o) => o.value === val)?.label || '',
              });
              setSearch('');
            }}
          />
        ),
      },
      {
        key: 'quantity',
        name: 'quantity',
        label: 'Quantity',
        type: 'quantity',
        minWidth: 135,
        step: '0.001',
      },
      {
        key: 'unit_value',
        name: 'unit_value',
        label: 'Recovery / unit',
        type: 'currency',
        minWidth: 150,
        step: '0.001',
      },
    ],
    [scrapOptions]
  );

  const handleValidSubmit = async (vals) => {
    const lines = (vals.output_lines || [])
      .filter((r) => Number(r?.quantity) > 0)
      .map((r) => ({
        output: r.output,
        quantity: r.quantity,
        batch_number: r.batch_number || undefined,
        serial_numbers: r.is_serial_tracked ? serialList(r.serials) : [],
      }));
    const scrapLines = (vals.scrap_lines || []).filter((s) => s?.item);

    const payload = {
      order: order.id,
      receipt_date: vals.receipt_date,
      qc_required: vals.qc_required,
      remarks: vals.remarks,
      lines: [
        ...lines,
        ...scrapLines.map((s) => ({
          role: 'SCRAP',
          item: s.item,
          quantity: s.quantity,
          unit_value: s.unit_value || 0,
        })),
      ],
    };

    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      const res = isEdit
        ? await productionReceiptApi.update(resolvedId, payload)
        : await productionReceiptApi.create(payload);
      showToast(res?.message || 'Saved', 'success');
      onSaved?.(res?.data);
      onSuccess?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to save receipt.');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`${isEdit ? 'Edit' : 'New'} Production Receipt — ${order?.order_no || ''}`}
      size="xl"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Save Draft'}
      submitting={Boolean(submitting || isSubmitting)}
      loading={Boolean(isEdit && loadingDetail)}
    >
      <Row className="g-3">
        <SectionHeading title="Receipt" icon="solar:inbox-in-broken" />
        <Col md={3}>
          <RHFDatePicker
            name="receipt_date"
            label="Date"
            required
            max={todayDhaka()}
          />
        </Col>
        <Col md={3}>
          <RHFSwitch
            name="qc_required"
            label="Quality Check"
            description="Output waits in quarantine until QC releases it."
          />
        </Col>
        <Col md={6}>
          <RHFTextInput name="remarks" label="Remarks" />
        </Col>

        <SectionHeading title="Output" icon="solar:box-broken" />
        <Col xs={12}>
          <RHFLineItemsGrid
            control={control}
            setValue={setValue}
            name="output_lines"
            mode="editable"
            columns={outputColumns}
            allowAdd={false}
            allowRemove={false}
            showIndex={false}
            emptyText="No planned outputs on this order."
          />
        </Col>

        <SectionHeading
          title="Recoverable Scrap"
          icon="solar:recive-square-broken"
        />
        <Col xs={12}>
          <RHFLineItemsGrid
            control={control}
            setValue={setValue}
            name="scrap_lines"
            mode="editable"
            columns={scrapColumns}
            emptyRow={EMPTY_SCRAP_ROW}
            addLabel="Add Scrap"
            emptyText="No recoverable scrap recorded."
            showIndex={false}
          />
        </Col>

        {backflush.length > 0 && (
          <Col xs={12}>
            <Alert variant="info" className="fs-13 mb-0">
              On approval this receipt also backflushes:{' '}
              {backflush
                .map((c) => `${c.item_name} ${qty(c.quantity)} ${c.uom_symbol}`)
                .join(', ')}
              .
            </Alert>
          </Col>
        )}
      </Row>
    </CrudModal>
  );
};

export default ProductionReceiptModal;
