import formatDateText from '@/utils/formatDateText';
import { flattenFormFields } from '../form/CrudFormModal';

/**
 * Backend sentinel ID emitted by Accounting / Procurement / Payroll utils endpoints
 * when a company's Accounting Configuration or Chart of Accounts is not yet initialized.
 */
export const SENTINEL_UNCONFIGURED_ID = '-1';

const unwrapListCandidate = (val) => {
  if (Array.isArray(val)) return val;
  if (Array.isArray(val?.results)) return val.results;
  if (Array.isArray(val?.data)) return val.data;
  if (Array.isArray(val?.data?.results)) return val.data.results;
  return [];
};

/**
 * Strips any sentinel placeholder rows (`id === '-1'` or `pk === '-1'`) from a list
 * or paginated wrapper, returning `{ items, hasSentinel }`.
 */
export function stripSentinelRecords(listOrWrapper) {
  const raw = unwrapListCandidate(listOrWrapper);
  let hasSentinel = false;
  const items = [];

  for (const item of raw) {
    const idStr = String(item?.id ?? item?.pk ?? item?.value ?? '');
    if (idStr === SENTINEL_UNCONFIGURED_ID) {
      hasSentinel = true;
    } else if (item != null) {
      items.push(item);
    }
  }

  return { items, hasSentinel };
}

/**
 * Detects whether a lookups payload contains an uninitialized `-1` sentinel marker
 * (either pre-flagged via `noAccountingConfig` / `accountsPlaceholder`, or present
 * in `accounts` or custom `keys`).
 */
export function detectSentinelPlaceholder(lookups, keys = ['accounts']) {
  if (!lookups || typeof lookups !== 'object') return false;
  if (lookups.noAccountingConfig === true || lookups.accountsPlaceholder === true) {
    return true;
  }

  const root = lookups.data && typeof lookups.data === 'object' && !Array.isArray(lookups.data)
    ? lookups.data
    : lookups;

  if (root.noAccountingConfig === true || root.accountsPlaceholder === true) {
    return true;
  }

  return keys.some((key) => stripSentinelRecords(root[key]).hasSentinel);
}

/**
 * Determines whether an API error represents an uninitialized singleton configuration
 * (404 Not Found, or optionally 400 Bad Request when `treat400AsEmpty` is true).
 */
export function isNotFoundConfigError(err, { treat400AsEmpty = false } = {}) {
  if (!err) return false;
  const status = err?.status ?? err?.response?.status;
  if (status === 404) return true;
  if (treat400AsEmpty && status === 400) return true;

  const msg = String(err?.message || err?.detail || '').toLowerCase();
  if (
    msg.includes('404') ||
    msg.includes('not found') ||
    msg.includes('does not exist') ||
    msg.includes('no treasury config')
  ) {
    return true;
  }
  return false;
}

/**
 * Unwraps singleton configuration API responses across all backend shapes:
 * - `{ data: { id, ... } }` -> `{ id, ... }`
 * - `{ id, ... }` -> `{ id, ... }`
 * - `[ { pk, ... } ]` -> `{ pk, ... }`
 * - `null` / `undefined` / `[]` / `{}` / `{ data: null }` -> `null`
 */
export function unwrapConfigRecord(res) {
  if (res == null) return null;

  let candidate = res;
  if (Array.isArray(candidate)) {
    candidate = candidate[0] ?? null;
  } else if (candidate && typeof candidate === 'object' && 'data' in candidate) {
    if (Array.isArray(candidate.data)) {
      candidate = candidate.data[0] ?? null;
    } else if (candidate.data && typeof candidate.data === 'object') {
      candidate = candidate.data;
    } else if (candidate.data == null) {
      return null;
    }
  } else if (Array.isArray(candidate?.results)) {
    candidate = candidate.results[0] ?? null;
  }

  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    return null;
  }

  if (Object.keys(candidate).length === 0) {
    return null;
  }

  return candidate;
}

