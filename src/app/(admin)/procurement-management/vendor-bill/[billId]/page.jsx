'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';
import { AppButton, CrudDetailsPage, showToast } from '@/core';
import LifecycleActionModal from '@/components/modals/LifecycleActionModal';
import { VENDOR_BILL_CONFIG } from '../config/module.config';
import { VENDOR_BILL_DETAIL_CONFIG } from '../config/detail.config';
import { vendorBillApi } from '../utils/vendorBillApi';
import { getVendorBillLifecycleModalProps } from '../utils/helper';
import VendorBillEditModal from '../modals/VendorBillEditModal';
import BillSettlementCard from '../components/BillSettlementCard';
import {
  BillLinesAndTaxesSection,
  BillThreeWayMatchCard,
} from '../components/detailRenderers';

const VENDOR_BILL_LIFECYCLE_MODAL_PROPS =
  getVendorBillLifecycleModalProps(vendorBillApi);

export default function VendorBillDetailPage() {
  const { billId } = useParams();
  const [match, setMatch] = useState(null);
  const [matchLoading, setMatchLoading] = useState(false);
  const [reverseAction, setReverseAction] = useState(null);

  const handleRunMatch = useCallback(async (id) => {
    try {
      setMatchLoading(true);
      const data = await vendorBillApi.getMatch(id);
      setMatch(data);
    } catch (err) {
      showToast(err?.message || 'Failed to compute 3-way match.', 'danger');
    } finally {
      setMatchLoading(false);
    }
  }, []);

  const detailTitle = useCallback(
    (rec) => rec?.bill_no || 'Vendor Bill',
    []
  );

  const detailSubtitle = useCallback(
    (rec) =>
      rec?.supplier_name
        ? `Supplier: ${rec.supplier_name} · Procurement Management`
        : 'Procurement Management',
    []
  );

  const afterSections = useMemo(
    () =>
      ({ record, can, reload }) => {
        if (!record) return null;
        return (
          <Row className="gy-3 mb-3">
            <BillThreeWayMatchCard match={match} />

            <BillLinesAndTaxesSection bill={record} />

            {record.status === 'POSTED' && (
              <Col xs={12}>
                <BillSettlementCard
                  bill={record}
                  canHold={Boolean(can?.hold)}
                  onChanged={reload}
                  showAlert={showToast}
                />
              </Col>
            )}
          </Row>
        );
      },
    [match]
  );

  return (
    <CrudDetailsPage
      config={VENDOR_BILL_CONFIG}
      api={vendorBillApi}
      detailsConfig={VENDOR_BILL_DETAIL_CONFIG}
      title={detailTitle}
      subtitle={detailSubtitle}
      EditModal={VendorBillEditModal}
      onUpdateSuccess={() => setMatch(null)}
      headerExtra={({ record, can }) => {
        if (!record) return null;
        const canReverse =
          String(record.status || '').toUpperCase() === 'POSTED' &&
          (can?.reverse || can?.update);
        return (
          <div className="d-flex flex-wrap align-items-center gap-2">
            <AppButton
              variant="soft-info"
              size="sm"
              loading={matchLoading}
              disabled={matchLoading}
              onClick={() => handleRunMatch(record.id || billId)}
              icon="solar:checklist-minimalistic-broken"
            >
              <span>Run Match</span>
            </AppButton>

            {canReverse && (
              <AppButton
                variant="soft-danger"
                size="sm"
                onClick={() =>
                  setReverseAction({
                    bill: record,
                    key: 'reverse',
                    label: 'Reverse',
                    needs: 'reverse',
                  })
                }
                icon="solar:undo-left-round-broken"
              >
                <span>Reverse</span>
              </AppButton>
            )}
          </div>
        );
      }}
      afterSections={afterSections}
      extraModals={({ reload }) => (
        <LifecycleActionModal
          action={reverseAction}
          onHide={() => setReverseAction(null)}
          onDone={() => {
            setReverseAction(null);
            reload?.();
          }}
          showAlert={showToast}
          {...VENDOR_BILL_LIFECYCLE_MODAL_PROPS}
        />
      )}
    />
  );
}
