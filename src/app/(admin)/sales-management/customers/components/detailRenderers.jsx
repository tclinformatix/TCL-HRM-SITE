'use client';

import React from 'react';
import { Table } from 'react-bootstrap';
import { StatusBadge } from '@/core';
import { ADDRESS_TYPES, money } from '../utils/helper';

export function CustomerSectionTable({ rows = [] }) {
  if (!rows?.length) {
    return (
      <div className="text-muted text-center py-4 fs-13">
        Nothing here yet.
      </div>
    );
  }
  const keys = Object.keys(rows[0]).filter((k) => k !== 'id');
  return (
    <div className="table-responsive">
      <Table bordered hover className="align-middle fs-13 mb-0">
        <thead className="table-light">
          <tr>
            {keys.map((k) => (
              <th key={k} className="fs-12 text-capitalize">
                {k.replace(/_/g, ' ')}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.id || i}>
              {keys.map((k) => (
                <td key={k}>
                  {k === 'status' ? (
                    <StatusBadge value={row[k]} />
                  ) : typeof row[k] === 'number' ||
                    /^-?\d+\.\d+$/.test(String(row[k] ?? '')) ? (
                    <span className="font-monospace">{money(row[k])}</span>
                  ) : (
                    String(row[k] ?? '—')
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

export function CustomerContactsTab({ record }) {
  const rows = (record?.contacts || []).map((c) => ({
    name: c.name,
    designation: c.designation,
    phone: c.phone,
    email: c.email,
    primary: c.is_primary ? 'Yes' : '',
  }));
  return <CustomerSectionTable rows={rows} />;
}

export function CustomerAddressesTab({ record }) {
  const rows = (record?.addresses || []).map((a) => ({
    type:
      ADDRESS_TYPES.find((t) => t.value === a.address_type)?.label ||
      a.address_type,
    label: a.label,
    address: [a.address_line, a.city, a.country].filter(Boolean).join(', '),
    project: a.project_name || '',
    default: a.is_default ? 'Yes' : '',
  }));
  return <CustomerSectionTable rows={rows} />;
}
