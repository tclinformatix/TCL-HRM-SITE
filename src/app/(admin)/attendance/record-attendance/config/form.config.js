import { z } from 'zod';
import { todayDhaka } from '@/utils/dhakaDate';

/**
 * Normalizes URL date params from either DD-MM-YYYY or YYYY-MM-DD into YYYY-MM-DD.
 * Falls back to today in Asia/Dhaka timezone when blank.
 */
export function normalizeAttendanceDate(rawDate) {
  if (!rawDate) return todayDhaka();
  const str = String(rawDate).trim();
  const parts = str.split('-');
  if (parts.length === 3 && parts[2].length === 4) {
    const [day, month, year] = parts;
    return `${year}-${month}-${day}`;
  }
  return str;
}

/**
 * Normalizes a date param into YYYY-MM-DD and clamps future dates to today (Dhaka time).
 */
export function clampAttendanceDate(rawDate) {
  const normalized = normalizeAttendanceDate(rawDate);
  const today = todayDhaka();
  if (/^\d{4}-\d{2}-\d{2}$/.test(normalized) && normalized > today) {
    return today;
  }
  return normalized;
}

/**
 * Allows only relative internal paths (`/foo`) or http(s) URLs to prevent `javascript:` href XSS.
 */
export function safeHref(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (/^\/(?!\/)/.test(trimmed) || /^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

/**
 * Parses a YYYY-MM-DD string as local midnight so formatting never shifts back a day in negative UTC offsets.
 */
export function parseLocalDate(dateStr) {
  if (!dateStr) return null;
  const str = String(dateStr).trim();
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const d = new Date(year, month, day);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(str);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Normalizes a raw attendance record row from `/list-attendance-records/`.
 */
export function normalizeAttendanceRecord(record) {
  if (!record || typeof record !== 'object') return record;
  return {
    ...record,
    employee_name: record.employee_name || 'Unknown Employee',
    employee_department: record.employee_department || 'Not Assigned',
    employee_company: record.employee_company || 'Not Assigned',
    employee_location: record.employee_location || 'Not Assigned',
    employee_designation: record.designation || record.employee_designation || 'Not Assigned',
  };
}

export function capitalizeStatus(status) {
  if (!status || typeof status !== 'string') return '';
  return status
    .split(/[_\s]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function formatAttendanceTime(datetimeString) {
  if (!datetimeString || datetimeString === '--:--:--') return '--:--';
  try {
    const date = new Date(datetimeString);
    if (Number.isNaN(date.getTime())) return datetimeString;
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return datetimeString;
  }
}

const applyDateRangeChecks = (data, ctx) => {
  const today = todayDhaka();
  if (data.startDate && data.startDate > today) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['startDate'],
      message: 'Start date cannot be in the future',
    });
  }
  if (data.endDate && data.endDate > today) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['endDate'],
      message: 'End date cannot be in the future',
    });
  }
  if (data.startDate && data.endDate && data.endDate < data.startDate) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['endDate'],
      message: 'End date cannot be before start date',
    });
  }
};

/**
 * Mode B Validation Schema — Sync from BioTime
 */
export const syncBioTimeSchema = z
  .object({
    startDate: z.string().trim().min(1, 'Start date is required'),
    endDate: z.string().trim().min(1, 'End date is required'),
    locationId: z.union([z.string(), z.number(), z.null()]).optional().default(''),
  })
  .superRefine(applyDateRangeChecks);

/**
 * Mode B Validation Schema — Lock / Unlock Attendance Period
 */
export const lockAttendanceSchema = z
  .object({
    startDate: z.string().trim().min(1, 'Start date is required'),
    endDate: z.string().trim().min(1, 'End date is required'),
    action: z.enum(['lock', 'unlock']).default('lock'),
  })
  .superRefine(applyDateRangeChecks);

/**
 * Mode B Validation Schema — Custom Range Export
 */
export const customRangeExportSchema = z
  .object({
    startDate: z.string().trim().min(1, 'Start date is required'),
    endDate: z.string().trim().min(1, 'End date is required'),
  })
  .superRefine(applyDateRangeChecks);

export function buildSyncPayload(values) {
  return {
    startDate: values.startDate,
    endDate: values.endDate,
    locationId: values.locationId ? values.locationId : null,
  };
}

export function buildLockPayload(values, lockAction) {
  return {
    startDate: values.startDate,
    endDate: values.endDate,
    action: lockAction || values.action || 'lock',
  };
}

/**
 * Resolves display names for attendance export modal filter summaries.
 */
export function resolveAttendanceExportContext({
  companies = [],
  selectedCompany = '',
  locations = [],
  selectedLocation = '',
  departments = [],
  selectedDepartment = '',
  selectedStatus = '',
  companyFallback = 'Selected Company',
} = {}) {
  const matchedCompany = companies.find(
    (c) => c && c.id && c.id.toString() === selectedCompany?.toString()
  );
  const companyName = matchedCompany?.name || companyFallback;
  const locationName =
    locations.find(
      (l) =>
        l &&
        (l.value?.toString() === selectedLocation?.toString() ||
          l.id?.toString() === selectedLocation?.toString())
    )?.label || (selectedLocation ? `Location #${selectedLocation}` : 'All Locations');
  const departmentName =
    departments.find(
      (d) =>
        d &&
        (d.value?.toString() === selectedDepartment?.toString() ||
          d.id?.toString() === selectedDepartment?.toString())
    )?.label || (selectedDepartment ? `Department #${selectedDepartment}` : 'All Departments');
  const statusLabel = selectedStatus
    ? selectedStatus.charAt(0).toUpperCase() + selectedStatus.slice(1).toLowerCase()
    : 'All Statuses';

  return { companyName, locationName, departmentName, statusLabel };
}
