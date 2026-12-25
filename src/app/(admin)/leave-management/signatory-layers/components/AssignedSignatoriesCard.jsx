'use client';

import React from 'react';
import { CrudSubTable, guideAnchor } from '@/core';
import { useAssignedSignatoriesTableConfig } from '../hooks/useAssignedSignatoriesTableConfig';

/**
 * AssignedSignatoriesCard
 * Renders the assigned signatories sub-table for the Signatory Layer details view.
 *
 * @param {object} props
 * @param {object} props.record - Full signatory layer record
 */
export const AssignedSignatoriesCard = ({ record }) => {
  const signatories = Array.isArray(record?.signatories) ? record.signatories : [];
  const { columns } = useAssignedSignatoriesTableConfig();

  return (
    <div {...guideAnchor('leave-signatory-layers/detail.signatories')}>
      <CrudSubTable
        tableKey="assigned_signatories"
        title="Assigned Signatories"
        titleIcon="solar:users-group-rounded-broken"
        data={signatories}
        rowKey="employee_id"
        columns={columns}
        showIndex={true}
        searchable={signatories.length > 5}
        searchPlaceholder="Search signatory name, ID, or department..."
        searchKeys={['name', 'employee_id', 'designation', 'department', 'working_location']}
        pagination={signatories.length > 10}
        defaultPageSize={10}
        syncUrl={false}
        colProps={false}
        emptyIcon="solar:user-cross-broken"
        emptyText="No signatories assigned to this layer."
      />
    </div>
  );
};

export default AssignedSignatoriesCard;
