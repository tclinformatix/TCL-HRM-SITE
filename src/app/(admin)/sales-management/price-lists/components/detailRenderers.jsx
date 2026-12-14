'use client';

import React, { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Card, CardBody, CardHeader, Table } from 'react-bootstrap';
import { CrudDocumentLinesSection, IconifyIcon } from '@/core';
import {
  PRICE_LIST_STATUS_STYLE,
  formatDate,
  formatMoney,
} from '../utils/helper';

export function PriceListLinesCard({ lines = [] }) {
  const columns = useMemo(
    () => [
      {
        key: 'item_name',
        label: 'Item',
        render: (_, line) => (
          <div>
            <div className="fw-medium text-dark">
              {line.item_name || `Item #${line.item}`}
            </div>
            {line.item_sku && (
              <div className="text-muted font-monospace fs-12">
                {line.item_sku}
              </div>
            )}
          </div>
        ),
      },
      {
        key: 'uom_symbol',
        label: 'Unit',
        render: (_, line) => line.uom_symbol || line.uom_name || '—',
      },
      {
        key: 'min_quantity',
        label: 'Min Qty',
        align: 'end',
        render: (val) => (
          <span className="font-monospace">{val ?? '1'}</span>
        ),
      },
      {
        key: 'unit_price',
        label: 'Unit Price',
        align: 'end',
        render: (val) => (
          <span className="font-monospace fw-semibold">
            {formatMoney(val)}
          </span>
        ),
      },
      {
        key: 'discount_percent',
        label: 'Discount %',
        align: 'end',
        render: (val) => (
          <span className="font-monospace">{Number(val || 0)}%</span>
        ),
      },
    ],
    []
  );

  return (
    <CrudDocumentLinesSection
      mode="modal"
      title="Item Price Lines"
      titleIcon="solar:box-minimalistic-broken"
      lines={lines}
      columns={columns}
      readOnly={true}
      showSerial={false}
      emptyText="No item price lines configured on this version yet."
      guideId="price-lists/detail.lines"
    />
  );
}

export function PriceListVersionsCard({ versions = [], currentId }) {
  const router = useRouter();
  if (!Array.isArray(versions) || versions.length === 0) return null;

  return (
    <Card
      className="border-0 shadow-sm mb-3"
      data-guide="price-lists/detail.versions"
    >
      <CardHeader className="bg-transparent border-bottom d-flex justify-content-between align-items-center py-2">
        <span className="fw-semibold d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:history-broken" />
          Version History
        </span>
        <Badge bg="soft-secondary" className="text-secondary">
          {versions.length}
        </Badge>
      </CardHeader>
      <CardBody className="p-0">
        <Table hover responsive size="sm" className="mb-0 align-middle">
          <thead className="table-light">
            <tr>
              <th>Version</th>
              <th>Status</th>
              <th>Valid From</th>
              <th>Valid To</th>
              <th className="text-end">Lines</th>
            </tr>
          </thead>
          <tbody>
            {versions.map((ver) => {
              const isCurrent = String(ver.id) === String(currentId);
              const style = PRICE_LIST_STATUS_STYLE[ver.status] || {
                bg: 'soft-secondary',
                text: 'text-secondary',
                label: ver.status || 'Draft',
              };
              return (
                <tr
                  key={ver.id}
                  role="button"
                  onClick={() => {
                    if (!isCurrent) {
                      router.push(`/sales-management/price-lists/${ver.id}`);
                    }
                  }}
                  className={isCurrent ? 'table-active' : undefined}
                >
                  <td className="font-monospace fw-semibold">
                    v{ver.version}
                    {isCurrent && (
                      <Badge
                        bg="soft-primary"
                        className="text-primary ms-2 fs-11"
                      >
                        Current
                      </Badge>
                    )}
                  </td>
                  <td>
                    <Badge bg={style.bg} className={`${style.text} fs-12`}>
                      {style.label}
                    </Badge>
                  </td>
                  <td>{formatDate(ver.valid_from)}</td>
                  <td>{formatDate(ver.valid_to)}</td>
                  <td className="text-end font-monospace">
                    {ver.line_count ?? '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </CardBody>
    </Card>
  );
}
