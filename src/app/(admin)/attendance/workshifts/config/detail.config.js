import React from 'react';
import { AppBadge, formatTime } from '@/core';
import { WORKSHIFTS_CONFIG } from './module.config';

/**
 * Single Source of Truth for Details Actions.
 */
export const WORKSHIFTS_DETAILS_ACTIONS = WORKSHIFTS_CONFIG.detailsActions;

const formatShiftWindow = (record) => {
  if (!record?.start_time && !record?.end_time) return '—';
  const start = record?.start_time ? formatTime(record.start_time) : '—';
  const end = record?.end_time ? formatTime(record.end_time) : '—';
  return `${start} – ${end}`;
};

export const formatNamedRelation = (primaryList, fallbackList) => {
  const source = Array.isArray(primaryList) && primaryList.length > 0 ? primaryList : fallbackList;
  if (!Array.isArray(source) || source.length === 0) return '—';
  const names = source
    .map((item) => (typeof item === 'object' && item !== null ? item.name || item.title : null))
    .filter(Boolean);
  return names.length > 0 ? names.join(', ') : '—';
};

/**
 * Detail View Configuration: Work Shifts
 * Governs header metadata, summary KPI tiles, details actions, and specification sections.
 */
export const workShiftDetailConfig = {
  guideId: 'workshifts/detail',
  title: (record) => record?.name,
  subtitle: (record) => {
    const windowText = formatShiftWindow(record);
    return windowText !== '—' ? `Shift Window: ${windowText}` : '';
  },
  actions: WORKSHIFTS_DETAILS_ACTIONS,

  stats: [
    {
      label: 'Shift Window',
      icon: 'solar:clock-circle-broken',
      value: (record) => formatShiftWindow(record),
      variant: 'primary',
    },
    {
      label: 'Break Duration',
      icon: 'solar:cup-hot-broken',
      value: (record) => `${record?.break_duration_minutes ?? 0} mins`,
      variant: 'info',
    },
    {
      label: 'Grace Period',
      icon: 'solar:alarm-broken',
      value: (record) => `${record?.grace_period_minutes ?? 0} mins`,
      variant: 'warning',
    },
    {
      label: 'Repeat Late Schedule',
      icon: 'solar:repeat-broken',
      value: (record) => `${record?.repeat_late_schedule ?? 0} times`,
      variant: 'secondary',
    },
  ],

  sections: [
    {
      title: 'Work Shift Specifications',
      guideAnchor: 'workshifts/detail.specs',
      icon: 'solar:clock-circle-broken',
      fields: [
        {
          label: 'Shift Name',
          key: 'name',
          col: 3,
        },
        {
          label: 'Time Window',
          key: 'time_window',
          value: (record) => formatShiftWindow(record),
          col: 3,
        },
        {
          label: 'Company',
          key: 'company_details',
          value: (record) => formatNamedRelation(record?.company_details, record?.company),
          col: 3,
        },
        {
          label: 'Location',
          key: 'location_details',
          value: (record) => formatNamedRelation(record?.location_details, record?.location),
          col: 3,
        },
        {
          label: 'Department',
          key: 'department_details',
          value: (record) => formatNamedRelation(record?.department_details, record?.department),
          col: 3,
        },
        {
          label: 'Break Duration',
          key: 'break_duration_minutes',
          fontMonospace: true,
          render: (val) => `${val ?? 0} minutes`,
          col: 3,
        },
        {
          label: 'Grace Period',
          key: 'grace_period_minutes',
          fontMonospace: true,
          render: (val) => `${val ?? 0} minutes`,
          col: 3,
        },
        {
          label: 'Flexible Hours',
          key: 'flexible_hours',
          render: (val) => (
            <AppBadge variant={val ? 'success' : 'secondary'} size="sm">
              {val ? 'Yes' : 'No'}
            </AppBadge>
          ),
          col: 3,
        },
        {
          label: 'Night Shift',
          key: 'is_night_shift',
          render: (val) => (
            <AppBadge variant={val ? 'danger' : 'secondary'} size="sm">
              {val ? 'Yes' : 'No'}
            </AppBadge>
          ),
          col: 3,
        },
        {
          label: 'Repeat Late Schedule',
          key: 'repeat_late_schedule',
          fontMonospace: true,
          render: (val) => `${val ?? 0} times`,
          col: 3,
        },
        {
          label: '24 Hour Shift',
          key: 'is_24_hour_shift',
          render: (val) => (
            <AppBadge variant={val ? 'info' : 'secondary'} size="sm">
              {val ? 'Yes' : 'No'}
            </AppBadge>
          ),
          col: 3,
        },
      ],
    },
  ],
};

export default workShiftDetailConfig;
