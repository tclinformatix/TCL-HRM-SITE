import React from 'react';
import { ListGroup } from 'react-bootstrap';
import { AppBadge, IconifyIcon, formatDateText } from '@/core';

export const SIGNATORY_LAYER_DETAIL_CONFIG = {
  hasDetailsPage: false,
  fetchDetail: true,
  size: 'md',
  title: (record) =>
    record
      ? `Layer ${record.layer_number ?? '—'} — ${record.name || 'Signatory Layer'}`
      : 'Signatory Layer Details',
  sections: [
    {
      title: 'Layer Overview',
      icon: 'solar:layers-minimalistic-broken',
      fields: [
        { label: 'Engine', key: 'engine_name' },
        {
          label: 'Layer Sequence',
          key: 'layer_number',
          type: 'badge',
          badgeBg: 'primary',
          value: (r) => (r?.layer_number != null ? `Layer ${r.layer_number}` : '—'),
        },
        {
          label: 'Layer Override',
          key: 'can_override',
          type: 'badge',
          badgeBg: 'info',
          value: (r) => (r?.can_override ? 'Allowed' : 'Disabled'),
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

export default SIGNATORY_LAYER_DETAIL_CONFIG;
