'use client';

import { Table } from 'react-bootstrap';
import { AppBadge, AppModal, formatDateText, formatTime } from '@/core';

const toText = (value) => {
  if (value === null || value === undefined || value === '') return '—';
  return String(value);
};

export function AssetCustodianHistoryModal({ show, onHide, rows = [] }) {
  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Custodian History"
      size="lg"
      showFooter={false}
      bodyClassName="p-0"
    >
      <Table responsive className="mb-0 align-middle">
        <thead className="bg-light">
          <tr>
            <th className="ps-3">Custodian</th>
            <th>Assigned From</th>
            <th className="pe-3">Assigned To</th>
          </tr>
        </thead>
        <tbody>
          {rows.length > 0 ? (
            rows.map((item, idx) => (
              <tr key={item?.id ?? `${item?.custodian ?? 'c'}-${idx}`}>
                <td className="ps-3">
                  {toText(item?.custodian_information?.employee_full_name || item?.custodian)}
                </td>
                <td>{item?.assigned_from ? formatDateText(item.assigned_from) : '—'}</td>
                <td className="pe-3">
                  {item?.assigned_to ? formatDateText(item.assigned_to) : '—'}
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={3} className="text-center py-4 text-muted">
                No custodian history found.
              </td>
            </tr>
          )}
        </tbody>
      </Table>
    </AppModal>
  );
}

export function AssetStatusHistoryModal({ show, onHide, rows = [] }) {
  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Status History"
      size="md"
      showFooter={false}
      bodyClassName="p-0"
    >
      <Table responsive className="mb-0 align-middle">
        <thead className="bg-light">
          <tr>
            <th className="ps-3">Status</th>
            <th className="pe-3">Changed At</th>
          </tr>
        </thead>
        <tbody>
          {rows.length > 0 ? (
            rows.map((item, idx) => (
              <tr key={item?.id ?? `${item?.current_status ?? 's'}-${idx}`}>
                <td className="ps-3">
                  <AppBadge variant="secondary" size="sm">
                    {toText(item?.current_status)}
                  </AppBadge>
                </td>
                <td className="pe-3">
                  {item?.created_at
                    ? `${formatDateText(item.created_at)} ${formatTime(item.created_at)}`.trim()
                    : '—'}
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={2} className="text-center py-4 text-muted">
                No status history found.
              </td>
            </tr>
          )}
        </tbody>
      </Table>
    </AppModal>
  );
}

export function AssetAssignmentHistoryModal({ show, onHide, rows = [] }) {
  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Assignment History"
      size="xl"
      showFooter={false}
      bodyClassName="p-0"
    >
      <Table responsive className="mb-0 align-middle">
        <thead className="bg-light text-nowrap">
          <tr>
            <th className="ps-3">Status</th>
            <th>Assigned From</th>
            <th>Assigned To</th>
            <th>Location</th>
            <th>Project</th>
            <th>Operator</th>
            <th>Condition</th>
            <th className="pe-3">Notes</th>
          </tr>
        </thead>
        <tbody>
          {rows.length > 0 ? (
            rows.map((item, idx) => (
              <tr key={item?.id ?? idx}>
                <td className="ps-3">
                  <AppBadge variant="secondary" size="sm">
                    {toText(item?.status)}
                  </AppBadge>
                </td>
                <td>{item?.assigned_from ? formatDateText(item.assigned_from) : '—'}</td>
                <td>{item?.assigned_to ? formatDateText(item.assigned_to) : '—'}</td>
                <td>{toText(item?.location)}</td>
                <td>{toText(item?.project)}</td>
                <td>{toText(item?.operator)}</td>
                <td>{toText(item?.condition)}</td>
                <td className="pe-3">{toText(item?.notes)}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={8} className="text-center py-4 text-muted">
                No assignment history found.
              </td>
            </tr>
          )}
        </tbody>
      </Table>
    </AppModal>
  );
}