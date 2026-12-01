'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import { AppBadge } from '@/core';
import SettingsCard from './SettingsCard';
import LocationPunchWindows from './LocationPunchWindows';
import { formatPunchLimit } from './PunchWindowFields';

export default function AttendanceSettingsDashboard({
  settings = {},
  choices = {},
  companyId,
  can = {},
}) {
  const formatBoolean = (val) => (
    <AppBadge variant={val ? 'success' : 'secondary'} size="md">
      {val ? 'Enabled' : 'Disabled'}
    </AppBadge>
  );

  const formatTrackingMethods = (methods) => {
    if (!methods || methods.length === 0) return '—';
    return methods
      .map((m) => choices.tracking_methods?.[m.toLowerCase()] || m)
      .join(', ');
  };

  const formatWorkingDays = (days) => {
    if (!days || days.length === 0) return '—';
    return `${days.length} Days (${days
      .map((d) => choices.day_choices?.[d.toLowerCase()] || d)
      .join(', ')})`;
  };

  const getWeekStartLabel = (val) => {
    if (val === undefined || val === null) return '—';
    if (typeof val === 'number') {
      const days = Object.keys(choices.day_choices || {});
      const dayKey = days[val];
      return choices.day_choices?.[dayKey] || val;
    }
    return choices.day_choices?.[val.toLowerCase()] || val;
  };

  return (
    <Row className="g-4">
      <style
        dangerouslySetInnerHTML={{
          __html: `
            .card-settings {
              border: 1px solid var(--bs-border-color-translucent, rgba(0, 0, 0, 0.08)) !important;
              border-radius: 14px !important;
              box-shadow: 0 4px 20px -5px rgba(0, 0, 0, 0.05) !important;
              overflow: hidden;
              transition: all 0.25s ease;
            }
            .card-settings:hover {
              transform: translateY(-2px);
              box-shadow: 0 8px 25px -8px rgba(0, 0, 0, 0.1) !important;
            }
            .card-header-custom {
              border-bottom: 1px solid var(--bs-border-color-translucent, rgba(0, 0, 0, 0.08)) !important;
              background: transparent !important;
            }
            .setting-row {
              display: flex;
              align-items: flex-start;
              justify-content: space-between;
              flex-wrap: wrap;
              gap: 0.35rem 1rem;
              padding: 11px 16px;
              border-bottom: 1px solid var(--bs-border-color-translucent, rgba(0, 0, 0, 0.04));
              transition: background-color 0.15s ease;
            }
            .setting-row-label {
              flex: 0 1 auto;
              min-width: 0;
            }
            .setting-row-value {
              flex: 1 1 auto;
              text-align: right;
              min-width: 0;
              overflow-wrap: break-word;
            }
            @media (max-width: 575.98px) {
              .setting-row {
                padding: 10px 14px;
              }
            }
            .setting-row:last-child {
              border-bottom: none;
            }
            .setting-row:hover {
              background-color: var(--bs-tertiary-bg, rgba(96, 75, 235, 0.04));
            }
          `,
        }}
      />

      <Col lg={4} md={6}>
        <SettingsCard
          guideId="attendance-settings.card.general"
          title="General & Shifts"
          icon="solar:calendar-broken"
          variant="primary"
          items={[
            {
              icon: 'solar:clock-circle-broken',
              label: 'Standard Work Hours',
              value: `${settings?.standard_work_hours || '8.00'} hrs`,
            },
            {
              icon: 'solar:calendar-date-broken',
              label: 'Week Start Date',
              value: getWeekStartLabel(settings?.week_start_date),
            },
            {
              icon: 'solar:calendar-mark-broken',
              label: 'Working Days',
              value: formatWorkingDays(settings?.working_days),
            },
          ]}
        />
      </Col>

      <Col lg={4} md={6}>
        <SettingsCard
          guideId="attendance-settings.card.tracking"
          title="Tracking & Access"
          icon="solar:scanner-broken"
          variant="success"
          items={[
            {
              icon: 'solar:map-point-broken',
              label: 'Geolocation Required',
              value: formatBoolean(settings?.geolocation_required),
            },
            {
              icon: 'solar:shield-warning-broken',
              label: 'Strict Attendance',
              value: formatBoolean(settings?.strict_attendance),
            },
            {
              icon: 'solar:fingerprint-broken',
              label: 'Tracking Methods',
              value: formatTrackingMethods(settings?.tracking_methods),
            },
          ]}
        />
      </Col>

      <Col lg={4} md={6}>
        <SettingsCard
          guideId="attendance-settings.card.rules"
          title="Rules & Control"
          icon="solar:lock-keyhole-broken"
          variant="danger"
          items={[
            {
              icon: 'solar:stopwatch-broken',
              label: 'Overtime Enabled',
              value: formatBoolean(settings?.overtime_enabled),
            },
            {
              icon: 'solar:lock-broken',
              label: 'Auto Lock Enabled',
              value: formatBoolean(settings?.auto_lock_enabled),
            },
            {
              icon: 'solar:calendar-broken',
              label: 'Lock Day of Month',
              value: settings?.auto_lock_enabled
                ? `Day ${settings?.lock_day_of_month || 5}`
                : 'Disabled',
              show: settings?.auto_lock_enabled,
            },
          ]}
        />
      </Col>

      <Col lg={4} md={6}>
        <SettingsCard
          guideId="attendance-settings.card.punch-window"
          title="Punch Window"
          icon="ri:fingerprint-2-line"
          variant="warning"
          items={[
            {
              icon: 'ri:login-box-line',
              label: 'Before Shift Start',
              value: formatPunchLimit(settings?.punch_before_shift_minutes, 'before'),
            },
            {
              icon: 'ri:logout-box-r-line',
              label: 'After Shift End',
              value: formatPunchLimit(settings?.punch_after_shift_minutes, 'after'),
            },
            {
              icon: 'ri:sun-line',
              label: 'Day Starts At',
              value: (settings?.day_start_time || '00:00').slice(0, 5),
            },
          ]}
        />
      </Col>

      <Col lg={8}>
        <LocationPunchWindows companyId={companyId} settings={settings} can={can} />
      </Col>
    </Row>
  );
}
