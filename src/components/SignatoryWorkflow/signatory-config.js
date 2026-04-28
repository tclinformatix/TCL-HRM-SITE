/**
 * Signatory Workflow Configuration
 * Canonical contract for signatory workflow across voucher, budgeting, asset-request
 */

export const SIGNATORY_ACTIONS = [
  { key: 'approve', actionName: 'Approve', variant: 'success', label: 'approved' },
  { key: 'reject', actionName: 'Reject', variant: 'danger', label: 'rejected' },
  { key: 'overrideApprove', actionName: 'Override Approve', variant: 'success', label: 'override approved' },
  { key: 'overrideReject', actionName: 'Override Reject', variant: 'danger', label: 'override rejected' },
]

export const COMMENT_REQUIRED = new Set(['reject', 'overrideReject'])
export const SIGNATORY_KEYS = new Set(SIGNATORY_ACTIONS.map((a) => a.key))

export const STATUS_MAP = {
  Pending: { bg: 'warning', text: 'dark', icon: 'solar:clock-circle-broken' },
  Approved: { bg: 'success', text: 'white', icon: 'solar:check-circle-broken' },
  Rejected: { bg: 'danger', text: 'white', icon: 'solar:close-circle-broken' },
  default: { bg: 'secondary', text: 'white', icon: 'solar:question-circle-broken' },
}

export const getStatus = (s) => STATUS_MAP[s] ?? STATUS_MAP.default

/**
 * Canonical data shape for signatory layer
 * Required fields across all consumers:
 * - pk: unique approval record ID
 * - status: 'Pending', 'Approved', or 'Rejected'
 * - layer_final_status: final status of the layer
 * - sequence_approver_informtion: { full_name, id, comments, ... }
 * - can_approve: { can_action: bool, message?: string }
 * - can_override: { can_override: bool }
 * - action_at: timestamp of last action
 * - comments: optional comment
 */
export const normalizeEmployeeGroup = (group) => {
  if (Array.isArray(group)) return group.filter(Boolean)
  if (!group || typeof group !== 'object') return []

  return Object.values(group)
    .flatMap((value) => (Array.isArray(value) ? value : value ? [value] : []))
    .filter(Boolean)
}
