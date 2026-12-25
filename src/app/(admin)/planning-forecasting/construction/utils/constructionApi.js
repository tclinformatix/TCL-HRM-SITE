import { erpHttp, normalizeParams } from '@/core';
import {
  PM_PATH,
  toPagination,
  unwrapPlanningRecord,
} from '../../_shared/planningApi';

/**
 * Construction API (contracts, VOs, measurements, IPC, RA bills, subcontracts, site execution).
 * Backed by `erpHttp` (silent JWT refresh + standard error normalization).
 * Base path: `/api/project-management/construction/...`
 */

const C = `${PM_PATH}/construction`;

const cleanParams = (params = {}) => {
  if (!params || typeof params !== 'object') return undefined;
  const out = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') out[k] = v;
  });
  return Object.keys(out).length ? out : undefined;
};

const GET = (url, params) => erpHttp.get(url, { params: cleanParams(params) });
const POST = (url, body) => erpHttp.post(url, body ?? {});
const PATCH = (url, body) => erpHttp.patch(url, body ?? {});
const DELETE = (url) => erpHttp.delete(url);

export { toPagination };

// ── Contracts + milestones ──
const CONTRACTS = `${C}/contracts`;
export const contractApi = {
  basePath: CONTRACTS,
  list: (filters = {}) => GET(`${CONTRACTS}/fetch-contracts/`, filters),
  getUtils: (filters = {}) => GET(`${CONTRACTS}/utils/`, filters),
  get: (id) => GET(`${CONTRACTS}/${id}/get-contract/`),
  getById: (id) => GET(`${CONTRACTS}/${id}/get-contract/`).then(unwrapPlanningRecord),
  create: (data) => POST(`${CONTRACTS}/create-contract/`, data),
  update: (id, data) => PATCH(`${CONTRACTS}/${id}/update-contract/`, data),
  remove: (id) => DELETE(`${CONTRACTS}/${id}/delete-contract/`),
  delete: (id) => DELETE(`${CONTRACTS}/${id}/delete-contract/`),
  submit: (id) => POST(`${CONTRACTS}/${id}/submit-contract/`, {}),
  getHistory: (id) => GET(`${CONTRACTS}/${id}/get-contract-history/`),
  getModelHistory: (filters = {}) =>
    GET(`${CONTRACTS}/get-contract-model-history/`, filters),
};

const MILESTONES = `${C}/contract-milestones`;
export const contractMilestoneApi = {
  basePath: MILESTONES,
  list: (contractId) => GET(`${MILESTONES}/fetch-milestones/`, { contract: contractId }),
  create: (data) => POST(`${MILESTONES}/create-milestone/`, data),
  update: (id, data) => PATCH(`${MILESTONES}/${id}/update-milestone/`, data),
  remove: (id) => DELETE(`${MILESTONES}/${id}/delete-milestone/`),
  delete: (id) => DELETE(`${MILESTONES}/${id}/delete-milestone/`),
};

// ── Variation orders (+ lines) ──
const VOS = `${C}/variation-orders`;
export const variationOrderApi = {
  basePath: VOS,
  list: (filters = {}) => GET(`${VOS}/fetch-vos/`, filters),
  getUtils: (filters = {}) => GET(`${VOS}/utils/`, filters),
  get: (id) => GET(`${VOS}/${id}/get-vo/`),
  getById: (id) => GET(`${VOS}/${id}/get-vo/`).then(unwrapPlanningRecord),
  create: (data) => POST(`${VOS}/create-vo/`, data),
  update: (id, data) => PATCH(`${VOS}/${id}/update-vo/`, data),
  remove: (id) => DELETE(`${VOS}/${id}/delete-vo/`),
  delete: (id) => DELETE(`${VOS}/${id}/delete-vo/`),
  submit: (id) => POST(`${VOS}/${id}/submit-vo/`, {}),
  getHistory: (id) => GET(`${VOS}/${id}/get-vo-history/`),
  getModelHistory: (filters = {}) => GET(`${VOS}/get-vo-model-history/`, filters),
  // Line mutations
  fetchLines: (voId, filters = {}) => GET(`${VOS}/${voId}/fetch-lines/`, filters),
  addLine: (voId, data) => POST(`${VOS}/${voId}/add-line/`, data),
  updateLine: (lineId, data) => PATCH(`${VOS}/${lineId}/update-line/`, data),
  deleteLine: (lineId) => DELETE(`${VOS}/delete-line/${lineId}/`),
  getLineHistory: (lineId) => GET(`${VOS}/${lineId}/get-line-history/`),
  getLineModelHistory: (filters = {}) =>
    GET(`${VOS}/get-line-model-history/`, filters),
};

