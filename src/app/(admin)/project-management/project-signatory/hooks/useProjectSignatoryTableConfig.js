import { useMemo } from 'react';
import { Badge, OverlayTrigger, Tooltip } from 'react-bootstrap';
import { AppBadge, formatDateText } from '@/core';

export const useProjectSignatoryTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Layer Name',
        underlineOnHover: true,
        render: (value) => <span className="fw-semibold text-dark">{value || '—'}</span>,
      },
      {
        key: 'project',
        label: 'Project Code',
        render: (value) => (
          <span className="font-monospace fs-13 text-secondary">{value || '—'}</span>
        ),
      },
      {
        key: 'project_name',
        label: 'Project Name',
        render: (value) => <span className="text-muted">{value || '—'}</span>,
      },
      {
        key: 'layer_number',
        label: 'Layer',
        align: 'center',
        render: (val) => (
          <AppBadge variant="primary" size="sm">
            Layer {val}
          </AppBadge>
        ),
      },
      {
        key: 'signatories',
        label: 'Signatories',
        render: (value) => {
          if (!Array.isArray(value) || value.length === 0) {
            return <span className="text-muted">—</span>;
          }

          const visible = value.slice(0, 2);
          const extra = value.slice(2);

          return (
            <div className="d-flex align-items-center gap-1 flex-wrap">
              {visible.map((sig) => (
                <Badge
                  key={sig.employee_id || sig.id}
                  bg="primary-subtle"
                  className="text-primary border border-primary-subtle px-2 py-1 fs-11 fw-semibold"
                >
                  {sig.employee_full_name || sig.name || sig.employee_id} ({sig.employee_id})
                </Badge>
              ))}
              {extra.length > 0 && (
                <OverlayTrigger
                  placement="top"
                  overlay={
                    <Tooltip id="extra-project-signatories-tooltip">
                      <div className="text-start p-1 fs-12">
                        {extra.map((sig) => (
                          <div key={sig.employee_id || sig.id} className="py-0.5">
                            {sig.employee_full_name || sig.name || sig.employee_id} (
                            {sig.employee_id})
                          </div>
                        ))}
                      </div>
                    </Tooltip>
                  }
                >
                  <Badge
                    bg="secondary-subtle"
                    className="text-secondary border border-secondary-subtle px-2 py-1 fs-11 fw-semibold cursor-pointer"
                  >
                    +{extra.length} more
                  </Badge>
                </OverlayTrigger>
              )}
            </div>
          );
        },
      },
      {
        key: 'created_at',
        label: 'Created At',
        align: 'center',
        render: (val) => formatDateText(val),
      },
    ],
    []
  );

  return { columns };
};

export default useProjectSignatoryTableConfig;
