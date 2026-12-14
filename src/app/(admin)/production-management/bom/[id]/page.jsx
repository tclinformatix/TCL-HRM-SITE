'use client';

import React, { useCallback, useMemo } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Badge, Col, Row, Table } from 'react-bootstrap';
import {
  CrudDetailsPage,
  CrudDocumentLinesSection,
  CrudTabs,
  DetailsCard,
  StatusBadge,
  formatAmount,
  showToast,
} from '@/core';
import { bomApi } from '@/components/production/productionApi';
import {
  BOM_STATUSES,
  ISSUE_METHODS,
  OUTPUT_TYPES,
  grossQuantity,
  labelOf,
} from '@/components/production/productionHelpers';
import { BOM_CONFIG } from '../config/module.config';
import { BOM_DETAIL_CONFIG } from '../config/detail.config';
import BomFormModal from '../modals/BomFormModal';
import BomCostPanel from '../components/BomCostPanel';

const BASE = '/production-management/bom';

const COMPONENT_COLUMNS = [
  {
    key: 'item_name',
    label: 'Item',
    render: (_, c) => (
      <span>
        <span className="fw-semibold text-body">{c.item_name}</span>{' '}
        <span className="text-muted fs-11">{c.item_sku}</span>
        {c.is_producible && (
          <Badge bg="soft-primary" className="text-primary ms-1">
            Producible
          </Badge>
        )}
      </span>
    ),
  },
  {
    key: 'quantity',
    label: 'Quantity',
    align: 'end',
    render: (v, c) => (
      <span className="font-monospace">
        {Number(v ?? 0)} {c.uom_symbol || ''}
      </span>
    ),
  },
  {
    key: 'scrap_percent',
    label: 'Scrap %',
    align: 'end',
    render: (v) => <span className="font-monospace">{Number(v ?? 0)}</span>,
  },
  {
    key: 'gross',
    label: 'Gross',
    align: 'end',
    render: (_, c) => (
      <span className="font-monospace">
        {grossQuantity(c.quantity, c.scrap_percent).toFixed(3)}{' '}
        {c.uom_symbol || ''}
      </span>
    ),
  },
  {
    key: 'issue_method',
    label: 'Issue',
    render: (v) => labelOf(ISSUE_METHODS, v),
  },
  {
    key: 'operation_sequence',
    label: 'At Operation',
    render: (v) => v ?? 'Start',
  },
];

const OUTPUT_COLUMNS = [
  {
    key: 'item_name',
    label: 'Item',
    render: (_, o) => (
      <span>
        <span className="fw-semibold text-body">{o.item_name}</span>{' '}
        <span className="text-muted fs-11">{o.item_sku}</span>
      </span>
    ),
  },
  {
    key: 'output_type',
    label: 'Type',
    render: (v) => labelOf(OUTPUT_TYPES, v),
  },
  {
    key: 'quantity',
    label: 'Quantity',
    align: 'end',
    render: (v, o) => (
      <span className="font-monospace">
        {Number(v ?? 0)} {o.uom_symbol || ''}
      </span>
    ),
  },
  {
    key: 'cost_share_percent',
    label: 'Cost Share %',
    align: 'end',
    render: (v, o) => (
      <span className="font-monospace">
        {o.output_type === 'CO_PRODUCT' ? Number(v ?? 0) : '—'}
      </span>
    ),
  },
  {
    key: 'recovery_unit_value',
    label: 'Recovery / unit',
    align: 'end',
    render: (v, o) => (
      <span className="font-monospace">
        {o.output_type === 'BY_PRODUCT' ? formatAmount(v) : '—'}
      </span>
    ),
  },
];

export default function BomDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const company = useSearchParams().get('company') || '';

  const invalidateBom = useCallback(
    () => queryClient.invalidateQueries({ queryKey: [BOM_CONFIG.queryKey] }),
    [queryClient]
  );

  const customHandlers = useMemo(
    () => ({
      submit: async () => {
        try {
          const res = await bomApi.submitApproval(id);
          showToast(res?.message || 'Submitted for approval', 'success');
          (res?.warnings || []).forEach((w) => showToast(w, 'warning'));
          await invalidateBom();
        } catch (err) {
          showToast(err?.message || 'Action failed', 'danger');
          throw err;
        }
      },
      version: async () => {
        try {
          const res = await bomApi.postAction(id, 'new-version');
          showToast(res?.message || 'New version created', 'success');
          (res?.warnings || []).forEach((w) => showToast(w, 'warning'));
          await invalidateBom();
          if (res?.data?.id) {
            const targetCompany = company || res?.data?.company || '';
            router.push(
              targetCompany
                ? `${BASE}/${res.data.id}?company=${targetCompany}`
                : `${BASE}/${res.data.id}`
            );
          }
        } catch (err) {
          showToast(err?.message || 'Action failed', 'danger');
          throw err;
        }
      },
      archive: async () => {
        try {
          const res = await bomApi.postAction(id, 'archive');
          showToast(res?.message || 'BOM archived', 'success');
          (res?.warnings || []).forEach((w) => showToast(w, 'warning'));
          await invalidateBom();
        } catch (err) {
          showToast(err?.message || 'Action failed', 'danger');
          throw err;
        }
      },
    }),
    [id, company, router, invalidateBom]
  );

  return (
    <CrudDetailsPage
      config={BOM_CONFIG}
      api={bomApi}
      detailsConfig={BOM_DETAIL_CONFIG}
      recordId={id}
      customHandlers={customHandlers}
      onDeleteSuccess={() =>
        router.push(company ? `${BASE}?company=${company}` : BASE)
      }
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
      EditModal={BomFormModal}
      afterSections={({ record: doc, can, reload }) => {
        if (!doc) return null;
        const targetCompany = company || doc.company || '';
        const components = doc.components || [];
        const outputs = doc.outputs || [];

        function StructureTab() {
          return (
            <Row className="gy-3">
              <Col xs={12}>
                <CrudDocumentLinesSection
                  mode="modal"
                  title="Components"
                  titleIcon="solar:box-broken"
                  lines={components}
                  columns={COMPONENT_COLUMNS}
                  readOnly={true}
                  showSerial={false}
                  emptyText="No components configured."
                  className="mb-0"
                />
              </Col>
              {outputs.length > 0 && (
                <Col xs={12}>
                  <CrudDocumentLinesSection
                    mode="modal"
                    title="Co-products & By-products"
                    titleIcon="solar:share-circle-broken"
                    lines={outputs}
                    columns={OUTPUT_COLUMNS}
                    readOnly={true}
                    showSerial={false}
                    emptyText="No co-products or by-products."
                    className="mb-0"
                  />
                </Col>
              )}
            </Row>
          );
        }

        function CostTab() {
          return <BomCostPanel bom={doc} />;
        }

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
                                targetCompany
                                  ? `${BASE}/${v.id}?company=${targetCompany}`
                                  : `${BASE}/${v.id}`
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
              tabs={[
                {
                  key: 'structure',
                  label: 'Structure',
                  icon: 'solar:layers-minimalistic-broken',
                  badge: components.length,
                  component: StructureTab,
                },
                {
                  key: 'cost',
                  label: 'Explosion & Cost',
                  icon: 'solar:calculator-broken',
                  component: CostTab,
                },
              ]}
              tabKey="tab"
              defaultTab="structure"
              can={can}
              record={doc}
              reload={reload}
              cardWrapper={false}
            />
          </>
        );
      }}
    />
  );
}
