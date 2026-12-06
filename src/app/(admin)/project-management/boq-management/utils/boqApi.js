import { createCrudApi, erpHttp, createBulkApi } from '@/core';

export const BOQ_BASE_PATH = '/api/project-management/boq-management/boq-header';
export const BOQ_UTILS_URL =
  '/api/project-management/project-management-utils/boq-header/utils/';

export const boqApi = createCrudApi(BOQ_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch-boq-header/',
  detailPath: '/get-boq-header/',
  createPath: '/create-boq-header/',
  updatePath: '/update-boq-header/',
  deletePath: '/delete-boq-header/',
  updateMethod: 'patch',
  historyPath: '/get-boq-header-history/',
  modelHistoryPath: '/get-boq-header-model-history/',
  utilsUrl: BOQ_UTILS_URL,
  paramKeyMap: {
    companyId: 'company_id',
    projectCode: 'project_code',
    projectWorkId: 'project_work_id',
    pageSize: 'page_size',
  },
  custom: {
    previewCode: (payload) =>
      erpHttp.post(`${BOQ_BASE_PATH}/preview-boq-header-code/`, payload),

    changeStatus: (id, status) =>
      erpHttp.post(`${BOQ_BASE_PATH}/${id}/change-status/`, { status }),
  },
});

export const boqHeaderBulkApi = createBulkApi(`${BOQ_BASE_PATH}/bulk`);

export default boqApi;
