export const PRICE_LIST_KIND_OPTIONS = [
  { value: 'SALES', label: 'Sales' },
  { value: 'TRANSFER', label: 'Internal transfer (own projects)' },
  { value: 'INTERCOMPANY', label: 'Inter-company' },
];

export const PRICE_LIST_KIND_LABELS = Object.fromEntries(
  PRICE_LIST_KIND_OPTIONS.map((opt) => [opt.value, opt.label])
);

export const PRICE_LIST_STATUS_STYLE = {
  DRAFT: { bg: 'soft-secondary', text: 'text-secondary', label: 'Draft' },
  PENDING_APPROVAL: {
    bg: 'soft-warning',
    text: 'text-warning',
    label: 'Pending approval',
  },
  APPROVED: { bg: 'soft-success', text: 'text-success', label: 'Approved' },
  REJECTED: { bg: 'soft-danger', text: 'text-danger', label: 'Rejected' },
  SUPERSEDED: { bg: 'soft-dark', text: 'text-dark', label: 'Superseded' },
};

export const PRICE_LIST_SCOPE_LABELS = {
  ALL: 'All customers',
  GROUP: 'Customer group',
  CUSTOMER: 'Specific customer',
};

export function todayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatMoney(value) {
  if (value == null || value === '') return '৳ 0.00';
  const num = Number(value);
  if (!Number.isFinite(num)) return String(value);
  return `৳ ${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(value) {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function isPriceListEditable(record) {
  if (!record) return false;
  if (typeof record.is_editable === 'boolean') return record.is_editable;
  const status = String(record.status || '').toUpperCase();
  return status === 'DRAFT' || status === 'REJECTED';
}

export function isPriceListDraft(record) {
  return String(record?.status || '').toUpperCase() === 'DRAFT';
}

export function isPriceListLatestApproved(record) {
  if (!record) return false;
  if (String(record.status || '').toUpperCase() !== 'APPROVED') return false;
  const versions = Array.isArray(record.versions) ? record.versions : [];
  return !versions.some((v) => Number(v?.version) > Number(record.version));
}

export function describePriceListScope(record) {
  if (!record) return '—';
  if (record.customer_name) return `Customer: ${record.customer_name}`;
  if (record.customer_group_name) {
    return `Group: ${record.customer_group_name}`;
  }
  return PRICE_LIST_SCOPE_LABELS[record.scope] || 'All customers';
}
