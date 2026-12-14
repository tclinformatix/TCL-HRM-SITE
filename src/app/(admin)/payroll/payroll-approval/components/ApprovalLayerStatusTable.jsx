'use client';

import React from 'react';
import { Badge, Table } from 'react-bootstrap';
import { formatDateText } from '@/core';
import {
  formatLatestComment,
  getApprovalStatusVariant,
} from '../utils/payrollApprovalApi';

export default function ApprovalLayerStatusTable({ items = [] }) {
  if (!Array.isArray(items) || items.length === 0) return null;

  const sorted = [...items].sort(
    (a, b) => (b.signatory_layer_number || 0) - (a.signatory_layer_number || 0)
  );

  return (
    <div className="table-responsive">
      <Table size="sm" className="mb-0 align-middle">
        <thead className="table-light">
          <tr>
            <th>Layer</th>
            <th>Potential Approvers</th>
            <th>Approved By</th>
            <th>Status</th>
            <th>Comments</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((item, idx) => (
            <tr key={item.id ?? `${item.signatory_layer_number}-${idx}`}>
              <td>Layer {item.signatory_layer_number}</td>
              <td>
                {item.signatory_details?.map((emp) => emp.name).join(', ') || 'Not Assigned'}
              </td>
              <td>{item.action_by || '—'}</td>
              <td>
                <Badge bg={getApprovalStatusVariant(item.status)}>{item.status}</Badge>
              </td>
              <td>
                <small>{formatLatestComment(item.comments)}</small>
              </td>
              <td>
                <small>{item.updated_at ? formatDateText(item.updated_at) : '—'}</small>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}
