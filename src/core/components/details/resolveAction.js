import { CANONICAL_ACTIONS } from './canonicalActions';

/**
 * Extracts creator / maker user ID from standard ERP/HRM record shapes.
 */
function resolveMakerId(record, makerChecker) {
  if (!record || typeof record !== 'object') return null;
  const fields =
    typeof makerChecker === 'object' && Array.isArray(makerChecker.fields)
      ? makerChecker.fields
      : typeof makerChecker === 'object' && makerChecker.field
      ? [makerChecker.field]
      : ['created_by_id', 'created_by', 'submitted_by_id', 'submitted_by', 'maker_id', 'maker'];

  for (const field of fields) {
    const val = record[field];
    if (val === undefined || val === null || val === '') continue;
    if (typeof val === 'object') {
      const nested = val.user_id ?? val.id ?? val.pk;
      if (nested !== undefined && nested !== null && nested !== '') return String(nested);
    } else {
      return String(val);
    }
  }
  return null;
}

/**
 * Resolves whether an action should be visible and enabled for a given record.
 * Evaluates:
 *   1. Handler / click / href availability
 *   2. RBAC permission (supporting cross-feature `feature` lookup via `canByFeature`)
 *   3. Declarative `visible`, `visibleWhen`, and `hidden` predicates
 *   4. Backend explicit flag (e.g. record.can_submit) vs `statusFallback`
 *   5. Disabled state (`disabled`, `disabledReason`, `tooltip`, and `makerChecker` self-approval guard)
 *
 * @param {string|object} actionConfig - Key in CANONICAL_ACTIONS or custom action object
 * @param {object} context
 * @param {object} context.record - The entity record (has status, can_*, etc.)
 * @param {Record<string, boolean>} [context.can={}] - User's camelCase permissions
 * @param {Record<string, Record<string, boolean>>} [context.canByFeature] - Optional cross-feature permission map
 * @param {Record<string, Function>} [context.handlers={}] - Available action handlers
 * @param {string|number} [context.currentUserId] - Logged-in user ID for maker-checker enforcement
 * @returns {object|null} Resolved action descriptor or null if not visible
 */
export function resolveAction(
  actionConfig,
  { record = {}, can = {}, canByFeature = null, handlers = {}, currentUserId = null } = {}
) {
  const base =
    typeof actionConfig === 'string'
      ? CANONICAL_ACTIONS[actionConfig]
      : { ...(CANONICAL_ACTIONS[actionConfig?.key] || {}), ...actionConfig };

  if (!base) return null;

  const actionKey = base.key;
  const handler = handlers[actionKey] || base.handler;

  // If no handler is provided and it's not a declarative trigger (like modal opener), skip
  if (!handler && !base.onClick && !base.href) {
    return null;
  }

  const evalCtx = { record, can, canByFeature, handlers, currentUserId };

  // 1. RBAC Permission check (Strict fail-closed; supports cross-feature `feature` permissions)
  const permKey = base.permission;
  const effectiveCan =
    base.feature && canByFeature && canByFeature[base.feature]
      ? canByFeature[base.feature]
      : can;

  if (permKey && effectiveCan && Object.keys(effectiveCan).length > 0) {
    const camelPerm = permKey.includes('-')
      ? permKey.replace(/-([a-z])/g, (g) => g[1].toUpperCase())
      : permKey.includes('_')
      ? permKey.replace(/_([a-z])/g, (g) => g[1].toUpperCase())
      : permKey;
    if (!effectiveCan[permKey] && !effectiveCan[camelPerm]) {
      return null;
    }
  }

  // 2. Explicit `visible`, `visibleWhen`, and `hidden` predicates
  if (base.visible !== undefined) {
    const isVis = typeof base.visible === 'function' ? base.visible(record, evalCtx) : base.visible;
    if (!isVis) return null;
  }

  if (typeof base.visibleWhen === 'function') {
    if (!base.visibleWhen(record, evalCtx)) return null;
  }

  if (base.hidden !== undefined) {
    const isHid = typeof base.hidden === 'function' ? base.hidden(record, evalCtx) : base.hidden;
    if (isHid) return null;
  }

  // 3. Explicit Record Flag vs Status Fallback
  // Only evaluate recordKey / statusFallback if neither `visible` nor `visibleWhen` explicitly governed visibility,
  // OR if `recordKey` is explicitly present on the record.
  const hasCustomVisibility = base.visible !== undefined || typeof base.visibleWhen === 'function';
  if (!hasCustomVisibility) {
    let isRecordAllowed = true;
    if (base.recordKey && record[base.recordKey] !== undefined) {
      isRecordAllowed = Boolean(record[base.recordKey]);
    } else if (typeof base.statusFallback === 'function') {
      isRecordAllowed = Boolean(base.statusFallback(record?.status));
    }
    if (!isRecordAllowed) {
      return null;
    }
  }

  // 4. Disabled state & Maker-Checker guard
  let disabled =
    typeof base.disabled === 'function'
      ? Boolean(base.disabled(record, evalCtx))
      : Boolean(base.disabled);

  let disabledReason =
    typeof base.disabledReason === 'function'
      ? base.disabledReason(record, evalCtx)
      : base.disabledReason || '';

  const tooltip =
    typeof base.tooltip === 'function'
      ? base.tooltip(record, evalCtx)
      : base.tooltip || '';

  if (!disabled && base.makerChecker && currentUserId !== null && currentUserId !== undefined && currentUserId !== '') {
    const makerId = resolveMakerId(record, base.makerChecker);
    if (makerId && String(makerId) === String(currentUserId)) {
      disabled = true;
      disabledReason =
        (typeof base.makerChecker === 'object' && base.makerChecker.message) ||
        'Maker cannot approve or verify their own record.';
    }
  }

  return {
    ...base,
    handler: handler || base.onClick,
    placement: base.placement || 'dropdown',
    disabled,
    disabledReason: disabledReason || (disabled ? tooltip : ''),
    tooltip: (disabled ? disabledReason || tooltip : tooltip) || '',
  };
}

/**
 * Splits a list of action keys or action objects into primary (outside) and dropdown (menu) actions.
 *
 * @param {Array<string|object>} actions
 * @param {object} context
 * @returns {{ primaryActions: Array<object>, dropdownActions: Array<object> }}
 */
export function partitionActions(actions = [], context = {}) {
  const primaryActions = [];
  const dropdownActions = [];

  actions.forEach((act) => {
    const resolved = resolveAction(act, context);
    if (!resolved) return;

    if (resolved.placement === 'primary') {
      primaryActions.push(resolved);
    } else {
      dropdownActions.push(resolved);
    }
  });

  return { primaryActions, dropdownActions };
}

export default resolveAction;
