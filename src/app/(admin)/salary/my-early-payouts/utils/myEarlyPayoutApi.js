import { createCrudApi, openPdfPreview } from '@/core';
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

    openPdf: (id) => openPdfPreview({ path: `${base}/${id}/application/pdf/` }),
  }),
});

export default myEarlyPayoutApi;