/**
 * Unwraps bundled lookup responses (`{ data: { accounts, journals, ... } }` or flat object)
 * and strips any `-1` sentinel rows from `accounts` while preserving `hasSentinel`.
 */
export function unwrapConfigLookups(res) {
  if (!res || typeof res !== 'object') return {};
  const raw =
    res.data && typeof res.data === 'object' && !Array.isArray(res.data)
      ? res.data
      : res;

  if (raw.accounts !== undefined) {
    const { items, hasSentinel } = stripSentinelRecords(raw.accounts);
    return {
      ...raw,
      accounts: items,
      ...(hasSentinel ? { accountsPlaceholder: true, noAccountingConfig: true } : {}),
    };
  }

  return raw;
}

const formatAccountLabel = (a) =>
  a?.code && a?.name ? `${a.code} - ${a.name}` : a?.name || a?.label || String(a?.id ?? '');

const formatJournalLabel = (j) => {
  if (j?.code && j?.name) return `${j.code} - ${j.name}`;
  if (j?.name && j?.category) return `${j.name} (${j.category})`;
  return j?.name || j?.label || String(j?.id ?? '');
};

/**
 * Built-in option builders for System B / bundled ERP lookup payloads
 * (`account`, `accounts`, `journal`, `costCenter`, `warehouse`, `bankAccount`).
 */
export const CONFIG_LOOKUP_BUILDERS = {
  account: (lookups, field) => {
    const { items } = stripSentinelRecords(lookups?.accounts);
    const allowedTypes = lookups?.account_rules?.[field?.name];
    return items
      .filter((a) => !allowedTypes || allowedTypes.includes(a.account_type))
      .map((a) => ({ value: String(a.id), label: formatAccountLabel(a), raw: a }));
  },
  accounts: (lookups, field) => CONFIG_LOOKUP_BUILDERS.account(lookups, field),
  journal: (lookups) => {
    const raw = unwrapListCandidate(lookups?.journals ?? lookups?.journal);
    return raw.map((j) => ({ value: String(j.id), label: formatJournalLabel(j), raw: j }));
  },
  costCenter: (lookups) => {
    const raw = unwrapListCandidate(lookups?.cost_centers);
    return raw.map((c) => ({
      value: String(c.id),
      label: c.cost_center_name || c.name || String(c.id),
      raw: c,
    }));
  },
  warehouse: (lookups) => {
    const raw = unwrapListCandidate(lookups?.warehouses);
    return raw.map((w) => ({
      value: String(w.id),
      label: w.code && w.name ? `${w.code} - ${w.name}` : w.name || String(w.id),
      raw: w,
    }));
  },
  bankAccount: (lookups) => {
    const raw = unwrapListCandidate(lookups?.bank_accounts);
    return raw.map((b) => ({
      value: String(b.id),
      label: b.account_number
        ? `${b.account_name || b.name || ''} (${b.account_number})`.trim()
        : b.account_name || b.name || String(b.id),
      raw: b,
    }));
  },
};

/**
 * Resolves options for a declarative config field from:
 * 1. `field.options` (static array or function `(lookups, ctx) => [...]`)
 * 2. `field.lookupKind` (`'account' | 'accounts' | 'journal' | 'costCenter' | 'warehouse' | 'bankAccount'`)
 */
export function buildConfigLookupOptions(lookups = {}, field = {}, ctx = {}) {
  if (!field) return [];
  if (typeof field.options === 'function') {
    const computed = field.options(lookups, ctx);
    return Array.isArray(computed) ? computed : [];
  }
  if (Array.isArray(field.options)) {
    return field.options;
  }
  if (field.lookupKind && typeof CONFIG_LOOKUP_BUILDERS[field.lookupKind] === 'function') {
    return CONFIG_LOOKUP_BUILDERS[field.lookupKind](lookups, field);
  }
  return [];
}

