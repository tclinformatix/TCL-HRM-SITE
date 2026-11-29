'use client';

const STORAGE_KEY = 'tcl_hrm_early_payout_draft';
const DRAFT_TTL_MS = 10 * 60 * 1000;

let memoryDraft = null;

const normalizeId = (value) => (value === null || value === undefined ? '' : String(value));

export function saveEarlyPayoutDraft({ payrollRunId = '', employeeId = '', reason = '', remarks = '' } = {}) {
  const trimmedReason = typeof reason === 'string' ? reason.trim() : '';
  const trimmedRemarks = typeof remarks === 'string' ? remarks.trim() : '';

  const draft = {
    payrollRunId: normalizeId(payrollRunId),
    employeeId: normalizeId(employeeId),
    reason: trimmedReason,
    remarks: trimmedRemarks,
    savedAt: Date.now(),
  };

  memoryDraft = draft;

  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota/privacy errors; in-memory fallback remains available.
    }
  }
}

export function consumeEarlyPayoutDraft({ payrollRunId = '', employeeId = '' } = {}) {
  let draft = memoryDraft;
  memoryDraft = null;

  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      window.sessionStorage.removeItem(STORAGE_KEY);
      if (!draft && raw) {
        draft = JSON.parse(raw);
      }
    } catch {
      // Ignore storage read/parse errors.
    }
  }

  if (!draft || typeof draft !== 'object') {
    return null;
  }

  if (!draft.savedAt || Date.now() - draft.savedAt > DRAFT_TTL_MS) {
    return null;
  }

  const targetRun = normalizeId(payrollRunId);
  const targetEmployee = normalizeId(employeeId);

  if (draft.payrollRunId && targetRun && draft.payrollRunId !== targetRun) {
    return null;
  }

  if (draft.employeeId && targetEmployee && draft.employeeId !== targetEmployee) {
    return null;
  }

  return {
    reason: draft.reason || '',
    remarks: draft.remarks || '',
  };
}
