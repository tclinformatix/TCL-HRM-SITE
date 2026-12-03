import BaseURL from '@/components/utils/BaseURL';
import { createCrudApi } from '@/core';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import downloadBlobResponse from '@/utils/downloadBlob';
import { EMPLOYEE_EARLY_PAYOUTS_CONFIG } from '../config/module.config';

const BASE = EMPLOYEE_EARLY_PAYOUTS_CONFIG.apiBasePath;

export const earlyPayoutApi = createCrudApi(BASE, {
  listPath: '/fetch-all/',
  detailPath: '/fetch/',
  historyPath: '/history/',
  modelHistoryPath: '/model-history/',
  defaultPageSize: 10,
  custom: ({ base, http }) => ({
    submit: (id) => http.post(`${base}/${id}/submit/`),

    markAsPaid: (id) => http.post(`${base}/${id}/mark-as-paid/`, {}),

    downloadPdf: async (id, filename = `early_payout_${id}.pdf`) => {
      const response = await authenticatedFetch(`${BaseURL}${base}/${id}/application/pdf/`);
      return downloadBlobResponse(response, filename);
    },
  }),
});

export default earlyPayoutApi;
