'use client';

import { useMemo } from 'react';
import { Alert } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { AppModal, TableView } from '@/core';
import { useQuantityAdjustmentHistoryTableConfig } from '../hooks/useQuantityAdjustmentHistoryTableConfig';

/** Every quantity change signatories made on this requisition, oldest first. */
const QuantityAdjustmentHistoryModal = ({ show, onHide, fetchData }) => {
  const { data, isFetching, error } = useQuery({
    queryKey: ['requisition-quantity-adjustments', show],
    queryFn: () => fetchData?.(),
    enabled: Boolean(show && typeof fetchData === 'function'),
    staleTime: 0,
  });

  const rows = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  const { columns } = useQuantityAdjustmentHistoryTableConfig();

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
