import BaseURL from '@/components/utils/BaseURL';
import { createCrudApi, downloadBlob, http, todayDhaka } from '@/core';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import { createPaymentSourceApi } from '@/utils/paymentSourceApi';
import {
  LOAN_REPAYMENTS_CONFIG,
  LOAN_SETTLEMENT_CONFIG,
  MY_LOAN_SETTLEMENT_CONFIG,
} from '../config/module.config';

const REPAYMENTS = LOAN_REPAYMENTS_CONFIG.apiBasePath;

const download = async (path, fallbackName) =>
  downloadBlob(await authenticatedFetch(`${BaseURL}${path}`, { method: 'GET' }), fallbackName);

/** What was collected, and what is still owed. Read only. */
export const loanRepaymentApi = {
  /** Dropdown lists, gated by this page's own permission. */
  getUtils: (params = {}) => http.get(`${REPAYMENTS}/utils/`, { params }),
  browse: (params) => http.get(`${REPAYMENTS}/browse/`, { params }),
  summary: (params) => http.get(`${REPAYMENTS}/summary/`, { params }),
  openLoans: (params) => http.get(`${REPAYMENTS}/open-loans/`, { params }),
  exportExcel: (params) =>
    download(
      `${REPAYMENTS}/export/?${new URLSearchParams(params)}`,
      `Loan_Repayments_${todayDhaka()}.xlsx`
    ),
};
loanRepaymentApi.getUtils._scopeKey = `${REPAYMENTS}/utils/`;

/**
 * Settlements, for HR (`loan-settlements`) or for the employee who owes the loan
 * (`loan/employee/settlements`). Both answer the same shapes; the employee's has no money
 * actions.
 */
const createSettlementApi = (config, { own }) =>
  createCrudApi(config.apiBasePath, {
    listPath: '/fetch-all/',
    detailPath: '/details/',
    includeUtils: false,
    includeHistory: !own,
    custom: ({ base, http: client }) => ({
      own,
      quote: (params) => client.get(`${base}/quote/`, { params }),
      submit: (id) => client.post(`${base}/${id}/submit/`),
      cancel: (id, { reason = '' } = {}) => client.post(`${base}/${id}/cancel/`, { reason }),

      addAttachments: (id, files) => {
        const body = new FormData();
        files.forEach((file) => body.append('files', file));
        return client.post(`${base}/${id}/attachments/`, body);
      },
      downloadAttachment: (id, attachment) =>
        download(`${base}/${id}/attachments/${attachment.id}/`, attachment.original_filename),
      deleteAttachment: (id, attachmentId) =>
        client.delete(`${base}/${id}/attachments/${attachmentId}/`),

      ...(own
        ? {}
        : {
            receive: (id, payload) => client.post(`${base}/${id}/receive/`, payload),
            closeShort: (id, reason) => client.post(`${base}/${id}/close-short/`, { reason }),
            voidReceipt: (id, receiptId, reason) =>
              client.post(`${base}/${id}/receipts/${receiptId}/void/`, { reason }),
          }),
    }),
  });

export const loanSettlementApi = createSettlementApi(LOAN_SETTLEMENT_CONFIG, { own: false });
export const myLoanSettlementApi = createSettlementApi(MY_LOAN_SETTLEMENT_CONFIG, { own: true });

/** ERP's bank accounts, cash accounts and cost centres, for recording money received. */
export const settlementPaymentSources = createPaymentSourceApi('loan-settlements');

export default loanRepaymentApi;
