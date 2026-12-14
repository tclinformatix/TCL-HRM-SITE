'use client';

import { useEffect, useMemo } from 'react';
import { Alert, Spinner } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import {
  CrudModal,
  FEATURE_KEYS,
  RHFLineItemsGrid,
  RHFTextarea,
  formatAmount,
  sumMoney,
  zodResolver,
} from '@/core';
import { approvedRequisitionApi } from '../utils/approvedRequisitionApi';

const RAISE_FOR_PO_SCHEMA = z.object({
  remarks: z.string().optional().default(''),
  lines: z.array(z.any()).optional().default([]),
});

const RaiseForPoModal = ({
  show = false,
  onHide = () => {},
  onSave = () => {},
  requisition = null,
  submitting = false,
  error = '',
}) => {
  const form = useForm({
    resolver: zodResolver(RAISE_FOR_PO_SCHEMA),
    defaultValues: {
      remarks: '',
      lines: [],
    },
  });

  const { control, reset, setValue } = form;
  const watchedLines = useWatch({ control, name: 'lines' });

  const { data: lineItemsRes, isFetching: lineItemsLoading } = useQuery({
    queryKey: [FEATURE_KEYS.APPROVED_REQUISITIONS, 'raise-po-lines', requisition?.id],
    queryFn: () => approvedRequisitionApi.getLineItems(requisition.id),
    enabled: Boolean(show && requisition?.id),
  });

  useEffect(() => {
    if (show) {
      reset({ remarks: '', lines: [] });
    }
  }, [show, requisition?.id, reset]);

  useEffect(() => {
    if (!show || !lineItemsRes) return;
    const items = Array.isArray(lineItemsRes?.items)
      ? lineItemsRes.items
      : Array.isArray(lineItemsRes)
        ? lineItemsRes
        : [];
    setValue(
      'lines',
      items.map((item) => ({
        ...item,
        selected: true,
      }))
    );
  }, [show, lineItemsRes, setValue]);

  const lines = useMemo(() => (Array.isArray(watchedLines) ? watchedLines : []), [watchedLines]);
  const selectedLines = useMemo(() => lines.filter((item) => item?.selected !== false), [lines]);

  // Exact fixed-point sum via sumMoney
  const selectedTotalAmount = useMemo(
    () => sumMoney(selectedLines, 2, (item) => item?.line_total ?? 0),
    [selectedLines]
  );

  const lineColumns = useMemo(
    () => [
      {
        key: 'item_name',
        label: 'Item Name',
        minWidth: 200,
        render: ({ row }) => (
          <span className="fw-medium text-dark text-wrap fs-12">{row.item_name || '—'}</span>
        ),
      },
      {
        key: 'requisition_quantity',
        label: 'Requisition Qty',
        align: 'end',
        width: 115,
        render: ({ row }) => (
          <span className="font-monospace text-nowrap fs-12">
            {row.requisition_quantity ?? '0'}
          </span>
        ),
      },
      {
        key: 'unit_price',
        label: 'Unit Price',
        align: 'end',
        width: 110,
        render: ({ row }) => (
          <span className="font-monospace text-nowrap fs-12">
            ৳{formatAmount(row.unit_price ?? 0)}
          </span>
        ),
      },
      {
        key: 'line_total',
        label: 'Total',
        align: 'end',
        width: 120,
        render: ({ row }) => (
          <span className="font-monospace fw-semibold text-nowrap fs-12">
            ৳{formatAmount(row.line_total ?? 0)}
          </span>
        ),
      },
    ],
    []
  );

  const resolvedProjectName = requisition?.project_name || '—';

  const handleFormSubmit = async (values) => {
    if (!requisition?.id) return;
    const picked = (values.lines || []).filter((item) => item?.selected !== false);
    if (picked.length === 0) return;

    const allRows = values.lines || [];
    const isAllSelected = allRows.length > 0 && picked.length === allRows.length;
    await onSave({
      requisition_id: requisition.id,
      raise_entire: isAllSelected,
      line_item_ids: isAllSelected ? [] : picked.map((item) => item.id),
      remarks: values.remarks || '',
    });
  };

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && onHide?.()}
      title="Raise Requisition for PO"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Raise for PO"
      submittingLabel="Raising…"
      submitDisabled={submitting || lineItemsLoading || selectedLines.length === 0}
    >
      {error && (
        <Alert variant="danger" className="py-2 small">
          {error}
        </Alert>
      )}

      <p className="text-muted mb-3 fs-13">
        Select the requisition items to raise for a Purchase Order. This action initiates the
        procurement workflow for the selected items.
      </p>

      <div className="bg-light p-3 rounded mb-3 border">
        <div className="d-flex justify-content-between mb-1 fs-13">
          <span className="text-muted">Requisition No:</span>
          <span className="fw-semibold text-dark font-monospace">
            {requisition?.requisition_no || '—'}
          </span>
        </div>
        <div className="d-flex justify-content-between mb-1 fs-13">
          <span className="text-muted">Project Name:</span>
          <span className="fw-medium text-dark text-end" style={{ maxWidth: '70%' }}>
            {resolvedProjectName}
          </span>
        </div>
        <div className="d-flex justify-content-between mb-1 fs-13">
          <span className="text-muted">Total Amount (Requisition):</span>
          <span className="fw-medium text-dark font-monospace">
            ৳{formatAmount(requisition?.total_amount ?? 0)}
          </span>
        </div>
        <div className="d-flex justify-content-between fs-13">
          <span className="text-muted">Total Amount (Selected Items):</span>
          <span className="fw-semibold text-primary font-monospace">
            ৳{formatAmount(selectedTotalAmount)}
          </span>
        </div>
      </div>

      <div className="mb-3">
        {lineItemsLoading ? (
          <div className="text-center py-4 text-muted border rounded fs-13 bg-light">
            <Spinner animation="border" size="sm" className="me-2" />
            Loading line items…
          </div>
        ) : (
          <RHFLineItemsGrid
            control={control}
            setValue={setValue}
            name="lines"
            mode="pick"
            title="Requisition Line Items"
            columns={lineColumns}
            showIndex={true}
            emptyText="No items found for this requisition."
            disabled={submitting}
          />
        )}
      </div>

      <RHFTextarea
        name="remarks"
        label="Remarks"
        rows={3}
        placeholder="Enter remarks…"
      />
    </CrudModal>
  );
};

export default RaiseForPoModal;