// ── Subcontract packages + work orders + material issue ──
const PACKAGES = `${C}/subcontract-packages`;
export const subcontractPackageApi = {
  basePath: PACKAGES,
  list: (filters = {}) => GET(`${PACKAGES}/fetch-packages/`, filters),
  getUtils: (filters = {}) => GET(`${PACKAGES}/utils/`, filters),
  get: (id) => GET(`${PACKAGES}/${id}/get-package/`),
  getById: (id) => GET(`${PACKAGES}/${id}/get-package/`).then(unwrapPlanningRecord),
  create: (data) => POST(`${PACKAGES}/create-package/`, data),
  update: (id, data) => PATCH(`${PACKAGES}/${id}/update-package/`, data),
  remove: (id) => DELETE(`${PACKAGES}/${id}/delete-package/`),
  delete: (id) => DELETE(`${PACKAGES}/${id}/delete-package/`),
  award: (id) => POST(`${PACKAGES}/${id}/award-package/`, {}),
  getHistory: (id) => GET(`${PACKAGES}/${id}/get-package-history/`),
  getModelHistory: (filters = {}) =>
    GET(`${PACKAGES}/get-package-model-history/`, filters),
  // Lines endpoints
  fetchLines: (packageId, filters = {}) =>
    GET(`${PACKAGES}/${packageId}/fetch-lines/`, filters),
  addLine: (id, data) => POST(`${PACKAGES}/${id}/add-line/`, data),
  updateLine: (lineId, data) => PATCH(`${PACKAGES}/${lineId}/update-line/`, data),
  deleteLine: (lineId) => DELETE(`${PACKAGES}/${lineId}/delete-line/`),
  getLineHistory: (lineId) => GET(`${PACKAGES}/${lineId}/get-line-history/`),
  getLineModelHistory: (filters = {}) =>
    GET(`${PACKAGES}/get-line-model-history/`, filters),
};

const WORK_ORDERS = `${C}/work-orders`;
export const workOrderApi = {
  basePath: WORK_ORDERS,
  list: (filters = {}) => GET(`${WORK_ORDERS}/fetch-work-orders/`, filters),
  getUtils: (filters = {}) => GET(`${WORK_ORDERS}/utils/`, filters),
  get: (id) => GET(`${WORK_ORDERS}/${id}/get-work-order/`),
  getById: (id) =>
    GET(`${WORK_ORDERS}/${id}/get-work-order/`).then(unwrapPlanningRecord),
  create: (data) => POST(`${WORK_ORDERS}/create-work-order/`, data),
  update: (id, data) => PATCH(`${WORK_ORDERS}/${id}/update-work-order/`, data),
  remove: (id) => DELETE(`${WORK_ORDERS}/${id}/delete-work-order/`),
  delete: (id) => DELETE(`${WORK_ORDERS}/${id}/delete-work-order/`),
  issue: (id) => POST(`${WORK_ORDERS}/${id}/issue-work-order/`, {}),
  getHistory: (id) => GET(`${WORK_ORDERS}/${id}/get-work-order-history/`),
  getModelHistory: (filters = {}) =>
    GET(`${WORK_ORDERS}/get-work-order-model-history/`, filters),
  // Lines endpoints
  fetchLines: (woId, filters = {}) =>
    GET(`${WORK_ORDERS}/${woId}/fetch-lines/`, filters),
  addLine: (id, data) => POST(`${WORK_ORDERS}/${id}/add-line/`, data),
  updateLine: (lineId, data) => PATCH(`${WORK_ORDERS}/${lineId}/update-line/`, data),
  deleteLine: (lineId) => DELETE(`${WORK_ORDERS}/${lineId}/delete-line/`),
  getLineHistory: (lineId) => GET(`${WORK_ORDERS}/${lineId}/get-line-history/`),
};

