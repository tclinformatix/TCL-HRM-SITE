import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { AppButton, defineColumn, makeTextColumn } from '@/core';

const OPERATION_VARIANT = {
  GRANT_ALL: 'success',
  REVOKE_ALL: 'danger',
  APPLY_DEFAULTS: 'primary',
  SEED_DEFAULTS: 'info',
  UNDO: 'secondary',
};

export const formatOperationWhen = (value) =>
  value
    ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    : '—';

export const useBulkOperationsLogTableConfig = ({ canUndo = false, onOpenUndo } = {}) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'created_at',
        label: 'When',
        width: '15%',
        render: (value, record) => (
          <div>
            <div className="fs-12 text-dark">{formatOperationWhen(value)}</div>
            <div className="text-muted fs-11">#{record.id}</div>
          </div>
        ),
      }),
      defineColumn({
        key: 'operation_label',
        label: 'Operation',
        width: '17%',
        render: (value, record) => {
          const variant = OPERATION_VARIANT[record.operation] || 'secondary';
          return (
            <div className="d-flex flex-column align-items-start gap-1">
              <Badge bg={variant} className={`bg-opacity-10 text-${variant} fw-normal fs-11`}>
                {value}
              </Badge>
              {record.undo_of && <span className="text-muted fs-11">of #{record.undo_of}</span>}
            </div>
          );
        },
      }),
      defineColumn({
        key: 'summary',
        label: 'Applied to',
        width: '26%',
        render: (summary, record) => {
          const subjects = summary?.subjects ?? 0;
          const names = summary?.subject_names ?? [];
          const noun = record.target_type === 'USER' ? 'employee' : 'role';
          return (
            <div className="overflow-hidden">
              <div className="fs-12 fw-semibold text-dark">
                {record.target_all
                  ? `${record.target_type === 'USER' ? 'All employees' : 'All roles'} (${subjects})`
                  : `${subjects} ${noun}${subjects === 1 ? '' : 's'}`}
              </div>
              <div className="text-muted fs-11 text-truncate" title={names.join(', ')}>
                {names.slice(0, 3).join(', ')}
                {subjects > 3 ? ` +${subjects - 3}` : ''}
              </div>
            </div>
          );
        },
      }),
      makeTextColumn({
        key: 'performed_by',
        label: 'By',
        size: '12',
        width: '14%',
        emptyText: 'System',
      }),
      defineColumn({
        key: 'reason',
        label: 'Reason',
        width: '16%',
        render: (value) => (
          <span
            className="fs-12 text-muted d-inline-block text-truncate"
            style={{ maxWidth: 220 }}
            title={value || ''}
          >
            {value || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'can_undo',
        label: 'Status',
        width: '12%',
        align: 'center',
        render: (value, record) => {
          if (!value) {
            return (
              <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-11">
                Undone
              </Badge>
            );
          }
          if (!canUndo) {
            return (
              <Badge bg="success" className="bg-opacity-10 text-success fw-normal fs-11">
                In effect
              </Badge>
            );
          }
          return (
            <AppButton
              variant="soft-warning"
              size="sm"
              icon="solar:undo-left-round-broken"
              onClick={(event) => {
                event?.stopPropagation?.();
                onOpenUndo?.(record);
              }}
            >
              Undo
            </AppButton>
          );
        },
      }),
    ],
    [canUndo, onOpenUndo]
  );

  return { columns };
};

export default useBulkOperationsLogTableConfig;
