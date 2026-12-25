import React from 'react';
import { formatDate, formatTime, StatusBadge } from '@/core';
import { EMPLOYEE_REGULARIZATION_CONFIG } from './module.config';

// ─── Single Source of Truth for Details Actions ───
export const EMPLOYEE_REGULARIZATION_DETAILS_ACTIONS =
  EMPLOYEE_REGULARIZATION_CONFIG.detailsActions;

const hasApprovalDetails = (record) => {
  const apr = record?.approval_details || {};
  return Boolean(apr.reviewed_by || apr.reviewer_comments || apr.approved_requested_status);
};

export const employeeRegularizationDetailConfig = {
  guideId: 'attendance-regularization/detail',
  editGuideId: 'attendance-regularization/detail.review',
  title: (record) =>
    record?.employee_details?.employee_full_name || 'Regularization Request',
  subtitle: (record) => {
    if (!record) return '';
    const emp = record?.employee_details || {};
    const reg = record?.regularization_details || {};
    const att = record?.attendance_details || {};
    return `Employee ID: ${emp.employee_id || '—'} | Date: ${formatDate(reg.date || att.date, '—')}`;
  },
  status: (record) => record?.regularization_details?.status || record?.status,
  actions: EMPLOYEE_REGULARIZATION_DETAILS_ACTIONS,

  stats: [
    {
      label: 'Attendance Date',
      icon: 'solar:calendar-date-broken',
      value: (record) =>
        formatDate(record?.regularization_details?.date || record?.attendance_details?.date, '—'),
      variant: 'primary',
    },
    {
      label: 'Current Status',
      icon: 'solar:clock-circle-broken',
      render: (record) =>
        record?.attendance_details?.status ? (
          <StatusBadge value={record.attendance_details.status} />
        ) : (
          '—'
        ),
      variant: 'info',
    },
    {
      label: 'Requested Status',
      icon: 'solar:pen-new-square-broken',
      render: (record) =>
        record?.regularization_details?.requested_status ? (
          <StatusBadge value={record.regularization_details.requested_status} />
        ) : (
          '—'
        ),
      variant: 'warning',
    },
    {
      label: 'Approval Status',
      icon: 'solar:shield-check-broken',
      render: (record) =>
        record?.regularization_details?.status ? (
          <StatusBadge value={record.regularization_details.status} />
        ) : (
          '—'
        ),
      variant: 'success',
    },
  ],

  sections: [
    {
      title: 'Employee & Current Attendance',
      icon: 'solar:user-id-broken',
      guideAnchor: 'attendance-regularization/detail.employee_attendance',
      fields: [
        { label: 'Employee Name', key: 'employee_details.employee_full_name' },
        { label: 'Employee ID', key: 'employee_details.employee_id', fontMonospace: true },
        { label: 'Designation', key: 'employee_details.employee_designation' },
        { label: 'Department', key: 'employee_details.employee_department' },
        {
          label: 'Attendance Date',
          key: 'attendance_details.date',
          render: (val) => formatDate(val, '—'),
        },
        {
          label: 'Current Status',
          key: 'attendance_details.status',
          type: 'status',
        },
        {
          label: 'Current Check-in',
          key: 'attendance_details.check_in_time',
          render: (val) => (val ? formatTime(val) : '—'),
        },
        {
          label: 'Current Check-out',
          key: 'attendance_details.check_out_time',
          render: (val) => (val ? formatTime(val) : '—'),
        },
        { label: 'Check-in Location', key: 'attendance_details.check_in_location' },
        { label: 'Check-out Location', key: 'attendance_details.check_out_location' },
      ],
    },
    {
      title: 'Requested Changes',
      icon: 'solar:pen-new-square-broken',
      guideAnchor: 'attendance-regularization/detail.requested_changes',
      fields: [
        {
          label: 'Requested Date',
          key: 'regularization_details.date',
          render: (val) => formatDate(val, '—'),
        },
        {
          label: 'Approval Status',
          key: 'regularization_details.status',
          type: 'status',
        },
        {
          label: 'Requested Status',
          key: 'regularization_details.requested_status',
          type: 'status',
        },
        {
          label: 'Requested Leave Type',
          key: 'regularization_details.requested_leave_type.leave_type',
          hidden: (record) => record?.regularization_details?.requested_status !== 'on_leave',
        },
        {
          label: 'Requested Check-in',
          key: 'regularization_details.requested_check_in_time',
          hidden: (record) => record?.regularization_details?.requested_status === 'on_leave',
          render: (val) => (val ? formatTime(val) : '—'),
        },
        {
          label: 'Requested Check-out',
          key: 'regularization_details.requested_check_out_time',
          hidden: (record) => record?.regularization_details?.requested_status === 'on_leave',
          render: (val) => (val ? formatTime(val) : '—'),
        },
        {
          label: 'Created At',
          key: 'regularization_details.created_at',
          render: (val) => (val ? formatDate(val, '—', true) : '—'),
        },
        {
          label: 'Updated At',
          key: 'regularization_details.updated_at',
          render: (val) => (val ? formatDate(val, '—', true) : '—'),
        },
        {
          label: 'Reason',
          key: 'regularization_details.reason',
          type: 'textBlock',
          col: 12,
        },
      ],
    },
    {
      title: 'Approval & Review Details',
      icon: 'solar:shield-check-broken',
      guideAnchor: 'attendance-regularization/detail.approval',
      hidden: (record) => !hasApprovalDetails(record),
      fields: [
        {
          label: 'Approved Status',
          key: 'approval_details.approved_requested_status',
          type: 'status',
          xl: 4,
          lg: 4,
          md: 6,
          sm: 12,
        },
        {
          label: 'Approved Leave Type',
          key: 'approval_details.approved_leave_type',
          hidden: (record) => record?.approval_details?.approved_requested_status !== 'on_leave',
          render: (_, record) => {
            const apr = record?.approval_details || {};
            return (
              apr.approved_leave_type?.leave_type ||
              (typeof apr.leave_type === 'object' ? apr.leave_type?.leave_type : null) ||
              apr.leave_type_name ||
              '—'
            );
          },
          xl: 4,
          lg: 4,
          md: 6,
          sm: 12,
        },
        {
          label: 'Approved Check-in',
          key: 'approval_details.approved_check_in_time',
          hidden: (record) => record?.approval_details?.approved_requested_status === 'on_leave',
          render: (val) => (val ? formatTime(val) : '—'),
          xl: 4,
          lg: 4,
          md: 6,
          sm: 12,
        },
        {
          label: 'Approved Check-out',
          key: 'approval_details.approved_check_out_time',
          hidden: (record) => record?.approval_details?.approved_requested_status === 'on_leave',
          render: (val) => (val ? formatTime(val) : '—'),
          xl: 4,
          lg: 4,
          md: 6,
          sm: 12,
        },
        {
          label: 'Reviewed By',
          key: 'approval_details.reviewed_by',
          xl: 4,
          lg: 4,
          md: 6,
          sm: 12,
        },
        {
          label: 'Reviewed At',
          key: 'approval_details.reviewed_at',
          render: (val) => (val ? formatDate(val, '—', true) : '—'),
          xl: 4,
          lg: 4,
          md: 6,
          sm: 12,
        },
        {
          label: 'Reviewer Comments',
          key: 'approval_details.reviewer_comments',
          type: 'textBlock',
          col: 12,
        },
      ],
    },
  ],
};

export default employeeRegularizationDetailConfig;
