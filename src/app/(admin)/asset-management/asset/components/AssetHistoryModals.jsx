'use client';

import { Modal, Table } from 'react-bootstrap';
import { AppBadge } from '@/core';

const toText = (value) => {
  if (value === null || value === undefined || value === '') return '—';
  return String(value);
};

export function AssetCustodianHistoryModal({ show, onHide, rows = [] }) {
  return (
    <Modal show={show} onHide={onHide} size="lg" centered>
      <Modal.Header closeButton>
        <Modal.Title className="fs-16">Custodian History</Modal.Title>
      </Modal.Header>
      <Modal.Body className="p-0">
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
                    {toText(
                      item?.custodian_information?.employee_full_name || item?.custodian
                    )}
                  </td>
                  <td>{toText(item?.assigned_from)}</td>
                  <td className="pe-3">{toText(item?.assigned_to)}</td>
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
      </Modal.Body>
    </Modal>
  );
}

export function AssetStatusHistoryModal({ show, onHide, rows = [] }) {
  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title className="fs-16">Status History</Modal.Title>
      </Modal.Header>
      <Modal.Body className="p-0">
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
                  <td className="pe-3">{toText(item?.created_at)}</td>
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
      </Modal.Body>
    </Modal>
  );
}

export function AssetAssignmentHistoryModal({ show, onHide, rows = [] }) {
  return (
    <Modal show={show} onHide={onHide} size="xl" centered>
      <Modal.Header closeButton>
        <Modal.Title className="fs-16">Assignment History</Modal.Title>
      </Modal.Header>
      <Modal.Body className="p-0">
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
                  <td>{toText(item?.assigned_from)}</td>
                  <td>{toText(item?.assigned_to)}</td>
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
      </Modal.Body>
    </Modal>
  );
}
