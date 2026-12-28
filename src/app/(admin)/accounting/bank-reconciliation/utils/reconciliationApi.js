import { erpHttp, normalizeParams, openPdfPreview } from '@/core';
import { RECONCILIATION_BASE_PATH } from '../config/module.config';
import {
  triggerBlobDownload,
  unwrapUtilsList,
} from '../../_shared/accountingApiUtils';

const BASE = RECONCILIATION_BASE_PATH;

export const reconciliationApi = {
  basePath: BASE,

  lookups: {
    utils: async (companyId = null) => {
      const params = companyId
        ? { static: 'true', bank_accounts: 'true', company_id: companyId }
        : { static: 'true' };
      const res = await erpHttp.get(`${BASE}/utils/`, { params });
      return {
        ...res,
        bank_accounts: unwrapUtilsList(res?.bank_accounts),
      };
    },
  },

  statements: {
    import: (fields, file) => {
      const fd = new FormData();
      Object.entries(fields || {}).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') fd.append(k, v);
      });
      fd.append('file', file);
      return erpHttp.post(`${BASE}/import-statement/`, fd);
    },

    list: ({ companyId, company_id, bankAccount, bank_account, status, page, pageSize, page_size } = {}) =>
      erpHttp.get(`${BASE}/fetch-statements/`, {
        params: normalizeParams({
          company_id: company_id || companyId,
          bank_account: bank_account || bankAccount,
          status,
          page,
          page_size: page_size ?? pageSize,
        }),
      }),

    fetch: ({ companyId, company_id, bankAccount, bank_account, status, page, pageSize, page_size } = {}) =>
      erpHttp.get(`${BASE}/fetch-statements/`, {
        params: normalizeParams({
          company_id: company_id || companyId,
          bank_account: bank_account || bankAccount,
          status,
          page,
          page_size: page_size ?? pageSize,
        }),
      }),

    get: (id) => erpHttp.get(`${BASE}/${id}/get-statement/`),

    autoMatch: (id) => erpHttp.post(`${BASE}/${id}/auto-match/`, {}),

    export: async (id, format = 'pdf') => {
      const path = `${BASE}/${id}/export-statement/`;
      // The endpoint's default format is PDF.
      if (format === 'pdf') return openPdfPreview({ path });
      const blob = await erpHttp.blob(path, {
        params: { format },
      });
      triggerBlobDownload(blob, `reconciliation_${id}.xlsx`);
      return blob;
    },
  },

  matching: {
    suggest: (statementLine) =>
      erpHttp.get(`${BASE}/suggest-matches/`, {
        params: normalizeParams({ statement_line: statementLine }),
      }),

    manualMatch: (statement_line, journal_line) =>
      erpHttp.post(`${BASE}/manual-match/`, { statement_line, journal_line }),

    unmatch: (statement_line) =>
      erpHttp.post(`${BASE}/unmatch/`, { statement_line }),

    createAdjustment: (payload) =>
      erpHttp.post(`${BASE}/create-adjustment/`, payload),

    suggestSplit: (statementLine, maxTerms = 4) =>
      erpHttp.get(`${BASE}/suggest-split/`, {
        params: normalizeParams({ statement_line: statementLine, max_terms: maxTerms }),
      }),

    splitMatch: (statement_line, journal_lines) =>
      erpHttp.post(`${BASE}/split-match/`, { statement_line, journal_lines }),

    suggestGroup: (statementLine, maxTerms = 4) =>
      erpHttp.get(`${BASE}/suggest-group/`, {
        params: normalizeParams({ statement_line: statementLine, max_terms: maxTerms }),
      }),

    groupMatch: (statement_lines, journal_line) =>
      erpHttp.post(`${BASE}/group-match/`, { statement_lines, journal_line }),
  },

  recons: {
    list: ({ companyId, company_id, bankAccount, bank_account, status, page, pageSize, page_size } = {}) =>
      erpHttp.get(`${BASE}/fetch/`, {
        params: normalizeParams({
          company_id: company_id || companyId,
          bank_account: bank_account || bankAccount,
          status,
          page,
          page_size: page_size ?? pageSize,
        }),
      }),

    fetch: ({ companyId, company_id, bankAccount, bank_account, status, page, pageSize, page_size } = {}) =>
      erpHttp.get(`${BASE}/fetch/`, {
        params: normalizeParams({
          company_id: company_id || companyId,
          bank_account: bank_account || bankAccount,
          status,
          page,
          page_size: page_size ?? pageSize,
        }),
      }),

    close: (id) => erpHttp.post(`${BASE}/${id}/close/`, {}),

    reopen: (id) => erpHttp.post(`${BASE}/${id}/reopen/`, {}),
  },

  manual: {
    loadVouchers: ({
      companyId,
      company_id,
      bankAccount,
      bank_account,
      fromDate,
      from_date,
      toDate,
      to_date,
      pendingOnly,
      pending_only,
      page,
      pageSize,
      page_size,
    } = {}) =>
      erpHttp.get(`${BASE}/load-vouchers/`, {
        params: normalizeParams({
          company_id: company_id || companyId,
          bank_account: bank_account || bankAccount,
          from_date: from_date ?? fromDate,
          to_date: to_date ?? toDate,
          pending_only:
            pending_only !== undefined
              ? pending_only
              : pendingOnly
              ? '1'
              : '',
          page,
          page_size: page_size ?? pageSize,
        }),
      }),

    reconcile: (bankAccount, items) =>
      erpHttp.post(`${BASE}/reconcile-vouchers/`, {
        bank_account: bankAccount,
        items,
      }),

    unreconcile: (bankAccount, journalLines) =>
      erpHttp.post(`${BASE}/unreconcile-vouchers/`, {
        bank_account: bankAccount,
        journal_lines: journalLines,
      }),
  },
};

export const VOUCHER_STATUS_COLORS = {
  NEW: 'info',
  PENDING: 'warning',
  RECONCILED: 'success',
};

export const STATEMENT_STATUSES = [
  { value: 'IMPORTED', label: 'Imported' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'RECONCILED', label: 'Reconciled' },
];

export const STATEMENT_STATUS_COLORS = {
  IMPORTED: 'secondary',
  IN_PROGRESS: 'primary',
  RECONCILED: 'success',
};

export const LINE_MATCH_COLORS = {
  UNMATCHED: 'secondary',
  MATCHED: 'success',
  PARTIAL: 'warning',
  EXCEPTION: 'danger',
  IGNORED: 'light',
};

export const RECON_STATUS_COLORS = {
  PENDING: 'secondary',
  PARTIALLY_MATCHED: 'warning',
  MATCHED: 'info',
  EXCEPTION: 'danger',
  CLOSED: 'success',
};

export const SOURCE_FORMATS = [
  { value: 'CSV', label: 'CSV' },
  { value: 'EXCEL', label: 'Excel' },
  { value: 'MT940', label: 'SWIFT MT940' },
  { value: 'CAMT053', label: 'ISO 20022 CAMT.053' },
  { value: 'OFX', label: 'OFX' },
];

export default reconciliationApi;
