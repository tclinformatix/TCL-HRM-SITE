import BaseURL from '@/components/utils/BaseURL';
import { createCrudApi } from '@/core';
import { secureTokenManager } from '@/utils/secureTokenManager';
import downloadBlobResponse from '@/utils/downloadBlob';
import { MY_EARLY_PAYOUTS_CONFIG } from '../config/module.config';

const BASE = MY_EARLY_PAYOUTS_CONFIG.apiBasePath;

export const myEarlyPayoutApi = createCrudApi(BASE, {
  listPath: '/fetch-all/',
  detailPath: '/fetch/',
  historyPath: '/history/',
  modelHistoryPath: '/history/',
  defaultPageSize: 10,
  custom: ({ base, http }) => ({
    submit: (id) => http.post(`${base}/${id}/submit/`),

    downloadPdf: async (id, filename = `my_early_payout_${id}.pdf`) => {
      const token = secureTokenManager.getToken('access_token');
      const response = await fetch(`${BaseURL}${base}/${id}/application/pdf/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return downloadBlobResponse(response, filename);
    },
  }),
});

export default myEarlyPayoutApi;
