'use client';

import React, { useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Card, CardBody, Table } from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  CrudTabs,
  DetailsCard,
  showToast,
  useModal,
} from '@/core';
import { workCenterApi } from '@/components/production/productionApi';
import WorkCenterModal from '@/components/production/WorkCenterModal';
import RateModal from '@/components/production/RateModal';
import {
  RATE_BASES,
  WORK_CENTER_KINDS,
  labelOf,
  money,
} from '@/components/production/productionHelpers';
import { WORK_CENTERS_CONFIG } from '../config/module.config';
import { WORK_CENTERS_DETAIL_CONFIG } from '../config/detail.config';

const BASE = '/production-management/work-centers';

export default function WorkCenterDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const company = useSearchParams().get('company') || '';

  const [rate, setRate] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const rateModal = useModal();

  const openRate = (row) => {
    setRate(row);
    rateModal.show();
  };

  const runConfirm = async (doc, reload) => {
    setBusy(true);
    try {
      if (confirm?.kind === 'delete') {
        await workCenterApi.delete(id);
        showToast('Work center deleted', 'success');
        const targetCompany = company || doc?.company || '';
        router.push(targetCompany ? `${BASE}?company=${targetCompany}` : BASE);
        return;
      }
      const res = await workCenterApi.removeRate(id, confirm.rate.id);
      showToast(res?.message || 'Rate deleted', 'success');
      setConfirm(null);
      await reload?.();
    } catch (err) {
      showToast(err?.message || 'Action failed', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <CrudDetailsPage
      config={WORK_CENTERS_CONFIG}
      api={workCenterApi}
      detailsConfig={WORK_CENTERS_DETAIL_CONFIG}
      recordId={id}
      title={(doc) => (
        <div className="d-flex align-items-center gap-2">
          <span className="font-monospace">{doc?.code || ''}</span>
          <span>{doc?.name || 'Work Center'}</span>
        </div>
      )}
      subtitle={(doc) =>
        doc ? labelOf(WORK_CENTER_KINDS, doc.kind) : 'Production Management'
      }
      status={(doc) => (doc?.is_active ? 'active' : 'inactive')}
      EditModal={WorkCenterModal}
      headerExtra={({ record: doc, can, openEdit }) => {
        if (!doc) return null;
        return (
          <div className="d-flex flex-wrap align-items-center gap-2">
            {can?.delete && (
              <AppButton
                variant="soft-danger"
                size="sm"
                icon="solar:trash-bin-trash-broken"
                onClick={() => setConfirm({ kind: 'delete' })}
              >
                <span>Delete</span>
              </AppButton>
            )}
            {can?.update && (
              <AppButton
                variant="soft-warning"
                size="sm"
                icon="solar:pen-2-broken"
                onClick={openEdit}
              >
                <span>Edit</span>
              </AppButton>
            )}
          </div>
        );
      }}
      afterSections={({ record: doc, can, reload }) => {
        if (!doc) return null;
        const current = doc.current_rate;
        const rates = doc.rates || [];
        const ops = doc.operations || [];

        const tabs = [
          {
            key: 'rates',
            label: 'Rates',
            icon: 'solar:wallet-money-broken',
            badge: rates.length,
            component: () => (
              <Card className="border-0 shadow-sm mb-0">
                <CardBody className="p-3">
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <h6 className="fw-bold mb-0">Rates ({rates.length})</h6>
                    {can?.update && (
                      <AppButton
                        size="sm"
                        variant="soft-primary"
                        icon="solar:add-circle-broken"
                        onClick={() => openRate(null)}
                      >
                        Add Rate
                      </AppButton>
                    )}
                  </div>
                  <div className="table-responsive">
                    <Table
                      bordered
                      hover
                      size="sm"
                      className="align-middle fs-13 mb-0"
                    >
                      <thead className="table-light">
                        <tr>
                          <th>Valid From</th>
                          <th>Charged</th>
                          <th className="text-end">Labour</th>
                          <th className="text-end">Machine</th>
                          <th className="text-end">Overhead</th>
                          <th className="text-end">Total</th>
                          <th>Remarks</th>
                          {can?.update && <th style={{ width: 90 }} />}
                        </tr>
                      </thead>
                      <tbody>
                        {rates.length === 0 && (
                          <tr>
                            <td
                              colSpan={can?.update ? 8 : 7}
                              className="text-center text-muted"
                            >
                              No rates yet.
                            </td>
                          </tr>
                        )}
                        {rates.map((r) => (
                          <tr
                            key={r.id}
                            className={
                              current?.id === r.id ? 'table-active' : ''
                            }
                          >
                            <td>{r.valid_from}</td>
                            <td>{labelOf(RATE_BASES, r.rate_basis)}</td>
                            <td className="text-end font-monospace">
                              {money(r.labour_rate)}
                            </td>
                            <td className="text-end font-monospace">
                              {money(r.machine_rate)}
                            </td>
                            <td className="text-end font-monospace">
                              {money(r.overhead_rate)}
                            </td>
                            <td className="text-end font-monospace fw-semibold">
                              {money(r.total_rate)}
                            </td>
                            <td>{r.remarks}</td>
                            {can?.update && (
                              <td className="text-center text-nowrap">
                                <AppButton
                                  size="sm"
                                  variant="link"
                                  className="text-danger p-0 me-2"
                                  icon="solar:trash-bin-minimalistic-broken"
                                  aria-label="Delete rate"
                                  onClick={() =>
                                    setConfirm({ kind: 'rate', rate: r })
                                  }
                                />
                                <AppButton
                                  size="sm"
                                  variant="link"
                                  className="p-0"
                                  icon="solar:pen-2-broken"
                                  aria-label="Edit rate"
                                  onClick={() => openRate(r)}
                                />
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                </CardBody>
              </Card>
            ),
          },
          {
            key: 'routings',
            label: 'Used by Routings',
            icon: 'solar:routing-2-broken',
            badge: ops.length,
            component: () => (
              <DetailsCard title={`Used by Routings (${ops.length})`}>
                {ops.length === 0 ? (
                  <div className="text-muted fs-13">
                    Not used by any routing yet.
                  </div>
                ) : (
                  <Table size="sm" className="fs-13 mb-0">
                    <tbody>
                      {ops.map((op) => (
                        <tr
                          key={`${op.routing}-${op.sequence}`}
                          className="cursor-pointer"
                          onClick={() =>
                            router.push(
                              `/production-management/routings/${op.routing}?company=${company || doc.company || ''}`
                            )
                          }
                        >
                          <td className="font-monospace">{op.routing_code}</td>
                          <td>{op.routing_name}</td>
                          <td>
                            {op.sequence} · {op.name}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </DetailsCard>
            ),
          },
        ];

        return (
          <>
            <CrudTabs
              tabs={tabs}
              tabKey="tab"
              defaultTab="rates"
              can={can}
              record={doc}
              reload={reload}
            />
            <RateModal
              show={rateModal.open}
              onHide={rateModal.hide}
              workCenterId={doc.id}
              rate={rate}
              onSaved={() => {
                rateModal.hide();
                reload?.();
              }}
            />
            <ActionConfirmModal
              show={Boolean(confirm)}
              onHide={() => setConfirm(null)}
              onConfirm={() => runConfirm(doc, reload)}
              actionName={
                confirm?.kind === 'delete' ? 'Delete' : 'Delete Rate'
              }
              variant="danger"
              icon="solar:trash-bin-trash-broken"
              message={
                confirm?.kind === 'delete'
                  ? 'Delete this work center? One that a routing uses cannot be deleted — deactivate it instead.'
                  : `Delete the rate from ${confirm?.rate?.valid_from}?`
              }
              itemName={doc.code}
              submitting={busy}
            />
          </>
        );
      }}
    />
  );
}
