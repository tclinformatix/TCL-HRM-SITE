'use client';

import { useMemo } from 'react';
import { Alert } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { AppModal, TableView, formatNumber } from '@/core';
import { fmtDate } from '../../../requisition-list/utils/helper';

const qty = (v) =>
  v == null ? '—' : formatNumber(v, { maximumFractionDigits: 3 });

/** Every quantity change signatories made on this requisition, oldest first. */
const QuantityAdjustmentHistoryModal = ({ show, onHide, fetchData }) => {
  const { data, isFetching, error } = useQuery({
    queryKey: ['requisition-quantity-adjustments', show],
    queryFn: () => fetchData?.(),
    enabled: Boolean(show && typeof fetchData === 'function'),
    staleTime: 0,
  });

  const rows = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  const columns = useMemo(
    () => [
      {
        key: 'line_no',
        label: '#',
        width: 50,
        render: (val) => <span className="font-monospace text-muted">{val}</span>,
      },
      {
        key: 'item_name',
        label: 'Item',
        render: (val) => <span className="fw-medium">{val || '—'}</span>,
      },
      {
        key: 'requested_quantity',
        label: 'Requested',
        align: 'end',
        render: (val, r) => (
          <span className="font-monospace">
            {qty(val)} <span className="text-muted fs-11">{r.unit_symbol}</span>
          </span>
        ),
      },
      {
        key: 'new_quantity',
        label: 'From → To',
        align: 'end',
        render: (_, r) => (
          <span className="font-monospace text-nowrap">
            {qty(r.previous_quantity)} → <b>{qty(r.new_quantity)}</b>
          </span>
        ),
      },
      {
        key: 'reason',
        label: 'Reason',
        render: (val) => (
          <span style={{ whiteSpace: 'normal', minWidth: 220 }} className="d-inline-block">
            {val}
          </span>
        ),
      },
      {
        key: 'adjusted_by_name',
        label: 'Adjusted By',
        render: (_, r) => (
          <div>
            {r.adjusted_by_name || '—'}
            {r.adjusted_by_id && <small className="text-muted"> ({r.adjusted_by_id})</small>}
            <small className="d-block text-muted font-monospace">{fmtDate(r.adjusted_at)}</small>
          </div>
        ),
      },
      {
        key: 'submission_round',
        label: 'Round',
        align: 'center',
        width: 70,
        render: (val) => <span className="font-monospace">{val}</span>,
      },
    ],
    []
  );

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Quantity Adjustments"
      size="xl"
      showSubmit={false}
      cancelLabel="Close"
    >
      {error && (
        <Alert variant="danger" className="py-2 small">
          {error?.message || 'Failed to load quantity adjustments.'}
        </Alert>
      )}
      <TableView
        data={rows}
        columns={columns}
        loading={isFetching}
        bordered
        emptyText="No quantities have been adjusted."
        showSerial={false}
      />
    </AppModal>
  );
};

export default QuantityAdjustmentHistoryModal;
