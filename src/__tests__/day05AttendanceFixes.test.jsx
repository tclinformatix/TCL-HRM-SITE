import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: ({ icon }) => <span data-testid="icon" data-icon={icon} />,
}));

import { useOvertimeTypeTableConfig } from '@/app/(admin)/attendance/overtime-type/hooks/useOvertimeTypeTableConfig';
import { workShiftSchema } from '@/app/(admin)/attendance/workshifts/config/form.config';
import { punchWindowSchema } from '@/app/(admin)/attendance/attendance-settings/schemas/attendanceSettingsSchema';
import CompanyExportModal from '@/app/(admin)/attendance/record-attendance/modals/CompanyExportModal';

function renderHookColumns(hookFn) {
  let captured = null;
  function Probe() {
    captured = hookFn();
    return null;
  }
  renderToStaticMarkup(<Probe />);
  return captured.columns;
}

const mount = async (element) => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(element);
  });
  return {
    container,
    unmount: async () => {
      await act(async () => {
        root.unmount();
      });
      container.remove();
    },
  };
};

describe('Day 5 Attendance CodeRabbit TDD Fixes', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.clearAllMocks();
  });

  describe('1. Overtime Type calculation_type badge variant & label mapping', () => {
    it('applies semantic variants (primary/info/warning) for known types, secondary for unknown, and muted empty cell for null', () => {
      const columns = renderHookColumns(() => useOvertimeTypeTableConfig());
      const calcCol = columns.find((c) => c.key === 'calculation_type');
      expect(calcCol).toBeTruthy();

      const hourlyHtml = renderToStaticMarkup(
        calcCol.render('HOURLY', { id: 1, calculation_type: 'HOURLY' })
      );
      expect(hourlyHtml).toContain('Hourly Rate');
      expect(hourlyHtml).toContain('primary');
      expect(hourlyHtml).not.toContain('secondary');

      const dailyHtml = renderToStaticMarkup(
        calcCol.render('DAILY', { id: 2, calculation_type: 'DAILY' })
      );
      expect(dailyHtml).toContain('Daily Rate');
      expect(dailyHtml).toContain('info');

      const multHtml = renderToStaticMarkup(
        calcCol.render('MULTIPLIER', { id: 3, calculation_type: 'MULTIPLIER' })
      );
      expect(multHtml).toContain('Salary Multiplier');
      expect(multHtml).toContain('warning');

      const customHtml = renderToStaticMarkup(
        calcCol.render('CUSTOM', { id: 4, calculation_type: 'CUSTOM' })
      );
      expect(customHtml).toContain('CUSTOM');
      expect(customHtml).toContain('secondary');

      const emptyHtml = renderToStaticMarkup(
        calcCol.render('', { id: 5, calculation_type: '' })
      );
      expect(emptyHtml).toContain('—');
      expect(emptyHtml).not.toContain('badge');
    });
  });

  describe('2. Work Shift schema handles cleared empty-string numeric fields cleanly', () => {
    const baseValid = {
      company: '1',
      location: '2',
      department: '3',
      name: 'Morning Shift',
      start_time: '09:00',
      end_time: '18:00',
    };

    it('coerces cleared empty string inputs to 0 while preserving defaults for undefined and rejecting non-numeric strings', () => {
      const cleared = workShiftSchema.safeParse({
        ...baseValid,
        break_duration_minutes: '',
        grace_period_minutes: '',
        repeat_late_schedule: '',
      });
      expect(cleared.success).toBe(true);
      expect(cleared.data.break_duration_minutes).toBe(0);
      expect(cleared.data.grace_period_minutes).toBe(0);
      expect(cleared.data.repeat_late_schedule).toBe(0);

      const omitted = workShiftSchema.safeParse(baseValid);
      expect(omitted.success).toBe(true);
      expect(omitted.data.break_duration_minutes).toBe(60);
      expect(omitted.data.grace_period_minutes).toBe(15);
      expect(omitted.data.repeat_late_schedule).toBe(0);

      const nullValues = workShiftSchema.safeParse({
        ...baseValid,
        break_duration_minutes: null,
        grace_period_minutes: null,
        repeat_late_schedule: null,
      });
      expect(nullValues.success).toBe(true);
      expect(nullValues.data.break_duration_minutes).toBe(0);
      expect(nullValues.data.grace_period_minutes).toBe(0);
      expect(nullValues.data.repeat_late_schedule).toBe(0);

      const stringValues = workShiftSchema.safeParse({
        ...baseValid,
        break_duration_minutes: '45',
        grace_period_minutes: '10',
        repeat_late_schedule: '2',
      });
      expect(stringValues.success).toBe(true);
      expect(stringValues.data.break_duration_minutes).toBe(45);
      expect(stringValues.data.grace_period_minutes).toBe(10);
      expect(stringValues.data.repeat_late_schedule).toBe(2);

      const invalidString = workShiftSchema.safeParse({
        ...baseValid,
        break_duration_minutes: 'abc',
      });
      expect(invalidString.success).toBe(false);
      expect(invalidString.error.issues[0].message).toBe('Break duration must be a number.');
    });
  });

  describe('3. CompanyExportModal mode resolution without stale monthlyExportSubtype override', () => {
    it('resolves reportMode and exportReportType without allowing a stale monthlyExportSubtype prop to override them', async () => {
      const view = await mount(
        <CompanyExportModal
          show={true}
          onHide={vi.fn()}
          exportReportType="daily"
          monthlyExportSubtype="calendar"
          companies={[{ id: 1, name: 'TCL' }]}
          selectedCompany="1"
          selectedDate="2026-11-15"
          uiPermissions={{ canExport: true, canExportExcel: true }}
          onSubmit={vi.fn()}
        />
      );

      expect(document.body.textContent).toContain('Export Company Daily Report');
      expect(document.body.textContent).not.toContain('Monthly Calendar Report');
      await view.unmount();
    });
  });

  describe('4. Regression guards for verified punchWindowSchema contracts', () => {
    it('accepts null (Any time switch) and 0 / "0" limits, while rejecting cleared empty string when limit is required', () => {
      const unlimited = punchWindowSchema.safeParse({
        punch_before_shift_minutes: null,
        punch_after_shift_minutes: null,
        day_start_time: '00:00',
      });
      expect(unlimited.success).toBe(true);
      expect(unlimited.data.punch_before_shift_minutes).toBeNull();
      expect(unlimited.data.punch_after_shift_minutes).toBeNull();

      const zeroLimits = punchWindowSchema.safeParse({
        punch_before_shift_minutes: 0,
        punch_after_shift_minutes: '0',
        day_start_time: '04:00',
      });
      expect(zeroLimits.success).toBe(true);
      expect(zeroLimits.data.punch_before_shift_minutes).toBe(0);
      expect(zeroLimits.data.punch_after_shift_minutes).toBe(0);

      const clearedInput = punchWindowSchema.safeParse({
        punch_before_shift_minutes: '',
        punch_after_shift_minutes: 60,
        day_start_time: '00:00',
      });
      expect(clearedInput.success).toBe(false);
    });
  });
});