const MAT_TO_SC = `${C}/material-to-subcontractor`;
export const materialToScApi = {
  basePath: MAT_TO_SC,
  list: (filters = {}) => GET(`${MAT_TO_SC}/fetch-records/`, filters),
  getUtils: (filters = {}) => GET(`${MAT_TO_SC}/utils/`, filters),
  get: (id) => GET(`${MAT_TO_SC}/${id}/get-record/`),
  getById: (id) =>
    GET(`${MAT_TO_SC}/${id}/get-record/`).then(unwrapPlanningRecord),
  create: (data) => POST(`${MAT_TO_SC}/create-record/`, data),
  update: (id, data) => PATCH(`${MAT_TO_SC}/${id}/update-record/`, data),
  remove: (id) => DELETE(`${MAT_TO_SC}/${id}/delete-record/`),
  delete: (id) => DELETE(`${MAT_TO_SC}/${id}/delete-record/`),
  postRecord: (id) => POST(`${MAT_TO_SC}/${id}/post-record/`, {}),
  getHistory: (id) => GET(`${MAT_TO_SC}/${id}/get-record-history/`),
  getModelHistory: (filters = {}) =>
    GET(`${MAT_TO_SC}/get-record-model-history/`, filters),
  // Lines endpoints
  fetchLines: (matId, filters = {}) =>
    GET(`${MAT_TO_SC}/${matId}/fetch-lines/`, filters),
  addLine: (id, data) => POST(`${MAT_TO_SC}/${id}/add-line/`, data),
  updateLine: (lineId, data) => PATCH(`${MAT_TO_SC}/${lineId}/update-line/`, data),
  deleteLine: (lineId) => DELETE(`${MAT_TO_SC}/${lineId}/delete-line/`),
  getLineHistory: (lineId) => GET(`${MAT_TO_SC}/${lineId}/get-line-history/`),
};

// ── Work measurements ──
const MEASUREMENTS = `${C}/measurements`;
export const measurementApi = {
  basePath: MEASUREMENTS,
  list: (filters = {}) => GET(`${MEASUREMENTS}/fetch-measurements/`, filters),
  getUtils: (filters = {}) => GET(`${MEASUREMENTS}/utils/`, filters),
  get: (id) => GET(`${MEASUREMENTS}/${id}/get-measurement/`),
  getById: (id) =>
    GET(`${MEASUREMENTS}/${id}/get-measurement/`).then(unwrapPlanningRecord),
  create: (data) => POST(`${MEASUREMENTS}/create-measurement/`, data),
  update: (id, data) => PATCH(`${MEASUREMENTS}/${id}/update-measurement/`, data),
  remove: (id) => DELETE(`${MEASUREMENTS}/${id}/delete-measurement/`),
  delete: (id) => DELETE(`${MEASUREMENTS}/${id}/delete-measurement/`),
  verify: (id) => POST(`${MEASUREMENTS}/${id}/verify-measurement/`, {}),
  getHistory: (id) => GET(`${MEASUREMENTS}/${id}/get-measurement-history/`),
  getModelHistory: (filters = {}) =>
    GET(`${MEASUREMENTS}/get-measurement-model-history/`, filters),
  physicalProgress: (projectCode) =>
    GET(`${MEASUREMENTS}/physical-progress/`, {
      project_code: projectCode,
      project: projectCode,
    }),
};

// ── Billing finance (retention / advances / escalation) ──
export const retentionApi = {
  list: (filters = {}) => GET(`${C}/retention-ledger/fetch-retention/`, filters),
};
export const advanceApi = {
  list: (filters = {}) => GET(`${C}/advances/fetch-advances/`, filters),
  create: (data) => POST(`${C}/advances/create-advance/`, data),
  update: (id, data) => PATCH(`${C}/advances/${id}/update-advance/`, data),
  remove: (id) => DELETE(`${C}/advances/${id}/delete-advance/`),
  delete: (id) => DELETE(`${C}/advances/${id}/delete-advance/`),
};
export const escalationApi = {
  list: (filters = {}) => GET(`${C}/escalation/fetch-escalations/`, filters),
  compute: (data) => POST(`${C}/escalation/compute-escalation/`, data),
};

