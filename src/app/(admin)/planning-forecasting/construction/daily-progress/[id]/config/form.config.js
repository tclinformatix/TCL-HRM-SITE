import { z } from 'zod';
import { ceilTo3Decimals } from '@/utils/numberFormatter';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

const reqStr = (msg) =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine((v) => v.length > 0, msg);

export const DPR_LINE_TYPE_LABELS = {
  labour: 'Labour',
  equipment: 'Equipment',
  work_done: 'Work Done',
  material: 'Material',
};

export const dprSchema = z.object({
  project: reqStr('Project is required.'),
  report_date: reqStr('Report date is required.'),
  location_ref: optStr,
  weather: optStr.default('clear'),
  weather_lost_hours: optStr.default('0.000'),
  summary: optStr,
  issues: optStr,
});

export const dprLineSchema = z.object({
  line_type: reqStr('Line type is required.'),
  trade_resource_ref: optStr,
  headcount: optStr,
  hours: optStr,
  boq_line: optStr,
  quantity_done: optStr,
  remarks: optStr,
});

export const buildDprPayload = (vals, company) => {
  const lostHoursVal = vals.weather_lost_hours
    ? Number(vals.weather_lost_hours)
    : 0;
  return {
    company,
    project: vals.project,
    report_date: vals.report_date,
    location_ref: vals.location_ref || '',
    weather: vals.weather || 'clear',
    weather_lost_hours: Number.isNaN(lostHoursVal)
      ? '0.000'
      : lostHoursVal.toFixed(3),
    summary: vals.summary || '',
    issues: vals.issues || '',
  };
};

export const buildDprLinePayload = (vals) => ({
  line_type: vals.line_type,
  trade_resource_ref: vals.trade_resource_ref || '',
  headcount: vals.headcount ? parseInt(vals.headcount, 10) : null,
  hours: vals.hours ? ceilTo3Decimals(vals.hours).toFixed(3) : null,
  boq_line: vals.boq_line || null,
  quantity_done: vals.quantity_done
    ? ceilTo3Decimals(vals.quantity_done).toFixed(3)
    : null,
  remarks: vals.remarks || '',
});
