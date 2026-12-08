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

export const contractEditSchema = z.object({
  project: reqStr('Project is required.'),
  title: reqStr('Title is required.'),
  client_name: optStr,
  client_ref: optStr,
  contract_type: reqStr('Contract type is required.'),
  contract_value: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine(
      (v) => v.length > 0 && !Number.isNaN(Number(v)) && Number(v) > 0,
      'Contract value must be greater than zero.'
    ),
  currency: optStr,
  cost_center: optStr,
  retention_pct: optStr,
  retention_cap_pct: optStr,
  mobilization_advance_pct: optStr,
  advance_recovery_pct: optStr,
  defect_liability_days: optStr,
  start_date: optStr,
  completion_date: optStr,
  has_escalation: z.boolean().optional().default(false),
  escalation_formula: optStr,
});

export const milestoneSchema = z.object({
  name: reqStr('Milestone name is required.'),
  milestone_value: optStr,
  trigger: optStr,
  target_pct: optStr,
  target_date: optStr,
  status: optStr.default('pending'),
});

export const buildContractUpdatePayload = (vals) => {
  let escalationFormula = null;
  if (vals.has_escalation && vals.escalation_formula) {
    try {
      escalationFormula = JSON.parse(vals.escalation_formula);
    } catch {
      escalationFormula = { formula: vals.escalation_formula };
    }
  }

  return {
    project: vals.project,
    title: vals.title,
    client_name: vals.client_name || '',
    client_ref: vals.client_ref || '',
    contract_type: vals.contract_type,
    contract_value: ceilTo3Decimals(vals.contract_value).toFixed(3),
    currency: vals.currency || null,
    cost_center: vals.cost_center || null,
    retention_pct: vals.retention_pct
      ? ceilTo3Decimals(vals.retention_pct).toFixed(3)
      : null,
    retention_cap_pct: vals.retention_cap_pct
      ? ceilTo3Decimals(vals.retention_cap_pct).toFixed(3)
      : null,
    mobilization_advance_pct: vals.mobilization_advance_pct
      ? ceilTo3Decimals(vals.mobilization_advance_pct).toFixed(3)
      : null,
    advance_recovery_pct: vals.advance_recovery_pct
      ? ceilTo3Decimals(vals.advance_recovery_pct).toFixed(3)
      : null,
    defect_liability_days:
      vals.defect_liability_days !== '' ? Number(vals.defect_liability_days) : null,
    start_date: vals.start_date || null,
    completion_date: vals.completion_date || null,
    has_escalation: Boolean(vals.has_escalation),
    escalation_formula: escalationFormula,
  };
};
