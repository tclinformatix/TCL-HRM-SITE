'use client';

import React, { useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Card, CardBody, Col, Row, Table } from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  DetailsCard,
  StatusBadge,
  showToast,
} from '@/core';
import { routingApi } from '@/components/production/productionApi';
import RoutingModal from '@/components/production/RoutingModal';
import { BOM_STATUSES, labelOf } from '@/components/production/productionHelpers';
import { ROUTINGS_CONFIG } from '../config/module.config';
import { ROUTING_STEPS, ROUTINGS_DETAIL_CONFIG } from '../config/detail.config';

const BASE = '/production-management/routings';

export default function RoutingDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const company = useSearchParams().get('company') || '';

  const [step, setStep] = useState(null);
  const [busy, setBusy] = useState(false);

  const runStep = async (doc, reload) => {
    setBusy(true);
    try {
      const targetCompany = company || doc?.company || '';
      const q = targetCompany ? `?company=${targetCompany}` : '';
      if (step === 'delete') {
        await routingApi.delete(id);
        showToast('Routing deleted', 'success');
        router.push(`${BASE}${q}`);
        return;
      }
      const res = await routingApi.postAction(id, 'copy');
      showToast(res?.message || 'Copied', 'success');
      setStep(null);
      if (res?.data?.id) {
        router.push(`${BASE}/${res.data.id}${q}`);
      } else {
        await reload?.();
      }
    } catch (err) {
      showToast(err?.message || 'Action failed', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <CrudDetailsPage
      config={ROUTINGS_CONFIG}
      api={routingApi}
      detailsConfig={ROUTINGS_DETAIL_CONFIG}
      recordId={id}
      title={(doc) => (
        <div className="d-flex align-items-center gap-2">
          <span className="font-monospace">{doc?.code || ''}</span>
          <span>{doc?.name || 'Routing'}</span>
        </div>
      )}
      subtitle={(doc) =>
        doc ? doc.item_name || 'Any producible item' : 'Production Management'
      }
      status={(doc) => (doc?.is_active ? 'active' : 'inactive')}
      EditModal={RoutingModal}
      headerExtra={({ record: doc, can, openEdit }) => {
        if (!doc) return null;
        const buttons = [
          can?.delete && !(doc.boms || []).length && 'delete',
          can?.create && 'copy',
        ].filter(Boolean);

        return (
          <div className="d-flex flex-wrap align-items-center gap-2">
            {buttons.map((key) => (
              <AppButton
                key={key}
                variant={`soft-${ROUTING_STEPS[key].variant}`}
                size="sm"
                icon={ROUTING_STEPS[key].icon}
                onClick={() => setStep(key)}
              >
                <span>{ROUTING_STEPS[key].label}</span>
              </AppButton>
            ))}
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
      afterSections={({ record: doc, reload }) => {
        if (!doc) return null;
        const boms = doc.boms || [];
        const operations = doc.operations || [];
        const targetCompany = company || doc.company || '';

        return (
          <>
            <Row className="gy-3 mb-3">
              <Col lg={5}>
                <DetailsCard title={`Used by BOMs (${boms.length})`} className="h-100">
                  <Col xs={12}>
                    {boms.length === 0 ? (
                      <div className="text-muted fs-13">
                        No BOM uses this routing yet.
                      </div>
                    ) : (
                      <Table size="sm" className="fs-13 mb-0">
                        <tbody>
                          {boms.map((b) => (
                            <tr
                              key={b.id}
                              className="cursor-pointer"
                              onClick={() =>
                                router.push(
                                  `/production-management/bom/${b.id}?company=${targetCompany}`
                                )
                              }
                            >
                              <td className="font-monospace">
                                {b.code} v{b.version}
                              </td>
                              <td>{b.name}</td>
                              <td className="text-end">
                                <StatusBadge
                                  value={b.status}
                                  status_display={labelOf(BOM_STATUSES, b.status)}
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    )}
                  </Col>
                </DetailsCard>
              </Col>
              <Col xs={12}>
                <Card className="border-0 shadow-sm">
                  <CardBody className="p-3">
                    <h6 className="fw-bold mb-2">
                      Operations ({operations.length})
                    </h6>
                    <div className="table-responsive">
                      <Table
                        bordered
                        hover
                        size="sm"
                        className="align-middle fs-13 mb-0"
                      >
                        <thead className="table-light">
                          <tr>
                            <th>Seq.</th>
                            <th>Operation</th>
                            <th>Work Center</th>
                            <th className="text-end">Setup h</th>
                            <th className="text-end">Run h / unit</th>
                            <th className="text-center">Milestone</th>
                          </tr>
                        </thead>
                        <tbody>
                          {operations.map((o) => (
                            <tr key={o.id}>
                              <td className="font-monospace">{o.sequence}</td>
                              <td>{o.name}</td>
                              <td>
                                <span className="fw-semibold">
                                  {o.work_center_name}
                                </span>{' '}
                                <span className="text-muted fs-11">
                                  {o.work_center_code}
                                </span>
                              </td>
                              <td className="text-end font-monospace">
                                {Number(o.setup_hours)}
                              </td>
                              <td className="text-end font-monospace">
                                {Number(o.run_hours_per_unit)}
                              </td>
                              <td className="text-center">
                                {o.is_milestone ? 'Yes' : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </div>
                  </CardBody>
                </Card>
              </Col>
            </Row>

            <ActionConfirmModal
              show={Boolean(step)}
              onHide={() => setStep(null)}
              onConfirm={() => runStep(doc, reload)}
              actionName={step ? ROUTING_STEPS[step].label : ''}
              variant={step ? ROUTING_STEPS[step].variant : 'primary'}
              icon={step ? ROUTING_STEPS[step].icon : undefined}
              message={step ? ROUTING_STEPS[step].message : ''}
              itemName={doc.code}
              submitting={busy}
            />
          </>
        );
      }}
    />
  );
}
