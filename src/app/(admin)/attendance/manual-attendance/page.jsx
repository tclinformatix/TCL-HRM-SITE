'use client';

import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  useCrudList,
  useModal,
  useUrlFilter,
  CrudListPage,
  showToast,
  applyServerErrors,
} from '@/core';
import { todayDhaka } from '@/utils/dhakaDate';

import { MANUAL_ATTENDANCE_CONFIG } from './config/module.config';
import {
  manualAttendanceApi,
  manualAttendanceBulkApi,
  formatManualAttendanceError,
} from './utils/manualAttendanceApi';
import { useManualAttendanceTableConfig } from './hooks/useManualAttendanceTableConfig';
import { useManualAttendanceInlineEdit } from './hooks/useManualAttendanceInlineEdit';
import CreateManualAttendanceModal from './modals/CreateManualAttendanceModal';
import BulkAttendanceResultModal from './modals/BulkAttendanceResultModal';

/**
 * Manual Attendance Page (Archetype A — Inline Editable Attendance Grid).
 * Powered declaratively by useCrudList + CrudListPage with inline row editing,
 * Bulk Update modal, and the global Enterprise Bulk Upload engine (Excel / CSV / JSON).
 */
export default function ManualAttendancePage() {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();
  const queryClient = useQueryClient();

  const crud = useCrudList(MANUAL_ATTENDANCE_CONFIG, manualAttendanceApi);
  const { can, company } = crud;

  // Client-side search across the current page's employee rows
  const [localSearch, setLocalSearch] = useState('');

  // Ensure mandatory `date` filter always defaults to today (Dhaka time)
  useEffect(() => {
    if (!searchParams?.get('date')) {
      patchUrl({ date: todayDhaka() });
    }
  }, [searchParams, patchUrl]);

  // Preserve mandatory date on filter removal & reset atomically in a single URL replace
  const handleFilterChangeWithDate = useCallback(
    (key, value) => {
      if (key === 'date' && !value) {
        crud.handleFilterChange('date', todayDhaka());
        return;
      }
      crud.handleFilterChange(key, value);
    },
    [crud]
  );

  const handleResetFiltersWithDate = useCallback(() => {
    setLocalSearch('');
    crud.handleResetFilters({ date: todayDhaka() });
  }, [crud]);

  const effectiveActiveFilterCount = useMemo(() => {
    const fv = crud.filterValues || {};
    const today = todayDhaka();
    const nonDefaultFilters = Object.entries(fv).filter(([k, v]) => {
      if (v === undefined || v === null || v === '') return false;
      if (k === 'date' && v === today) return false;
      return true;
    }).length;
    return nonDefaultFilters + (localSearch.trim() ? 1 : 0);
  }, [crud.filterValues, localSearch]);

  const wrappedCrud = useMemo(
    () => ({
      ...crud,
      activeFilterCount: effectiveActiveFilterCount,
      handleFilterChange: handleFilterChangeWithDate,
      handleResetFilters: handleResetFiltersWithDate,
      filterProps: {
        ...crud.filterProps,
        filterValues: {
          ...crud.filterProps.filterValues,
          date: crud.filterProps.filterValues?.date || todayDhaka(),
        },
        onFilterChange: handleFilterChangeWithDate,
        onResetFilters: handleResetFiltersWithDate,
      },
    }),
    [crud, effectiveActiveFilterCount, handleFilterChangeWithDate, handleResetFiltersWithDate]
  );

  const filteredRecords = useMemo(() => {
    const rows = crud.records || [];
    if (!localSearch.trim()) return rows;
    const term = localSearch.toLowerCase().trim();
    return rows.filter(
      (item) =>
        item.employee_name?.toLowerCase().includes(term) ||
        item.employee_id?.toString().toLowerCase().includes(term)
    );
  }, [crud.records, localSearch]);

  // Inline row editing state & handlers
  const inline = useManualAttendanceInlineEdit({ crud });
  const { columns } = useManualAttendanceTableConfig({
    companyId: company,
    editingId: inline.editingId,
    setEditingId: inline.setEditingId,
    editingData: inline.editingData,
    setEditingData: inline.setEditingData,
    leaveTypes: inline.leaveTypes,
    statusOptions: inline.statusOptions,
  });

  // Bulk Update modal + summary modal state
  const bulkUpdateModal = useModal();
  const [bulkSubmitting, setBulkSubmitting] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);

  const handleBulkUpdateSubmit = async (payload, formArg) => {
    setBulkSubmitting(true);
    try {
      const res = await manualAttendanceApi.bulkUpdate(payload);
      const { summary = {} } = res || {};
      const errorsCount = summary.errors_count || 0;
      const totalSuccessful = (summary.total_created || 0) + (summary.total_updated || 0);

      if (errorsCount > 0) {
        setBulkResult(res);
        showToast(
          totalSuccessful > 0
            ? `Bulk Attendance: ${totalSuccessful} successfully processed, ${errorsCount} failed`
            : 'Failed to process bulk attendance records',
          totalSuccessful > 0 ? 'warning' : 'danger'
        );
      } else {
        showToast('All bulk attendance records processed successfully', 'success');
      }

      bulkUpdateModal.hide();
      queryClient.invalidateQueries({ queryKey: [MANUAL_ATTENDANCE_CONFIG.queryKey] });
      crud.refetch();
    } catch (err) {
      const mapped =
        formArg && typeof formArg.setError === 'function'
          ? applyServerErrors(err, formArg.setError)
          : false;
      if (!mapped) {
        showToast(
          formatManualAttendanceError(err, 'Failed to bulk update attendance records'),
          'danger'
        );
      }
    } finally {
      setBulkSubmitting(false);
    }
  };

  // Global Enterprise Bulk Upload + module-specific Bulk Update inside BulkActionsDropdown
  const bulkUploadConfig = useMemo(
    () => ({
      api: manualAttendanceBulkApi,
      title: 'Bulk Upload Attendance',
      historyTitle: 'Attendance Bulk Upload History',
      label: 'Bulk Actions',
      variant: 'primary',
      guideId: 'manual-attendance.filters.bulk',
      uploadGuideId: 'manual-attendance.filters.bulk-upload',
      inDrawer: true,
      extraItems: [
        {
          label: 'Bulk Update',
          guideId: 'manual-attendance.filters.bulk-update',
          subtitle: 'Modify existing attendance records',
          icon: 'solar:refresh-square-broken',
          iconVariant: 'primary',
          onClick: bulkUpdateModal.show,
          visible: Boolean(can.update),
          disabled: !company,
          disabledReason: 'Please select a company first',
        },
      ],
    }),
    [bulkUpdateModal.show, can.update, company]
  );

  return (
    <CrudListPage
      crud={wrappedCrud}
      columns={columns}
      actions={inline.rowActions}
      isNavigation={false}
      onRowClick={inline.startEditingRow}
      bulkUpload={bulkUploadConfig}
      tableProps={{
        data: filteredRecords,
        searchText: localSearch,
        onSearchChange: setLocalSearch,
      }}
    >
      <CreateManualAttendanceModal
        show={bulkUpdateModal.open}
        onHide={bulkUpdateModal.hide}
        onSubmit={handleBulkUpdateSubmit}
        submitting={bulkSubmitting}
      />

      <BulkAttendanceResultModal
        show={Boolean(bulkResult)}
        onHide={() => setBulkResult(null)}
        result={bulkResult}
      />
    </CrudListPage>
  );
}
