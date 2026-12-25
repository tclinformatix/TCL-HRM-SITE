'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Col, Form, Row, Table } from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  CrudTabs,
  StatusBadge,
  UniversalSearchableDropdown,
  showToast,
  useModal,
} from '@/core';
import { flowRows } from '@/components/sales/intercompanyHelpers';
import { INTERCOMPANY_CONFIG } from '../config/module.config';
import {
  INTERCOMPANY_DETAIL_CONFIG,
  buildIntercompanyStats,
} from '../config/detail.config';
import { intercompanyApi } from '../utils/intercompanyApi';
import RelationModal from '../modals/RelationModal';

const readVal = (e) => {
  const raw = e && typeof e === 'object' && 'target' in e ? e.target?.value : e;
  return raw == null ? '' : String(raw);
};

const DocLink = ({ href, children }) =>
  href ? (
    <Link href={href} className="font-monospace fw-semibold">
      {children}
    </Link>
  ) : (
    <span className="font-monospace text-muted">{children || '—'}</span>
  );

function ItemMapTab({ relation, canUpdate, onChanged }) {
  const [row, setRow] = useState({
    seller_item: '',
    buyer_item: '',
    buyer_uom: '',
  });
  const [removing, setRemoving] = useState(null);
  const [saving, setSaving] = useState(false);
  const confirm = useModal();

  const { data: lookupRes } = useQuery({
    queryKey: ['intercompany-lookups', relation?.company, relation?.buyer_company],
    enabled: Boolean(canUpdate && relation?.company && relation?.buyer_company),
    staleTime: 30_000,
    queryFn: () => intercompanyApi.getLookups(relation.company, relation.buyer_company),
  });
  const lookups = lookupRes?.data || null;

  const add = async () => {
    if (!row.seller_item || !row.buyer_item) {
      return showToast(
        'Choose the seller item and the buyer item.',
        'warning'
      );
    }
    setSaving(true);
    try {
      await intercompanyApi.addItemMap(relation.id, {
        ...row,
        buyer_uom: row.buyer_uom || null,
      });
      setRow({ seller_item: '', buyer_item: '', buyer_uom: '' });
      showToast('Item mapped', 'success');
      onChanged?.();
    } catch (err) {
      showToast(err?.message || 'Could not map item', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      await intercompanyApi.removeItemMap(relation.id, removing.id);
      confirm.hide();
      onChanged?.();
    } catch (err) {
      showToast(err?.message || 'Remove failed', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const items = (list) =>
    (list || []).map((i) => ({
      value: String(i.id),
      label: `${i.name} (${i.sku})`,
    }));

  return (
    <>
      <p className="fs-12 text-muted">
        Items without a map are matched to the buyer item with the same SKU,
        bought in the same unit. Map an item here when the buyer uses a
        different code or unit; quantities are copied as they are.
      </p>
      {canUpdate && lookups && (
        <Row className="g-2 mb-3 align-items-end">
          <Col md={4}>
            <Form.Label className="fs-12 fw-semibold mb-1">
              Seller Item ({relation.seller_name})
            </Form.Label>
            <UniversalSearchableDropdown
              options={items(lookups.seller?.items)}
              value={row.seller_item}
              onChange={(e) =>
                setRow((r) => ({ ...r, seller_item: readVal(e) }))
              }
              placeholder="Select item"
              showIcon={false}
            />
          </Col>
          <Col md={4}>
            <Form.Label className="fs-12 fw-semibold mb-1">
              Buyer Item ({relation.buyer_name})
            </Form.Label>
            <UniversalSearchableDropdown
              options={items(lookups.buyer?.items)}
              value={row.buyer_item}
              onChange={(e) =>
                setRow((r) => ({ ...r, buyer_item: readVal(e) }))
              }
              placeholder="Select item"
              showIcon={false}
            />
          </Col>
          <Col md={2}>
            <Form.Label className="fs-12 fw-semibold mb-1">
              Buyer Unit
            </Form.Label>
            <UniversalSearchableDropdown
              options={(lookups.buyer?.uoms || []).map((u) => ({
                value: String(u.id),
                label: u.symbol,
              }))}
              value={row.buyer_uom}
              onChange={(e) =>
                setRow((r) => ({ ...r, buyer_uom: readVal(e) }))
              }
              placeholder="Purchase unit"
              showIcon={false}
            />
          </Col>
          <Col md={2}>
            <AppButton
              size="sm"
              className="w-100"
              onClick={add}
              disabled={saving}
            >
              Add Map
            </AppButton>
          </Col>
        </Row>
      )}
      {(relation.item_maps || []).length === 0 ? (
        <div className="text-muted text-center py-4 fs-13">
          No item maps — every item is matched by SKU.
        </div>
      ) : (
        <div className="table-responsive">
          <Table bordered hover className="align-middle fs-13 mb-0">
            <thead className="table-light">
              <tr>
                <th>Seller Item</th>
                <th>Buyer Item</th>
                <th>Buyer Unit</th>
                {canUpdate && <th style={{ width: 90 }} />}
              </tr>
            </thead>
            <tbody>
              {relation.item_maps.map((m) => (
                <tr key={m.id}>
                  <td>
                    {m.seller_item_name}{' '}
                    <span className="text-muted font-monospace">
                      {m.seller_item_sku}
                    </span>
                  </td>
                  <td>
                    {m.buyer_item_name}{' '}
                    <span className="text-muted font-monospace">
                      {m.buyer_item_sku}
                    </span>
                  </td>
                  <td>{m.buyer_uom_symbol || 'Purchase unit'}</td>
                  {canUpdate && (
                    <td className="text-center">
                      <AppButton
                        size="sm"
                        variant="soft-danger"
                        onClick={() => {
                          setRemoving(m);
                          confirm.show();
                        }}
                      >
                        Remove
                      </AppButton>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
      <ActionConfirmModal
        show={confirm.open}
        onHide={() => !saving && confirm.hide()}
        onConfirm={remove}
        actionName="Remove"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="Remove this item map?"
        itemName={removing?.seller_item_name}
        submitting={saving}
      />
    </>
  );
}

function DocumentsTab({ links = [] }) {
  const rows = flowRows(links);
  if (!rows.length) {
    return (
      <div className="text-muted text-center py-4 fs-13">
        No inter-company orders yet.
      </div>
    );
  }
  return (
    <div className="table-responsive">
      <Table bordered hover className="align-middle fs-13 mb-0">
        <thead className="table-light">
          <tr>
            <th>Step</th>
            <th>Seller Document</th>
            <th>Buyer Document</th>
            <th>Link</th>
            <th>Note</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <td className="fw-semibold">{r.step}</td>
              <td>
                <DocLink href={r.seller_href}>{r.seller_no}</DocLink>{' '}
                {r.seller_status && <StatusBadge value={r.seller_status} />}
              </td>
              <td>
                <DocLink href={r.buyer_href}>{r.buyer_no}</DocLink>{' '}
                {r.buyer_status && <StatusBadge value={r.buyer_status} />}
              </td>
              <td>
                <StatusBadge value={r.status} />
              </td>
              <td
                className={
                  r.status === 'EXCEPTION'
                    ? 'text-danger fs-12'
                    : 'text-muted fs-12'
                }
              >
                {r.message}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

export default function IntercompanyDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: linksRes, refetch: refetchLinks } = useQuery({
    queryKey: ['intercompany-links', id],
    enabled: Boolean(id),
    queryFn: () =>
      intercompanyApi.getLinks(id, { page_size: 100 }).catch(() => null),
  });
  const links = linksRes?.results || [];

  const handleRefresh = useCallback(
    async (reload) => {
      queryClient.invalidateQueries({ queryKey: ['intercompany-links', id] });
      await Promise.all([reload?.(), refetchLinks()]);
    },
    [queryClient, id, refetchLinks]
  );

  return (
    <CrudDetailsPage
      config={INTERCOMPANY_CONFIG}
      api={intercompanyApi}
      detailsConfig={INTERCOMPANY_DETAIL_CONFIG}
      recordId={id}
      title={(relation) => (
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <span>
            {relation
              ? `${relation.seller_name} → ${relation.buyer_name}`
              : 'Inter-company Relation'}
          </span>
          {relation && !relation.is_active && (
            <Badge bg="soft-secondary" className="text-secondary">
              Inactive
            </Badge>
          )}
        </div>
      )}
      subtitle={(relation) =>
        relation
          ? `${relation.seller_customer_name} · ${relation.buyer_vendor_name}`
          : 'Sales Management'
      }
      status={(relation) => (relation?.is_active ? 'ACTIVE' : 'INACTIVE')}
      status_display={(relation) =>
        relation?.is_active ? 'Active' : 'Inactive'
      }
      stats={buildIntercompanyStats(links)}
      EditModal={RelationModal}
      onUpdateSuccess={(reload) => handleRefresh(reload)}
      headerExtra={({ record: relation }) => {
        if (!relation) return null;
        const reportUrl = (slug) =>
          `/sales-management/sales-reports?company=${relation.company}&report=${slug}`;
        return (
          <div className="d-flex flex-wrap align-items-center gap-2">
            <AppButton
              variant="soft-info"
              size="sm"
              icon="solar:scale-broken"
              onClick={() => router.push(reportUrl('intercompany-reconciliation'))}
            >
              <span>Reconciliation</span>
            </AppButton>
            <AppButton
              variant="soft-info"
              size="sm"
              icon="solar:layers-minimalistic-broken"
              onClick={() => router.push(reportUrl('intercompany-elimination'))}
            >
              <span>Elimination</span>
            </AppButton>
          </div>
        );
      }}
      afterSections={({ record: relation, can, reload }) => {
        if (!relation) return null;
        const Docs = () => <DocumentsTab links={links} />;
        const Maps = () => (
          <ItemMapTab
            relation={relation}
            canUpdate={Boolean(can?.update)}
            onChanged={() => handleRefresh(reload)}
          />
        );
        return (
          <div data-guide="intercompany/detail.tabs">
            <CrudTabs
              tabs={[
                {
                  key: 'documents',
                  label: 'Documents',
                  icon: 'solar:documents-broken',
                  badge: links.length,
                  component: Docs,
                },
                {
                  key: 'items',
                  label: 'Item Map',
                  icon: 'solar:link-broken',
                  badge: (relation.item_maps || []).length,
                  component: Maps,
                },
              ]}
              defaultTab="documents"
              record={relation}
              can={can}
              reload={reload}
            />
          </div>
        );
      }}
    />
  );
}