// ── Client billing: IPC ──
const IPC = `${C}/ipc`;
export const ipcApi = {
  basePath: IPC,
  list: (filters = {}) => GET(`${IPC}/fetch-ipcs/`, filters),
  getUtils: (filters = {}) => GET(`${IPC}/utils/`, filters),
  get: (id) => GET(`${IPC}/${id}/get-ipc/`),
  getById: (id) => GET(`${IPC}/${id}/get-ipc/`).then(unwrapPlanningRecord),
  create: (data) => POST(`${IPC}/create-ipc/`, data),
  update: (id, data) => PATCH(`${IPC}/${id}/update-ipc/`, data),
  remove: (id) => DELETE(`${IPC}/${id}/delete-ipc/`),
  delete: (id) => DELETE(`${IPC}/${id}/delete-ipc/`),
  submit: (id) => POST(`${IPC}/${id}/submit-ipc/`, {}),
  postReceipt: (id, data) => POST(`${IPC}/${id}/post-receipt/`, data),
  getHistory: (id) => GET(`${IPC}/${id}/get-ipc-history/`),
  getModelHistory: (filters = {}) => GET(`${IPC}/get-ipc-model-history/`, filters),
};

// ── POC revenue recognition (under construction/) ──
const REVREC = `${C}/revenue-recognition`;
export const revenueRecognitionApi = {
  basePath: REVREC,
  list: (filters = {}) => GET(`${REVREC}/fetch-runs/`, filters),
  getUtils: (filters = {}) => GET(`${REVREC}/utils/`, filters),
  get: (id) => GET(`${REVREC}/${id}/get-run/`),
  getById: (id) => GET(`${REVREC}/${id}/get-run/`).then(unwrapPlanningRecord),
  preview: (data) => POST(`${REVREC}/preview/`, data),
  createRun: (data) => POST(`${REVREC}/create-run/`, data),
  update: (id, data) => PATCH(`${REVREC}/${id}/update-run/`, data),
  remove: (id) => DELETE(`${REVREC}/${id}/delete-run/`),
  delete: (id) => DELETE(`${REVREC}/${id}/delete-run/`),
  post: (id) => POST(`${REVREC}/${id}/post-run/`, {}),
  reverse: (id) => POST(`${REVREC}/${id}/reverse-run/`, {}),
  getHistory: (id) => GET(`${REVREC}/${id}/get-run-history/`),
  getModelHistory: (filters = {}) =>
    GET(`${REVREC}/get-run-model-history/`, filters),
};

// ── Subcontractor RA bills ──
const RA = `${C}/ra-bills`;
export const raBillApi = {
  basePath: RA,
  list: (filters = {}) => GET(`${RA}/fetch-ra-bills/`, filters),
  getUtils: (filters = {}) => GET(`${RA}/utils/`, filters),
  get: (id) => GET(`${RA}/${id}/get-ra-bill/`),
  getById: (id) => GET(`${RA}/${id}/get-ra-bill/`).then(unwrapPlanningRecord),
  create: (data) => POST(`${RA}/create-ra-bill/`, data),
  update: (id, data) => PATCH(`${RA}/${id}/update-ra-bill/`, data),
  remove: (id) => DELETE(`${RA}/${id}/delete-ra-bill/`),
  delete: (id) => DELETE(`${RA}/${id}/delete-ra-bill/`),
  submit: (id) => POST(`${RA}/${id}/submit-ra-bill/`, {}),
  pay: (id, data) => POST(`${RA}/${id}/pay-ra-bill/`, data),
  getHistory: (id) => GET(`${RA}/${id}/get-ra-bill-history/`),
  getModelHistory: (filters = {}) =>
    GET(`${RA}/get-ra-bill-model-history/`, filters),
};

