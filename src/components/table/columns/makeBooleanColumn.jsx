import { makeBadgeColumn } from './makeBadgeColumn';
import { makeTextColumn } from './makeTextColumn';
import { isEmptyValue } from './utils';

const normalizeBooleanKey = (val) => {
  if (isEmptyValue(val)) return undefined;
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (typeof val === 'number') return val ? 'true' : 'false';
  const normalized = String(val).trim().toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes' || normalized === 'active') {
    return 'true';
  }
  if (normalized === 'false' || normalized === '0' || normalized === 'no' || normalized === 'inactive') {
    return 'false';
  }
  return Boolean(val) ? 'true' : 'false';
};

/**
 * Standardized boolean column factory rendering Yes/No or Active/Inactive pills
 * (or plain text with `asBadge: false`).
 */
export const makeBooleanColumn = ({
  key,
  label,
  trueLabel = 'Yes',
  falseLabel = 'No',
  trueVariant = 'success',
  falseVariant = 'secondary',
  align = 'center',
  pill = true,
  asBadge = true,
  emptyText = '—',
  getValue,
  ...colOverrides
} = {}) => {
  const resolveBoolKey = (row, rawValue) => {
    const val = typeof getValue === 'function' ? getValue(row, rawValue) : rawValue;
    return normalizeBooleanKey(val);
  };

  if (!asBadge) {
    return makeTextColumn({
      key,
      label,
      align,
      emptyText,
      getValue: (row, rawValue) => {
        const boolKey = resolveBoolKey(row, rawValue);
        if (!boolKey) return undefined;
        return boolKey === 'true' ? trueLabel : falseLabel;
      },
      ...colOverrides,
    });
  }

  return makeBadgeColumn({
    key,
    label,
    align,
    pill,
    emptyText,
    labelMap: { true: trueLabel, false: falseLabel },
    variantMap: { true: trueVariant, false: falseVariant },
    getValue: resolveBoolKey,
    ...colOverrides,
  });
};
