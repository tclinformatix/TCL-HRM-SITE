'use client';

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { showToast, parseDropdownOptions } from '@/core';
import { manualAttendanceApi, formatManualAttendanceError } from '../utils/manualAttendanceApi';
import {
  NO_TIME_STATUSES,
  DEFAULT_STATUS_OPTIONS,
  parseTimeHHmm,
  bumpCheckOutIfSameAsCheckIn,
  buildInlineCreatePayload,
  buildInlineUpdatePayload,
  isInlineEditDirty,
} from '../config/form.config';

const INITIAL_EDIT_DATA = {
  status: 'present',
  check_in_time: '',
  check_out_time: '',
  check_in_location: '',
  check_out_location: '',
  manually_attendance_notes: '',
  leave_id: '',
};

/**
 * Encapsulates inline row-editing state, validation, optimistic cache patching,
 * workshift/leave dropdown lookups, and dynamic row action descriptors for Manual Attendance.
 */
export function useManualAttendanceInlineEdit({ crud }) {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState(null);
  const [editingData, setEditingData] = useState(INITIAL_EDIT_DATA);
  const [submittingInline, setSubmittingInline] = useState(false);
  const editSessionRef = useRef(0);
  const savingSessionRef = useRef(0);

  const setEditingIdSafe = useCallback((nextId) => {
    editSessionRef.current += 1;
    setEditingId(nextId);
  }, []);

  const company = crud?.company;
  const activeDate = crud?.filterValues?.date;
  const currentPage = crud?.pagination?.currentPage;
  const can = crud?.can || {};
  const queryKey = crud?.config?.queryKey;

  // Cancel any active inline row edit if company, date, or page changes
  useEffect(() => {
    editSessionRef.current += 1;
    setEditingId(null);
  }, [company, activeDate, currentPage]);

  useEffect(
    () => () => {
      editSessionRef.current += 1;
      savingSessionRef.current += 1;
    },
    []
  );

  // Cached static status options from /utils/?static=true
  const { data: staticUtils } = useQuery({
    queryKey: ['utils', 'manual-attendance', 'static'],
    queryFn: () => manualAttendanceApi.getUtils({ static: 'true' }),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const statusOptions = useMemo(() => {
    const parsed = parseDropdownOptions(staticUtils, {
      responseKey: 'status',
      valueKey: 'id',
      labelKey: 'name',
    });
    return parsed.length > 0 ? parsed : DEFAULT_STATUS_OPTIONS;
  }, [staticUtils]);

  // Cached leave types for company when editing an On Leave row
  const { data: leaveUtils } = useQuery({
    queryKey: ['utils', 'manual-attendance', 'leave', company],
    queryFn: () => manualAttendanceApi.getUtils({ company_id: company, leave: 'true' }),
    enabled: Boolean(company && editingId && editingData.status === 'on_leave'),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const leaveTypes = useMemo(() => {
    const results = leaveUtils?.leave?.results || [];
    return results.map((policy) => ({
      value: policy.id,
      label: policy.leave_type || '',
    }));
  }, [leaveUtils]);

  const startEditingRow = useCallback(
    (record) => {
      if (!record || record.id === editingId || record.is_locked) return;
      const userCanEdit = record.existing_record ? Boolean(can?.update) : Boolean(can?.create);
      if (!userCanEdit) return;

      const currentStatus = record.status || 'present';
      const isNoTime = NO_TIME_STATUSES.includes(currentStatus);
      const parsedIn = parseTimeHHmm(record.check_in_time);
      const parsedOut = bumpCheckOutIfSameAsCheckIn(parsedIn, parseTimeHHmm(record.check_out_time));

      editSessionRef.current += 1;
      setEditingId(record.id);
      setEditingData({
        status: currentStatus,
        check_in_time: isNoTime ? '' : parsedIn,
        check_out_time: isNoTime ? '' : parsedOut,
        check_in_location: record.check_in_location || (isNoTime ? '' : 'Manual Entry'),
        check_out_location: record.check_out_location || (isNoTime ? '' : 'Manual Entry'),
        manually_attendance_notes: record.manually_attendance_notes || '',
        leave_id: record.original_leave_id || record.leave_id || '',
      });
    },
    [editingId, can?.update, can?.create]
  );

  const cancelEditing = useCallback(() => {
    editSessionRef.current += 1;
    setEditingId(null);
  }, []);

  const applyOptimisticRowPatch = useCallback(
    (record, nextData, createdId = null) => {
      if (!queryKey) return;
      queryClient.setQueriesData({ queryKey: [queryKey, 'list'] }, (prev) => {
        if (!prev || !Array.isArray(prev.results)) return prev;
        return {
          ...prev,
          results: prev.results.map((item) =>
            item.employee_id === record.employee_id && item.date === record.date
              ? {
                  ...item,
                  id: createdId || item.id,
                  status: nextData.status,
                  check_in_time: nextData.check_in_time,
                  check_out_time: nextData.check_out_time,
                  check_in_location: nextData.check_in_location || '',
                  check_out_location: nextData.check_out_location || '',
                  manually_attendance_notes: nextData.manually_attendance_notes || '',
                  existing_record: true,
                  leave_id: nextData.leave_id || null,
                  original_leave_id: nextData.leave_id || null,
                }
              : item
          ),
        };
      });
    },
    [queryClient, queryKey]
  );

  const handleSaveInline = useCallback(
    async (record) => {
      if (!editingData.manually_attendance_notes || !editingData.manually_attendance_notes.trim()) {
        showToast('Remarks/Notes are required', 'danger');
        return;
      }

      const isTimeFieldsRequired = !NO_TIME_STATUSES.includes(editingData.status);
      if (editingData.status === 'on_leave' && !editingData.leave_id) {
        showToast('Please select a leave type', 'danger');
        return;
      }
      if (isTimeFieldsRequired && (!editingData.check_in_time || !editingData.check_out_time)) {
        showToast('Please select both check in and check out times', 'danger');
        return;
      }
      if (isTimeFieldsRequired && editingData.check_out_time <= editingData.check_in_time) {
        showToast('Check-out time must be after check-in time', 'danger');
        return;
      }

      const editSession = editSessionRef.current;
      const saveSession = ++savingSessionRef.current;
      const savedData = { ...editingData };

      setSubmittingInline(true);
      try {
        let createdId = null;
        if (!record.existing_record) {
          const payload = buildInlineCreatePayload(savedData, record, company);
          const res = await manualAttendanceApi.create(payload);
          createdId = res?.id || res?.data?.id || null;
          showToast(res?.message || 'Attendance record created successfully', 'success');
        } else {
          const payload = buildInlineUpdatePayload(savedData, record);
          const res = await manualAttendanceApi.update(payload);
          showToast(res?.message || 'Attendance record updated successfully', 'success');
        }

        if (editSessionRef.current === editSession) {
          setEditingId(null);
        }
        applyOptimisticRowPatch(record, savedData, createdId);
        if (queryKey) {
          queryClient.invalidateQueries({ queryKey: [queryKey] });
        }
        crud?.refetch?.();
      } catch (err) {
        const fallback = record.existing_record
          ? 'Failed to update attendance record'
          : 'Failed to create attendance record';
        showToast(formatManualAttendanceError(err, fallback), 'danger');
      } finally {
        if (savingSessionRef.current === saveSession) {
          setSubmittingInline(false);
        }
      }
    },
    [editingData, company, applyOptimisticRowPatch, queryKey, queryClient, crud]
  );

  const rowActions = useMemo(
    () => [
      {
        key: 'save',
        inline: true,
        title: 'Save Changes',
        label: 'Save',
        icon: 'solar:diskette-broken',
        variant: 'soft-success',
        visible: true,
        visibleWhen: (record) => record.id === editingId,
        loading: () => submittingInline,
        onClick: handleSaveInline,
        disabled: (record) => {
          if (submittingInline) return true;
          if (!editingData.manually_attendance_notes?.trim()) return true;
          return !isInlineEditDirty(editingData, record);
        },
      },
      {
        key: 'cancel',
        inline: true,
        title: 'Cancel',
        label: 'Cancel',
        icon: 'solar:close-circle-broken',
        variant: 'soft-secondary',
        visible: true,
        visibleWhen: (record) => record.id === editingId,
        onClick: cancelEditing,
      },
      {
        key: 'edit',
        title: 'Edit Attendance',
        visibleWhen: (record) => record.id !== editingId && !record.is_locked,
        visible: (record) => (record?.existing_record ? Boolean(can?.update) : Boolean(can?.create)),
        onClick: startEditingRow,
      },
      {
        key: 'history',
        title: 'History',
        onClick: crud?.recordActions?.recordHistoryModal?.show,
        visible: (record) => Boolean(record?.existing_record) && Boolean(can?.auditView),
        visibleWhen: (record) => record.id !== editingId,
      },
    ],
    [
      editingId,
      submittingInline,
      editingData,
      handleSaveInline,
      cancelEditing,
      startEditingRow,
      can?.update,
      can?.create,
      can?.auditView,
      crud?.recordActions?.recordHistoryModal?.show,
    ]
  );

  return {
    editingId,
    setEditingId: setEditingIdSafe,
    editingData,
    setEditingData,
    submittingInline,
    statusOptions,
    leaveTypes,
    startEditingRow,
    cancelEditing,
    handleSaveInline,
    rowActions,
  };
}

export default useManualAttendanceInlineEdit;
