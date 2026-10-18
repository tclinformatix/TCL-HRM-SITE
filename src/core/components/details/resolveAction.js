import { CANONICAL_ACTIONS } from './canonicalActions';

/**
 * Resolves whether an action should be visible and enabled for a given record.
 * Evaluates:
 *   1. RBAC permission
 *   2. Backend explicit flag (e.g. record.can_submit) if present
 *   3. Status fallback function if backend flag is absent
 *
 * @param {string|object} actionConfig - Key in CANONICAL_ACTIONS or custom action object
 * @param {object} context
 * @param {object} context.record - The entity record (has status, can_*, etc.)
 * @param {Record<string, boolean>} [context.can={}] - User's camelCase permissions
 * @param {Record<string, Function>} [context.handlers={}] - Available action handlers
 * @returns {object|null} Resolved action descriptor or null if not visible
 */
export function resolveAction(actionConfig, { record = {}, can = {}, handlers = {} } = {}) {
  const base = typeof actionConfig === 'string'
    ? CANONICAL_ACTIONS[actionConfig]
    : { ...(CANONICAL_ACTIONS[actionConfig?.key] || {}), ...actionConfig };

  if (!base) return null;

  const actionKey = base.key;
  const handler = handlers[actionKey] || base.handler;

  // If no handler is provided and it's not a declarative trigger (like modal opener), skip
  if (!handler && !base.onClick && !base.href) {
    return null;
  }

  // 1. RBAC Permission check (Strict fail-closed: requires affirmative permission when permissions are evaluated)
  const permKey = base.permission;
  if (permKey && can && Object.keys(can).length > 0) {
    const camelPerm = permKey.includes('-')
      ? permKey.replace(/-([a-z])/g, (g) => g[1].toUpperCase())
      : permKey;
    if (!can[permKey] && !can[camelPerm]) {
      return null;
    }
  }

  // 2. Explicit Record Flag vs Status Fallback
  let isRecordAllowed = true;
  if (base.recordKey && record[base.recordKey] !== undefined) {
    isRecordAllowed = Boolean(record[base.recordKey]);
  } else if (typeof base.statusFallback === 'function') {
    isRecordAllowed = Boolean(base.statusFallback(record?.status));
  }

  if (!isRecordAllowed) {
    return null;
  }

  return {
    ...base,
    handler: handler || base.onClick,
    placement: base.placement || 'dropdown',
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
