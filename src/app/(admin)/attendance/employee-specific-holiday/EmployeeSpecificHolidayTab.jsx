'use client';

import React, { useState, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  useCrudList,
  useModal,
  CrudListPage,
  AppButton,
  showToast,
  applyServerErrors,
  guideAnchor,
} from '@/core';
import { EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG } from './config/module.config';
import { employeeSpecificHolidayApi } from './utils/employeeSpecificHolidayApi';
import { useEmployeeSpecificHolidayTableConfig } from './hooks/useEmployeeSpecificHolidayTableConfig';
import CreateEmployeeSpecificHolidayModal from './modals/CreateEmployeeSpecificHolidayModal';
import EditEmployeeSpecificHolidayModal from './modals/EditEmployeeSpecificHolidayModal';
import ViewEmployeeSpecificHolidayModal from './modals/ViewEmployeeSpecificHolidayModal';
import BulkUpdateEmployeeSpecificHolidayModal from './modals/BulkUpdateEmployeeSpecificHolidayModal';

const extractErrorMessage = (err, fallback) =>
  err?.response?.data?.detail ||
  err?.response?.data?.message ||
  err?.response?.data?.error ||
  err?.detail ||
  err?.message ||
  fallback;

/**
 * Employee Specific Holiday Tab Container (Archetype A embedded inside Holiday Hub).
 * Uses More Actions drawer (alwaysDrawer) for Audit History, Bulk Update, and Add Holiday.
 */
export function EmployeeSpecificHolidayTab({ isTab = true }) {
  const queryClient = useQueryClient();
  const crud = useCrudList(EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG, employeeSpecificHolidayApi);
  const { columns } = useEmployeeSpecificHolidayTableConfig();

  const createModal = useModal();
  const viewModal = useModal();
  const bulkModal = useModal();

  const [selectedRecord, setSelectedRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleOpenView = useCallback(
    (record) => {
      setSelectedRecord(record);
      viewModal.show();
    },
    [viewModal]
  );

  const handleCreateSubmit = useCallback(
    async (payload, formArg) => {
      setSubmitting(true);
      try {
        await employeeSpecificHolidayApi.create(payload);
        showToast('Employee specific holiday created successfully.', 'success');
        createModal.hide();
        queryClient.invalidateQueries({ queryKey: [EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG.queryKey] });
        crud.refetch();
      } catch (err) {
        const mapped =
          formArg && typeof formArg.setError === 'function'
            ? applyServerErrors(err, formArg.setError)
            : false;
        if (!mapped) {
          showToast(
            extractErrorMessage(err, 'Error creating employee specific holiday.'),
            'danger'
          );
        }
      } finally {
        setSubmitting(false);
      }
    },
    [createModal, crud, queryClient]
  );

  const handleBulkSubmit = useCallback(
    async (payload) => {
      setSubmitting(true);
      try {
        const res = await employeeSpecificHolidayApi.bulkUpdate(payload);
        const successCount = res?.successful || 0;
        const failedCount = res?.failed || 0;
        showToast(
          `Bulk update completed: ${successCount} successful, ${failedCount} failed`,
          failedCount === 0 ? 'success' : 'warning'
        );
        bulkModal.hide();
        queryClient.invalidateQueries({ queryKey: [EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG.queryKey] });
        crud.refetch();
      } catch (err) {
        showToast(extractErrorMessage(err, 'Error performing bulk update.'), 'danger');
      } finally {
        setSubmitting(false);
      }
    },
    [bulkModal, crud, queryClient]
  );

  const drawerActions = (
    <>
      {crud.can?.update && Boolean(crud.company) && (
        <AppButton
          {...guideAnchor('holiday.employee.filters.bulk')}
          variant="soft-primary"
          size="sm"
          icon="solar:users-group-two-rounded-broken"
          onClick={bulkModal.show}
        >
          Bulk Update
        </AppButton>
      )}
      {crud.can?.create && Boolean(crud.company) && (
        <AppButton
          {...guideAnchor('holiday.employee.filters.add')}
          variant="primary"
          size="sm"
          icon="solar:add-circle-broken"
          onClick={createModal.show}
        >
          Add Holiday
        </AppButton>
      )}
    </>
  );

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      title={isTab ? false : undefined}
      viewportLocked={!isTab}
      isNavigation={false}
      alwaysDrawer={true}
      canCreate={false}
      extraActions={drawerActions}
      onView={handleOpenView}
      onRowClick={handleOpenView}
      EditModal={EditEmployeeSpecificHolidayModal}
    >
      <CreateEmployeeSpecificHolidayModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreateSubmit}
        submitting={submitting}
      />

      <ViewEmployeeSpecificHolidayModal
        show={viewModal.open}
        onHide={() => {
          viewModal.hide();
          setSelectedRecord(null);
        }}
        record={selectedRecord}
      />

      <BulkUpdateEmployeeSpecificHolidayModal
        show={bulkModal.open}
        onHide={bulkModal.hide}
        onSubmit={handleBulkSubmit}
        submitting={submitting}
      />
    </CrudListPage>
  );
}

export default EmployeeSpecificHolidayTab;
