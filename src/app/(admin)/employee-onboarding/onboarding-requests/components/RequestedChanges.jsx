'use client';

import React from 'react';
import { Card, CardBody, CardHeader, Table } from 'react-bootstrap';
import { AppBadge, DetailsGrid, DocumentDownloadButton, guideAnchor } from '@/core';

const SECTION_ICONS = {
  basic_information: 'solar:user-broken',
  personal_information: 'solar:user-id-broken',
  contact_information: 'solar:phone-broken',
  emergency_contact: 'solar:danger-circle-broken',
  educational_information: 'solar:book-broken',
  work_experience: 'solar:case-broken',
  nationality_information: 'solar:flag-broken',
  medical_history: 'solar:medical-kit-broken',
  police_case_information: 'solar:shield-broken',
  bank_information: 'solar:card-broken',
  work_schedule: 'solar:clock-circle-broken',
  salary_structure: 'solar:dollar-broken',
};

const ACTION_BADGES = {
  create: { label: 'Added', variant: 'success' },
  update: { label: 'Changed', variant: 'info' },
  delete: { label: 'To be deleted', variant: 'danger' },
};

const isEmpty = (value) => value === null || value === undefined || value === '';

const changeTitle = (change) =>
  change.object_label ? `${change.label} - ${change.object_label}` : change.label;

/** Everything that was entered for a new employee, section by section. */
export const buildNewEmployeeSections = (changes = []) =>
  changes.map((change) => ({
    title: changeTitle(change),
    titleIcon: SECTION_ICONS[change.section],
    fields: change.fields.map((field) =>
      field.is_file
        ? {
            label: field.label,
            value: field.new_url,
            fileName: field.new_name,
            type: 'download',
            buttonLabel: field.new_name || 'Download',
            xl: 4,
            lg: 4,
            md: 6,
          }
        : { label: field.label, value: field.new, xl: 4, lg: 4, md: 6 }
    ),
  }));

const Value = ({ field, side }) => {
  const value = field[side];
  if (isEmpty(value)) return <span className="text-muted">Not set</span>;
  if (!field.is_file) return <span className="text-break">{value}</span>;
  const url = field[`${side}_url`];
  const name = side === 'new' ? field.new_name : undefined;
  return url ? (
    <DocumentDownloadButton fileUrl={url} fileName={name} label={name || 'Download'} />
  ) : (
    <span className="text-muted">No longer available</span>
  );
};

function ChangeTable({ change }) {
  const badge = ACTION_BADGES[change.action] || ACTION_BADGES.update;
  const showCurrent = change.action !== 'create';
  const showRequested = change.action !== 'delete';
  return (
    <Card className="mb-3 border shadow-sm">
      <CardHeader className="bg-transparent d-flex align-items-center justify-content-between gap-2 py-2">
        <span className="fw-semibold fs-14">{changeTitle(change)}</span>
        <AppBadge variant={badge.variant} size="sm">
          {badge.label}
        </AppBadge>
      </CardHeader>
      <CardBody className="p-0">
        <div className="table-responsive">
          <Table className="mb-0 align-middle fs-13">
            <thead className="bg-body-tertiary">
              <tr>
                <th style={{ width: '30%' }}>Field</th>
                {showCurrent && <th>Current</th>}
                {showRequested && <th>Requested</th>}
              </tr>
            </thead>
            <tbody>
              {change.fields.map((field) => (
                <tr key={field.name}>
                  <td className="text-muted">{field.label}</td>
                  {showCurrent && (
                    <td>
                      <Value field={field} side="old" />
                    </td>
                  )}
                  {showRequested && (
                    <td className="fw-semibold">
                      <Value field={field} side="new" />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      </CardBody>
    </Card>
  );
}

/**
 * What the request would put in the employee record: everything for a new employee,
 * current and requested values side by side for an update.
 */
export default function RequestedChanges({ record }) {
  const changes = record?.changes || [];
  return (
    <div className="mb-3" {...guideAnchor('onboarding-requests/detail.changes')}>
      {record?.request_type === 'New' ? (
        <DetailsGrid sections={buildNewEmployeeSections(changes)} record={record} />
      ) : (
        changes.map((change) => <ChangeTable key={change.index} change={change} />)
      )}
    </div>
  );
}
