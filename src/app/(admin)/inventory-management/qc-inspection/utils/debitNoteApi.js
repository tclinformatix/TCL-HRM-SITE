import { createCrudApi } from '@/core';

export const DEBIT_NOTE_BASE_PATH = '/api/procurement/debit-note';
export const DEBIT_NOTE_UTILS_URL = `${DEBIT_NOTE_BASE_PATH}/utils/`;

export const debitNoteApi = createCrudApi(DEBIT_NOTE_BASE_PATH, {
  service: 'erp',
  utilsUrl: DEBIT_NOTE_UTILS_URL,
  custom: ({ base, http: client }) => ({
    submit: (id) => client.post(`${base}/${id}/submit-approval/`, {}),
    submitApproval: (id) => client.post(`${base}/${id}/submit-approval/`, {}),
    reject: (id, reasonOrPayload) =>
      client.post(
        `${base}/${id}/reject/`,
        typeof reasonOrPayload === 'string'
          ? { rejection_reason: reasonOrPayload }
          : reasonOrPayload
      ),
    getHistory: (id) => client.get(`${base}/${id}/get-debit-note-history/`),
    getModelHistory: (params) => client.get(`${base}/get-debit-note-model-history/`, { params }),
    getLineHistory: (linePk) => client.get(`${base}/${linePk}/get-line-history/`),
    getLineModelHistory: (params) => client.get(`${base}/get-line-model-history/`, { params }),
  }),
});

export default debitNoteApi;
