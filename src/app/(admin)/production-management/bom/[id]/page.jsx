'use client';

import React, { useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Badge, Card, CardBody, Col, Row, Table } from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  CrudTabs,
  DetailsCard,
  StatusBadge,
  showToast,
} from '@/core';
import { bomApi } from '@/components/production/productionApi';
import BomModal from '@/components/production/BomModal';
import BomCostPanel from '@/components/production/BomCostPanel';
import {
  BOM_STATUSES,
  ISSUE_METHODS,
  OUTPUT_TYPES,
  grossQuantity,
  labelOf,
  money,
} from '@/components/production/productionHelpers';
import { BOM_CONFIG } from '../config/module.config';
import { BOM_DETAIL_CONFIG, BOM_STEPS } from '../config/detail.config';

const BASE = '/production-management/bom';

export default function BomDetailPage() {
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
        await bomApi.delete(id);
        showToast('BOM deleted', 'success');
        router.push(`${BASE}${q}`);
        return;
      }
      const res =
        step === 'submit'
          ? await bomApi.submitApproval(id)
          : await bomApi.postAction(
              id,
              step === 'version' ? 'new-version' : 'archive'
            );
      showToast(res?.message || 'Done', 'success');
      (res?.warnings || []).forEach((w) => showToast(w, 'warning'));
      setStep(null);
      if (step === 'version' && res?.data?.id) {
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
      config={BOM_CONFIG}
      api={bomApi}
      detailsConfig={BOM_DETAIL_CONFIG}
      recordId={id}
      title={(doc) => (
        <div className="d-flex align-items-center gap-2">
          <span className="font-monospace">{doc?.code || ''}</span>
          {doc?.version != null && (
            <Badge bg="soft-info" className="text-info">
              v{doc.version}
            </Badge>
          )}
          <span>{doc?.name || 'Bill of Material'}</span>
        </div>
      )}
      subtitle={(doc) =>
        doc
          ? `${Number(doc.output_quantity)} ${doc.output_uom_symbol} of ${doc.item_name}`
          : 'Production Management'
      }
      status={(doc) => doc?.status}
      status_display={(doc) => labelOf(BOM_STATUSES, doc?.status)}
      EditModal={BomModal}
      headerExtra={({ record: doc, can, openEdit }) => {
        if (!doc) return null;
        const latest = doc.versions?.[0]?.id === doc.id;
        const buttons = [
          doc.status === 'DRAFT' && can?.delete && 'delete',
          doc.status === 'APPROVED' && can?.update && 'archive',
          doc.status === 'APPROVED' && latest && can?.create && 'version',
          doc.is_editable && can?.submit && 'submit',
        ].filter(Boolean);

        return (
          <div className="d-flex flex-wrap align-items-center gap-2">
            {doc.is_editable && can?.update && (
              <AppButton
                variant="soft-warning"
                size="sm"
                icon="solar:pen-2-broken"
                onClick={openEdit}
              >
                <span>Edit</span>
              </AppButton>
            )}
            {buttons.map((key) => (
              <AppButton
                key={key}
                variant={`soft-${BOM_STEPS[key].variant}`}
                size="sm"
                icon={BOM_STEPS[key].icon}
                onClick={() => setStep(key)}
              >
                <span>{BOM_STEPS[key].label}</span>
              </AppButton>
            ))}
          </div>
        );
      }}
      afterSections={({ record: doc, can, reload }) => {
        if (!doc) return null;
        const targetCompany = company || doc.company || '';
        const components = doc.components || [];
        const outputs = doc.outputs || [];

        const tabs = [
          {
            key: 'structure',
            label: 'Structure',
            icon: 'solar:layers-minimalistic-broken',
            badge: components.length,
            component: () => (
              <Row className="gy-3">
                <Col xs={12}>
                  <Card className="border-0 shadow-sm mb-0">
                    <CardBody className="p-3">
                      <h6 className="fw-bold mb-2">
                        Components ({components.length})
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
                              <th>Item</th>
                              <th className="text-end">Quantity</th>
                              <th className="text-end">Scrap %</th>
                              <th className="text-end">Gross</th>
                              <th>Issue</th>
                              <th>At Operation</th>
                            </tr>
                          </thead>
                          <tbody>
                            {components.map((c) => (
                              <tr key={c.id}>
                                <td>
                                  <span className="fw-semibold">
                                    {c.item_name}
                                  </span>{' '}
                                  <span className="text-muted fs-11">
                                    {c.item_sku}
                                  </span>
                                  {c.is_producible && (
                                    <Badge
                                      bg="soft-primary"
                                      className="text-primary ms-1"
                                    >
                                      Producible
                                    </Badge>
                                  )}
                                </td>
                                <td className="text-end font-monospace">
                                  {Number(c.quantity)} {c.uom_symbol}
                                </td>
                                <td className="text-end font-monospace">
                                  {Number(c.scrap_percent)}
                                </td>
                                <td className="text-end font-monospace">
                                  {grossQuantity(
                                    c.quantity,
                                    c.scrap_percent
                                  ).toFixed(3)}{' '}
                                  {c.uom_symbol}
                                </td>
                                <td>{labelOf(ISSUE_METHODS, c.issue_method)}</td>
                                <td>{c.operation_sequence ?? 'Start'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      </div>
                    </CardBody>
                  </Card>
                </Col>
                {outputs.length > 0 && (
                  <Col xs={12}>
                    <Card className="border-0 shadow-sm mb-0">
                      <CardBody className="p-3">
                        <h6 className="fw-bold mb-2">
                          Co-products & By-products ({outputs.length})
                        </h6>
                        <Table
                          bordered
                          hover
                          size="sm"
                          className="align-middle fs-13 mb-0"
                        >
                          <thead className="table-light">
                            <tr>
                              <th>Item</th>
                              <th>Type</th>
                              <th className="text-end">Quantity</th>
                              <th className="text-end">Cost Share %</th>
                              <th className="text-end">Recovery / unit</th>
                            </tr>
                          </thead>
                          <tbody>
                            {outputs.map((o) => (
                              <tr key={o.id}>
                                <td>
                                  <span className="fw-semibold">
                                    {o.item_name}
                                  </span>{' '}
                                  <span className="text-muted fs-11">
                                    {o.item_sku}
                                  </span>
                                </td>
                                <td>{labelOf(OUTPUT_TYPES, o.output_type)}</td>
                                <td className="text-end font-monospace">
                                  {Number(o.quantity)} {o.uom_symbol}
                                </td>
                                <td className="text-end font-monospace">
                                  {o.output_type === 'CO_PRODUCT'
                                    ? Number(o.cost_share_percent)
                                    : '—'}
                                </td>
                                <td className="text-end font-monospace">
                                  {o.output_type === 'BY_PRODUCT'
                                    ? money(o.recovery_unit_value)
                                    : '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      </CardBody>
                    </Card>
                  </Col>
                )}
              </Row>
            ),
          },
          {
            key: 'cost',
            label: 'Explosion & Cost',
            icon: 'solar:calculator-broken',
            component: () => <BomCostPanel bom={doc} />,
          },
        ];

        return (
          <>
            <Row className="gy-3 mb-3">
              <Col lg={5}>
                <DetailsCard title="Versions" className="h-100">
                  <Col xs={12}>
                    <Table size="sm" className="fs-13 mb-0">
                      <tbody>
                        {(doc.versions || []).map((v) => (
                          <tr
                            key={v.id}
                            className={
                              v.id === doc.id ? 'table-active' : 'cursor-pointer'
                            }
                            onClick={() =>
                              v.id !== doc.id &&
                              router.push(
                                `${BASE}/${v.id}?company=${targetCompany}`
                              )
                            }
                          >
                            <td>v{v.version}</td>
                            <td>from {v.valid_from}</td>
                            <td className="text-end">
                              <StatusBadge
                                value={v.status}
                                status_display={labelOf(BOM_STATUSES, v.status)}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </Col>
                </DetailsCard>
              </Col>
            </Row>

            <CrudTabs
              tabs={tabs}
              tabKey="tab"
              defaultTab="structure"
              can={can}
              record={doc}
              reload={reload}
              cardWrapper={false}
            />

            <ActionConfirmModal
              show={Boolean(step)}
              onHide={() => setStep(null)}
              onConfirm={() => runStep(doc, reload)}
              actionName={step ? BOM_STEPS[step].label : ''}
              variant={step ? BOM_STEPS[step].variant : 'primary'}
              icon={step ? BOM_STEPS[step].icon : undefined}
              message={step ? BOM_STEPS[step].message : ''}
              itemName={`${doc.code} v${doc.version}`}
              submitting={busy}
            />
          </>
        );
      }}
    />
  );
}
