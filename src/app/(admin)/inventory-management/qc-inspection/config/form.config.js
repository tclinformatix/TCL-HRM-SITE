import { z } from 'zod';

export const QC_CREATE_SCHEMA = z.object({
  grn_id: z.string().trim().min(1, 'Goods Receipt Note (GRN) is required'),
});

/**
 * Validates inline QC Inspection line results before submitting `/record-result/`.
 * Returns null when valid, or a user-facing error message for the first invalid line.
 */
export function validateQcResultLines(lines = []) {
  for (const line of lines) {
    const inspected = Number(line.inspected_quantity || 0);
    const accepted = Number(line.accepted_quantity || 0);
    const rejected = Number(line.rejected_quantity || 0);
    const received = Number(line.received_quantity || 0);
    const name = line.item_name || `Line #${line.line_id}`;

    if (Number.isNaN(inspected) || inspected < 0) {
      return `Please enter a valid inspected quantity for "${name}".`;
    }
    if (Number.isNaN(accepted) || accepted < 0) {
      return `Please enter a valid accepted quantity for "${name}".`;
    }
    if (Number.isNaN(rejected) || rejected < 0) {
      return `Please enter a valid rejected quantity for "${name}".`;
    }
    if (inspected > received) {
      return `Inspected quantity for "${name}" cannot exceed received quantity (${received}).`;
    }
    if (Math.abs(accepted + rejected - inspected) > 0.0001) {
      return `The sum of accepted and rejected quantities (${accepted + rejected}) must equal the inspected quantity (${inspected}) for "${name}".`;
    }
    if (inspected > 0 && !line.disposition) {
      return `Please select a disposition for "${name}" since it has been inspected.`;
    }
  }
  return null;
}
