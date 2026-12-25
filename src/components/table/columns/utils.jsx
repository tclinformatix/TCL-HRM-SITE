import React from 'react';

const ALIGN_MAP = {
  left: 'start',
  start: 'start',
  center: 'center',
  right: 'end',
  end: 'end',
};

/**
 * Normalizes horizontal alignment strings across TableView (`start`/`end`)
 * and legacy Bootstrap (`left`/`right`) into Bootstrap 5 logical alignment values.
 */
export const normalizeAlign = (align = 'start') =>
  ALIGN_MAP[String(align || 'start').toLowerCase()] || 'start';

/**
 * Produces consistent alignment properties consumed by TableView, CrudSubTable,
 * SubTable, and TreeTableView.
 */
export const buildAlignProps = (align = 'start') => {
  const normalized = normalizeAlign(align);
  return {
    align: normalized,
    headerClassName: `text-${normalized}`,
    className: `text-${normalized}`,
  };
};

export const resolveColumnValue = (row, rawValue, getValue) =>
  typeof getValue === 'function' ? getValue(row, rawValue) : rawValue;

export const resolveNestedPath = (obj, path) => {
  if (!obj || !path) return undefined;
  if (typeof path === 'function') return path(obj);
  if (typeof path !== 'string') return undefined;
  if (!path.includes('.')) return obj[path];
  return path.split('.').reduce((acc, part) => (acc == null ? undefined : acc[part]), obj);
};

export const isEmptyValue = (value) =>
  value === undefined || value === null || value === '';

export const renderEmptyCell = (emptyText = '—') => (
  <span className="text-muted">{emptyText}</span>
);

export const buildDetailHref = ({ basePath, id, companyId, href } = {}) => {
  if (href) return href;
  if (!basePath || isEmptyValue(id)) return undefined;
  const cleanBase = String(basePath).replace(/\/$/, '');
  const query = !isEmptyValue(companyId)
    ? `?company_id=${encodeURIComponent(companyId)}`
    : '';
  return `${cleanBase}/${id}${query}`;
};

/**
 * Base builder shared by all global and module-local column factories.
 * Normalizes alignment, applies optional `getValue` derivation, and merges overrides last.
 *
 * Accepts an optional second `colOverrides` object so factories can preserve exact
 * caller-provided `render`, `width`, `className`, or `align` overrides.
 */
export const defineColumn = (
  { key, label, align = 'start', getValue, render, ...defaults } = {},
  colOverrides = {}
) => {
  const effectiveAlign = colOverrides.align ?? align;
  const alignProps = buildAlignProps(effectiveAlign);

  const column = {
    key,
    label,
    ...alignProps,
    ...defaults,
    ...colOverrides,
    align: alignProps.align,
  };

  if (typeof colOverrides.render === 'function') {
    column.render = colOverrides.render;
    return column;
  }

  if (typeof render === 'function') {
    column.render =
      typeof getValue === 'function'
        ? (rawValue, row, idx) => render(getValue(row, rawValue), row, rawValue, idx)
        : (rawValue, row, idx) => render(rawValue, row, rawValue, idx);
  }

  return column;
};