// ── Site execution (no GL) ──
export const materialReconciliationApi = {
  list: (filters = {}) => GET(`${C}/material-reconciliation/fetch/`, filters),
  get: (id) => GET(`${C}/material-reconciliation/${id}/get/`),
  create: (data) => POST(`${C}/material-reconciliation/create/`, data),
  remove: (id) => DELETE(`${C}/material-reconciliation/${id}/delete/`),
};
export const equipmentLogApi = {
  list: (filters = {}) => GET(`${C}/equipment-logs/fetch/`, filters),
  create: (data) => POST(`${C}/equipment-logs/create/`, data),
  update: (id, data) => PATCH(`${C}/equipment-logs/${id}/update/`, data),
  remove: (id) => DELETE(`${C}/equipment-logs/${id}/delete/`),
};
export const dprApi = {
  basePath: `${C}/daily-progress-reports`,
  list: (filters = {}) => GET(`${C}/daily-progress-reports/fetch/`, filters),
  getUtils: (filters = {}) => GET(`${C}/daily-progress-reports/utils/`, filters),
  get: (id) => GET(`${C}/daily-progress-reports/${id}/get/`),
  getById: (id) =>
    GET(`${C}/daily-progress-reports/${id}/get/`).then(unwrapPlanningRecord),
  create: (data) => POST(`${C}/daily-progress-reports/create/`, data),
  update: (id, data) => PATCH(`${C}/daily-progress-reports/${id}/update/`, data),
  remove: (id) => DELETE(`${C}/daily-progress-reports/${id}/delete/`),
  delete: (id) => DELETE(`${C}/daily-progress-reports/${id}/delete/`),
  addLine: (id, data) => POST(`${C}/daily-progress-reports/${id}/add-line/`, data),
  submit: (id) => POST(`${C}/daily-progress-reports/${id}/submit/`, {}),
  approve: (id) => POST(`${C}/daily-progress-reports/${id}/approve/`, {}),
  getHistory: (id) => GET(`${C}/daily-progress-reports/${id}/get-history/`),
  getModelHistory: (filters = {}) =>
    GET(`${C}/daily-progress-reports/get-model-history/`, filters),
};
export const productivityNormApi = {
  list: (filters = {}) => GET(`${C}/productivity-norms/fetch/`, filters),
  getUtils: (filters = {}) => GET(`${C}/productivity-norms/utils/`, filters),
  get: (id) => GET(`${C}/productivity-norms/${id}/details/`),
  create: (data) => POST(`${C}/productivity-norms/create/`, data),
  update: (id, data) => PATCH(`${C}/productivity-norms/${id}/update/`, data),
  remove: (id) => DELETE(`${C}/productivity-norms/${id}/delete/`),
  getHistory: (id) => GET(`${C}/productivity-norms/${id}/get-history/`),
  getModelHistory: (filters = {}) =>
    GET(`${C}/productivity-norms/get-model-history/`, filters),
};

// ── Reference-data picker sources (backend lookups) ──
const LOOKUPS = `${C}/lookups`;
export const lookupApi = {
  costCenters: (companyId, search) =>
    GET(`${LOOKUPS}/cost-centers/`, normalizeParams({ company_id: companyId, search })),
  bankAccounts: (companyId, search) =>
    GET(`${LOOKUPS}/bank-accounts/`, normalizeParams({ company_id: companyId, search })),
  subcontractors: (companyId, search) =>
    GET(`${LOOKUPS}/subcontractors/`, normalizeParams({ company_id: companyId, search })),
  boqLines: (projectCodeOrId, search) =>
    GET(`${LOOKUPS}/boq-lines/`, normalizeParams({ project: projectCodeOrId, search })),
};

/** Map a lookup result row ({id, label}) → UniversalSearchableDropdown option. */
export const toOption = (row) => ({
  value: String(row.id),
  label: row.label,
});

// ── Enum option helpers ──
export const CONTRACT_TYPES = [
  'lump_sum',
  'item_rate',
  'cost_plus',
  'epc',
  'percentage_rate',
];
export const VO_TYPES = ['addition', 'omission', 'rate_change', 'extra_item'];
export const VO_LINE_ACTIONS = ['add', 'omit', 'rate_change', 'new_item'];
