'use client';

import React from 'react';
import { Alert } from 'react-bootstrap';
import { useSearchParams } from 'next/navigation';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { CrudDetailsPage, CrudSubTable } from '@/core';
import { WORKSHIFTS_CONFIG } from '../config/module.config';
import { workShiftDetailConfig } from '../config/detail.config';
import { workShiftApi } from '../utils/workShiftApi';
import { useAssignedEmployeesTableConfig } from '../hooks/useAssignedEmployeesTableConfig';
import EditWorkShiftModal from '../modals/EditWorkShiftModal';

function AssignedEmployeesSubTable({ workShiftId }) {
  const searchParams = useSearchParams();
  const page = parseInt(searchParams?.get('employees_page') || '1', 10) || 1;
  const pageSize = parseInt(searchParams?.get('employees_page_size') || '10', 10) || 10;
  const search = searchParams?.get('employees_search') || '';

  const { columns } = useAssignedEmployeesTableConfig();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: [WORKSHIFTS_CONFIG.queryKey, 'employees', workShiftId, page, pageSize, search],
    queryFn: () =>
      workShiftApi.fetchEmployees({
        workShiftId,
        page,
        page_size: pageSize,
        search,
      }),
    enabled: Boolean(workShiftId),
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });

  const employees = data?.results || (Array.isArray(data) ? data : []);
  const totalCount = data?.count ?? employees.length;

  return (
    <>
      {isError && (
        <Alert variant="danger" className="mb-3 py-2 fs-13">
          {error?.message || 'Failed to load assigned employees for this work shift.'}
        </Alert>
      )}
      <CrudSubTable
        tableKey="employees"
        guideId="workshifts/detail.employees"
        title="Assigned Employees"
        titleIcon="solar:users-group-two-rounded-broken"
        data={employees}
        totalCount={totalCount}
        columns={columns}
        rowKey="employee_id"
        loading={isLoading}
        searchable={true}
        searchPlaceholder="Search employees..."
        pagination={true}
        defaultPageSize={10}
        serverPagination={true}
        emptyText="No employees currently assigned to this work shift."
      />
    </>
  );
}

/**
 * Work Shift Details Page Container (Archetype A).
 * Powered declaratively by CrudDetailsPage and namespaced CrudSubTable.
 */
export default function WorkShiftDetailsPage() {
  return (
    <CrudDetailsPage
      config={WORKSHIFTS_CONFIG}
      detailConfig={workShiftDetailConfig}
      api={workShiftApi}
      EditModal={EditWorkShiftModal}
      afterSections={({ record }) =>
        record?.id ? <AssignedEmployeesSubTable workShiftId={record.id} /> : null
      }
    />
  );
}
