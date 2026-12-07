import React from 'react';
import { ListGroup } from 'react-bootstrap';
import { AppBadge, IconifyIcon, formatDateText } from '@/core';

export const PROJECT_SIGNATORY_DETAIL_CONFIG = {
  hasDetailsPage: false,
  fetchDetail: true,
  title: (record) =>
    record
      ? `Layer ${record.layer_number ?? '—'} — ${record.name || 'Signatory Layer'}`
      : 'Project Signatory Layer Details',
  subtitle: (record) =>
    record?.project_name
      ? `${record.project_name} (${record.project || ''})`
      : record?.project || 'Project Signatory',
  sections: [
    {
      title: 'Layer Details',
      icon: 'solar:user-speak-broken',
      fields: [
        { label: 'Project', key: 'project_name' },
        { label: 'Project Code', key: 'project', type: 'code' },
        {
          label: 'Layer Sequence',
          key: 'layer_number',
          type: 'badge',
          badgeBg: 'primary',
          value: (r) => (r?.layer_number != null ? `Layer ${r.layer_number}` : '—'),
        },
        {
          label: 'Created',
          key: 'created_at',
          value: (r) => formatDateText(r?.created_at, '—'),
        },
      ],
    },
    {
      title: 'Assigned Signatories',
      icon: 'solar:users-group-rounded-broken',
      hideIfEmpty: false,
      children: ({ record }) => {
        const signatories = Array.isArray(record?.signatories) ? record.signatories : [];
        if (signatories.length === 0) {
          return (
            <div className="text-muted fs-13 fst-italic py-2">
              No signatories assigned to this layer.
            </div>
          );
        }
        return (
          <ListGroup variant="flush" className="border rounded">
            {signatories.map((sig, idx) => (
              <ListGroup.Item
                key={sig.employee_id || sig.id || idx}
                className="d-flex align-items-center justify-content-between py-2 px-3"
              >
                <span className="fw-medium fs-13 text-dark d-inline-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:user-broken" className="text-primary fs-15" />
                  {sig.employee_full_name || sig.employee_id}
                </span>
                {sig.employee_id && (
                  <AppBadge variant="secondary" size="sm" className="font-monospace">
                    {sig.employee_id}
                  </AppBadge>
                )}
              </ListGroup.Item>
            ))}
          </ListGroup>
        );
      },
    },
  ],
};

export default PROJECT_SIGNATORY_DETAIL_CONFIG;
