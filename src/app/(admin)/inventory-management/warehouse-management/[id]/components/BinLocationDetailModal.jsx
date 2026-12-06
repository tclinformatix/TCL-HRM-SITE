'use client';

import { Row, Spinner } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { AppButton, AppModal, StatusBadge } from '@/core';
import { DetailsField } from '@/components/details/DetailsCard';
import { binLocationApi } from '../../utils/binLocationApi';

/**
 * BinLocationDetailModal — displays a single bin location's details inside the
 * warehouse detail page, with quick links to edit or open record history.
 */
const BinLocationDetailModal = ({
  show,
  onHide,
  binId,
  can = {},
  onEdit,
  onHistory,
}) => {
  const { data: details = null, isLoading: loading } = useQuery({
    queryKey: ['bin-location-detail', binId],
    queryFn: () => binLocationApi.getById(binId),
    enabled: Boolean(show && binId),
  });

  const canAuditView = Boolean(can?.auditView || can?.['audit-view']);

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Bin Location Details"
      icon="solar:map-point-broken"
      size="md"
      footer={
        <div className="d-flex align-items-center justify-content-between w-100 gap-2">
          <div>
            {canAuditView && (
              <AppButton
                type="button"
                variant="light"
                size="sm"
                icon="solar:history-line-duotone"
                onClick={() => onHistory?.(details)}
                disabled={loading || !details}
              >
                History
              </AppButton>
            )}
          </div>
          <div className="d-flex align-items-center gap-2">
            <AppButton type="button" variant="outline-secondary" size="sm" onClick={onHide}>
              Close
            </AppButton>
            {can?.update && (
              <AppButton
                type="button"
                variant="primary"
                size="sm"
                icon="solar:pen-2-broken"
                disabled={loading || !details}
                onClick={() => onEdit?.(details)}
              >
                Edit
              </AppButton>
            )}
          </div>
        </div>
      }
    >
      {loading ? (
        <div className="d-flex align-items-center justify-content-center py-5 gap-2 text-muted">
          <Spinner animation="border" size="sm" />
          <span>Loading…</span>
        </div>
      ) : (
        <Row className="gy-3 gx-3">
          <DetailsField
            label="Bin Location Code"
            value={details?.code}
            xl={6}
            lg={6}
            fontMonospace
          />
          <DetailsField label="Bin Location Name" value={details?.name} xl={6} lg={6} />
          <DetailsField label="Warehouse" xl={6} lg={6}>
            <span className="d-flex flex-column fw-semibold fs-13 text-dark">
              {details?.warehouse_name || '—'}
              <span className="font-monospace text-primary">
                {details?.warehouse_code || '—'}
              </span>
            </span>
          </DetailsField>
          <DetailsField
            label="Warehouse Type"
            value={details?.warehouse_type_display || details?.warehouse_type}
            xl={6}
            lg={6}
          />
          <DetailsField label="Status" xl={6} lg={6}>
            <StatusBadge value={details?.is_active ? 'Active' : 'Inactive'} />
          </DetailsField>
        </Row>
      )}
    </AppModal>
  );
};

export default BinLocationDetailModal;
