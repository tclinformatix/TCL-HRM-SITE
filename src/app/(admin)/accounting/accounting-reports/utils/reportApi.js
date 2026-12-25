import { erpHttp } from '@/core';

/**
 * API client for the Account Movement Explorer — the drill-down view mounted as an
 * Interactive Explorer inside the Accounting Reports hub.
 *
 * Catalogue reports go through `accountingReportApi` (`createReportApi('/api/accounting/reports')`).
 */
export const reportApi = {
  /**
   * Company list for the explorer scope via MetadataBuilder `?static=true`.
   */
  getCompanies: () =>
    erpHttp.get('/api/accounting/accounting-utils/journal-entries/utils/', {
      params: { static: 'true' },
    }),

  /**
   * Accounts that have children — the valid roots for a movement / trial-balance query.
   */
  fetchAccounts: async (companyId, { search = '', page = 1 } = {}) => {
    const res = await erpHttp.get('/api/accounting/movement/utils/', {
      params: {
        accounts: 'true',
        ...(companyId ? { company_id: companyId } : {}),
        ...(search ? { accounts_search: search } : {}),
        ...(page && page > 1 ? { accounts_page: page } : {}),
      },
    });
    return res?.accounts?.results ?? res?.accounts ?? res ?? [];
  },

  /**
   * Opening / period / closing balances for a parent account (+ immediate children).
   */
  fetchMovement: ({ companyId, accountId, startDate, endDate } = {}) =>
    erpHttp.get('/api/accounting/movement/fetch-accounting-movement/', {
      params: {
        company_id: companyId,
        account_id: accountId,
        start_date: startDate,
        end_date: endDate,
      },
    }),

  /**
   * Running-balance ledger lines for a leaf account (no children).
   */
  fetchJournalLines: ({ companyId, accountId, startDate, endDate } = {}) =>
    erpHttp.get('/api/accounting/movement/fetch-accounting-movement-journal-lines/', {
      params: {
        company_id: companyId,
        account_id: accountId,
        start_date: startDate,
        end_date: endDate,
      },
    }),

  /**
   * Full voucher view (lines + amount-in-words) for a single journal entry.
   */
  fetchJournalEntry: ({ companyId, journalEntryId, startDate, endDate } = {}) =>
    erpHttp.get('/api/accounting/movement/fetch-accounting-movement-journal-entry/', {
      params: {
        company_id: companyId,
        journal_entry_id: journalEntryId,
        start_date: startDate,
        end_date: endDate,
      },
    }),

  /**
   * Export the movement report as a PDF blob.
   * NOTE: the export endpoint expects `company_reference_id` (not `company_id`).
   */
  exportMovement: ({ companyId, accountId, startDate, endDate, exportType = 'pdf' } = {}) =>
    erpHttp.blob('/api/accounting/report/movement/export-accounting-movement/', {
      params: {
        company_reference_id: companyId,
        account_id: accountId,
        start_date: startDate,
        end_date: endDate,
        export_type: exportType,
      },
    }),
};

export default reportApi;
