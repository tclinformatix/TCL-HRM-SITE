import { createCrudApi, erpHttp } from '@/core';

export const SIGNATORY_ENGINE_BASE_PATH = '/api/system-manager/signatory-engine';
export const SIGNATORY_ENGINE_UTILS_URL = '/api/system-manager/signatory-utils/engine/';

/**
 * Unpack composite dropdown value from `erp_signatory_content_type` into backend query / payload fields.
 *
 * - `tt:<contentTypeId>:<taskTypeId>` -> HRM workflow folded into ContentType picker
 * - `ct:<contentTypeId>` -> Standard ERP Django ContentType
 * - `<numericId>` -> Direct ContentType primary key (deep-link / legacy URL fallback)
 *
 * @param {string|number|null|undefined} value
 * @returns {{ task_content_type: number|string|undefined, task_type: string|undefined }}
 */
export function parseTaskTypeSelection(value) {
  if (value === null || value === undefined || value === '') {
    return { task_content_type: undefined, task_type: undefined };
  }

  const raw = String(value).trim();
  if (!raw) {
    return { task_content_type: undefined, task_type: undefined };
  }

  if (raw.startsWith('tt:')) {
    const rest = raw.slice(3);
    const sepIndex = rest.indexOf(':');
    if (sepIndex !== -1) {
      const ctRaw = rest.slice(0, sepIndex);
      const ttRaw = rest.slice(sepIndex + 1);
      const ctNum = Number(ctRaw);
      return {
        task_content_type: Number.isNaN(ctNum) ? ctRaw : ctNum,
        task_type: ttRaw || undefined,
      };
    }
  }

  if (raw.startsWith('ct:')) {
    const ctRaw = raw.slice(3);
    const ctNum = Number(ctRaw);
    return {
      task_content_type: Number.isNaN(ctNum) ? ctRaw : ctNum,
      task_type: undefined,
    };
  }

  const ctNum = Number(raw);
  return {
    task_content_type: Number.isNaN(ctNum) ? raw : ctNum,
    task_type: undefined,
  };
}

/**
 * Parse a Django DurationField string (`"2 04:30:00"`, `"04:30:00"`, `"1 day, 02:00:00"`)
 * into numeric parts `{ days, hours, minutes, seconds }`.
 *
 * @param {string|null|undefined} durationStr
 * @returns {{ days: number, hours: number, minutes: number, seconds: number }}
 */
export function parseTimeLimit(durationStr) {
  const empty = { days: 0, hours: 0, minutes: 0, seconds: 0 };
  if (!durationStr || typeof durationStr !== 'string') return empty;

  const trimmed = durationStr.trim();
  if (!trimmed) return empty;

  let days = 0;
  let timePart = trimmed;

  // Match "2 days, 04:30:00" / "1 day, 04:30:00"
  const verboseDayMatch = trimmed.match(/^(\d+)\s+days?,?\s+(.+)$/i);
  if (verboseDayMatch) {
    days = parseInt(verboseDayMatch[1], 10) || 0;
    timePart = verboseDayMatch[2].trim();
  } else if (trimmed.includes(' ')) {
    // Match Django default "2 04:30:00"
    const parts = trimmed.split(/\s+/);
    days = parseInt(parts[0], 10) || 0;
    timePart = parts[1] || '00:00:00';
  }

  const [hStr = '0', mStr = '0', sStr = '0'] = timePart.split(':');
  return {
    days: Math.max(0, days),
    hours: Math.max(0, parseInt(hStr, 10) || 0),
    minutes: Math.max(0, parseInt(mStr, 10) || 0),
    seconds: Math.max(0, parseInt(sStr, 10) || 0),
  };
}

/**
 * Format numeric duration parts into a Django DurationField string (`"[D ]HH:MM:SS"`).
 * Returns `null` when all parts are zero.
 *
 * @param {{ days?: number|string, hours?: number|string, minutes?: number|string, seconds?: number|string }} parts
 * @returns {string|null}
 */
export function formatTimeLimit({ days = 0, hours = 0, minutes = 0, seconds = 0 } = {}) {
  const d = Math.max(0, parseInt(days, 10) || 0);
  const h = Math.max(0, parseInt(hours, 10) || 0);
  const m = Math.max(0, parseInt(minutes, 10) || 0);
  const s = Math.max(0, parseInt(seconds, 10) || 0);

  if (d === 0 && h === 0 && m === 0 && s === 0) {
    return null;
  }

  const hh = String(h).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return d > 0 ? `${d} ${hh}:${mm}:${ss}` : `${hh}:${mm}:${ss}`;
}

/**
 * Format a Django DurationField string for human-readable UI display (e.g. `"2d 4h 30m"`).
 *
 * @param {string|null|undefined} durationStr
 * @returns {string}
 */
export function formatTimeLimitDisplay(durationStr) {
  const { days, hours, minutes, seconds } = parseTimeLimit(durationStr);
  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (seconds > 0) parts.push(`${seconds}s`);
  return parts.length > 0 ? parts.join(' ') : 'No Limit';
}

export const signatoryEngineApi = createCrudApi(SIGNATORY_ENGINE_BASE_PATH, {
  client: erpHttp,
  listPath: '/fetch-erp-signatory-engine/',
  detailPath: '/get-erp-signatory-engine/',
  createPath: '/create-erp-signatory-engine/',
  updatePath: '/update-erp-signatory-engine/',
  deletePath: '/delete-erp-signatory-engine/',
  historyPath: '/get-erp-signatory-engine-history/',
  modelHistoryPath: '/get-erp-signatory-engine-model-history/',
  utilsUrl: SIGNATORY_ENGINE_UTILS_URL,
  updateMethod: 'patch',
  transformListParams: (params) => {
    const next = { ...params };
    if (next.task_content_type !== undefined && next.task_content_type !== '') {
      const { task_content_type, task_type } = parseTaskTypeSelection(next.task_content_type);
      if (task_content_type !== undefined) {
        next.task_content_type = task_content_type;
      } else {
        delete next.task_content_type;
      }
      if (task_type !== undefined) {
        next.task_type = task_type;
      }
    }
    return next;
  },
  custom: ({ http }) => ({
    getContentList: () => http.get('/api/system-manager/signatory-utils/content-list/'),
  }),
});

export default signatoryEngineApi;