/**
 * Resolves a formConfig (either static object or factory function) and enriches fields
 * declaring `lookupKind` or lookup-aware `options` functions with concrete options arrays.
 */
export function resolveFormConfigWithLookups(formConfig, ctx = {}) {
  const rawConfig =
    typeof formConfig === 'function' ? formConfig(ctx) || {} : formConfig || {};
  const { lookups = {} } = ctx;

  const enrichField = (field) => {
    if (!field) return field;
    const usesBundledOptions =
      Boolean(field.lookupKind) || typeof field.options === 'function';
    if (!usesBundledOptions) return field;

    const resolvedOpts = buildConfigLookupOptions(lookups, field, ctx);
    return {
      ...field,
      options: resolvedOpts,
    };
  };

  return {
    ...rawConfig,
    ...(Array.isArray(rawConfig.fields)
      ? { fields: rawConfig.fields.map(enrichField) }
      : {}),
    ...(Array.isArray(rawConfig.sections)
      ? {
          sections: rawConfig.sections.map((section) =>
            section && Array.isArray(section.fields)
              ? { ...section, fields: section.fields.map(enrichField) }
              : section
          ),
        }
      : {}),
  };
}

/**
 * Resolves the human-readable View-mode display value for any declarative field descriptor.
 */
export function resolveConfigReadValue(field, record, { lookups = {}, options = [] } = {}) {
  if (!field) return '—';
  const raw = record?.[field.name];

  if (typeof field.readRender === 'function') {
    return field.readRender(record, { value: raw, lookups, options, field });
  }

  if (field.displayKey && record?.[field.displayKey] !== undefined && record?.[field.displayKey] !== null && record?.[field.displayKey] !== '') {
    return record[field.displayKey];
  }

  // Multi-value / checkbox list fields
  if (
    field.type === 'searchableCheckboxList' ||
    field.type === 'multiSelect' ||
    field.type === 'checkboxGroup' ||
    Array.isArray(raw)
  ) {
    const namedList = record?.[`${field.name}_names`];
    if (Array.isArray(namedList) && namedList.length > 0) {
      return namedList.join(', ');
    }
    if (Array.isArray(raw) && raw.length > 0) {
      const resolved = raw.map((id) => {
        if (id && typeof id === 'object') {
          return id.code && id.name ? `${id.code} - ${id.name}` : id.name || id.label || String(id.id ?? '');
        }
        const opt = options.find((o) => String(o.value) === String(id));
        return opt?.label || String(id);
      });
      return resolved.join(', ');
    }
    return '—';
  }

  // Boolean / switch / checkbox
  if (field.type === 'switch' || field.type === 'checkbox') {
    if (raw === undefined || raw === null) return '—';
    return raw ? (field.trueLabel || 'Yes') : (field.falseLabel || 'No');
  }

  // Date field
  if (field.type === 'date') {
    return raw ? formatDateText(raw) : '—';
  }

  // Dropdown / select / lookup fields
  const directDisplay =
    record?.[`${field.name}_name`] ??
    record?.[`${field.name}_label`] ??
    record?.[`${field.name}_display`];
  if (directDisplay !== undefined && directDisplay !== null && directDisplay !== '') {
    return directDisplay;
  }

  if (raw && typeof raw === 'object') {
    return raw.code && raw.name
      ? `${raw.code} - ${raw.name}`
      : raw.name || raw.label || raw.title || String(raw.id ?? '—');
  }

  if (options.length > 0 && raw !== undefined && raw !== null && raw !== '') {
    const match = options.find((o) => String(o.value) === String(raw));
    if (match?.label) return match.label;
  }

  if (raw === undefined || raw === null || raw === '') {
    return '—';
  }

  return String(raw);
}

/**
 * Checks whether a resolved formConfig contains any fields.
 */
export function hasFormFields(formConfig) {
  return flattenFormFields(formConfig).length > 0;
}
