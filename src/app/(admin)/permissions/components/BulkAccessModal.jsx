'use client'

import { useEffect, useMemo, useState } from 'react'
import { Badge, Form, Nav, Spinner } from 'react-bootstrap'

import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'

import { bulkPermissionApi } from '../utils/permissionApi'

const COPY = {
  user: { singular: 'employee', plural: 'employees', all: 'All employees' },
  role: { singular: 'role', plural: 'roles', all: 'All roles' },
}

const counted = (count, singular, plural) => `${count ?? 0} ${count === 1 ? singular : plural}`

const endpointFor = (targetType, mode) => {
  if (targetType === 'user') {
    return mode === 'revoke' ? bulkPermissionApi.revokeAllUsers : bulkPermissionApi.grantAllUsers
  }
  return mode === 'revoke' ? bulkPermissionApi.revokeAllRoles : bulkPermissionApi.grantAllRoles
}

/**
 * Grant every permission to, or revoke every permission from, employees or roles.
 *
 * Nothing is sent blind: each change of mode, target or option re-runs a dry
 * run, and the impact it returns is what the submit button acts on. Targeting
 * everyone additionally asks for a typed phrase (enforced by the server too),
 * and every run leaves a restore point that the operations log can undo.
 *
 * @param {'user'|'role'} targetType
 * @param {Array} selectedIds - usernames / employee ids, or role ids
 * @param {boolean} allowAll - offer "all employees / all roles" as a target
 */
const BulkAccessModal = ({
  show,
  onHide,
  targetType = 'user',
  initialMode = 'grant',
  initialTargetAll = false,
  selectedIds = [],
  selectedNames = [],
  allowAll = true,
  canGrant = true,
  canRevoke = true,
  onDone,
}) => {
  const copy = COPY[targetType]
  const isUser = targetType === 'user'
  const hasSelection = selectedIds.length > 0

  const [mode, setMode] = useState(initialMode)
  const [targetAll, setTargetAll] = useState(false)
  const [liftDenies, setLiftDenies] = useState(false)
  const [includeRoles, setIncludeRoles] = useState(true)
  const [includeDefaults, setIncludeDefaults] = useState(false)
  const [includeSystemRoles, setIncludeSystemRoles] = useState(false)
  const [reason, setReason] = useState('')
  const [confirmText, setConfirmText] = useState('')
  const [preview, setPreview] = useState(null)
  const [previewing, setPreviewing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!show) return
    setMode(canGrant ? initialMode : 'revoke')
    setTargetAll(allowAll && (initialTargetAll || !hasSelection))
    setLiftDenies(false)
    setIncludeRoles(true)
    setIncludeDefaults(false)
    setIncludeSystemRoles(false)
    setReason('')
    setConfirmText('')
    setPreview(null)
    setError('')
  }, [show, initialMode, initialTargetAll, allowAll, hasSelection, canGrant])

  const isRevoke = mode === 'revoke'

  const body = useMemo(() => {
    if (isUser) {
      return {
        user_ids: targetAll ? [] : selectedIds,
        all_employees: targetAll,
        options: isRevoke
          ? { include_roles: includeRoles, include_defaults: includeRoles && includeDefaults }
          : { lift_denies: liftDenies },
      }
    }
    return {
      role_ids: targetAll ? [] : selectedIds,
      all_roles: targetAll,
      options: { include_system_roles: includeSystemRoles },
    }
  }, [isUser, isRevoke, targetAll, selectedIds, includeRoles, includeDefaults, liftDenies, includeSystemRoles])

  const requestKey = JSON.stringify([targetType, mode, body])

  // Live impact preview. Debounced so flipping several switches costs one call.
  useEffect(() => {
    if (!show) return undefined
    const [type, currentMode, payload] = JSON.parse(requestKey)
    const empty = type === 'user' ? !payload.all_employees && !payload.user_ids.length : !payload.all_roles && !payload.role_ids.length
    if (empty) {
      setPreview(null)
      return undefined
    }

    let cancelled = false
    setPreviewing(true)
    setError('')
    const timer = setTimeout(async () => {
      try {
        const data = await endpointFor(type, currentMode)({ ...payload, dry_run: true })
        if (!cancelled) setPreview(data)
      } catch (err) {
        if (!cancelled) {
          setPreview(null)
          setError(err.message || 'Could not preview this change.')
        }
      } finally {
        if (!cancelled) setPreviewing(false)
      }
    }, 250)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [show, requestKey])

  const impact = preview?.impact
  const phrase = preview?.confirmation_phrase
  const subjectCount = impact?.subjects ?? 0

  const submitDisabled =
    submitting ||
    previewing ||
    !preview ||
    subjectCount === 0 ||
    (isRevoke && !reason.trim()) ||
    Boolean(phrase && confirmText.trim() !== phrase)

  const handleSubmit = async (event) => {
    event?.preventDefault?.()
    if (submitDisabled) return
    setSubmitting(true)
    setError('')
    try {
      const result = await endpointFor(targetType, mode)({
        ...body,
        reason: reason.trim(),
        confirm_text: confirmText.trim(),
      })
      const operation = result?.data
      showToast(
        `${isRevoke ? 'Revoked all permissions from' : 'Granted all permissions to'} ${counted(
          operation?.summary?.subjects ?? subjectCount,
          copy.singular,
          copy.plural,
        )}. Restore point #${operation?.id} saved.`,
        'success',
      )
      onDone?.(operation)
      onHide()
    } catch (err) {
      setError(err.message || 'The bulk change failed.')
    } finally {
      setSubmitting(false)
    }
  }

  const renderImpact = () => {
    if (!impact) return null
    const subjects = <strong>{counted(impact.subjects, copy.singular, copy.plural)}</strong>

    if (isUser && !isRevoke) {
      return (
        <>
          <div>
            {subjects} will hold all <strong>{impact.permissions_total}</strong> permissions —{' '}
            <strong>{impact.to_grant}</strong> new direct grant{impact.to_grant === 1 ? '' : 's'}.
          </div>
          {impact.denies > 0 &&
            (liftDenies ? (
              <div className="mt-1">{impact.denies} explicit deny rule(s) will be lifted.</div>
            ) : (
              <div className="mt-1 text-warning">
                {impact.denies} explicit deny rule(s) stay in force and still block those actions.
              </div>
            ))}
        </>
      )
    }

    if (isUser) {
      return (
        <>
          <div>
            <strong>{impact.grants_to_remove}</strong> direct grant{impact.grants_to_remove === 1 ? '' : 's'}
            {includeRoles && (
              <>
                {' '}
                and <strong>{impact.roles_to_remove}</strong> role assignment{impact.roles_to_remove === 1 ? '' : 's'}
              </>
            )}{' '}
            will be removed from {subjects}.
          </div>
          {includeRoles && !includeDefaults && impact.default_role_holders > 0 && (
            <div className="mt-1">Default permissions are kept for the {impact.default_role_holders} who hold them.</div>
          )}
          {includeRoles && includeDefaults && (
            <div className="mt-1 text-danger fw-semibold">
              Default permissions are removed too — these employees lose their workspace, leave, loan and payslip
              access.
            </div>
          )}
          {impact.denies_kept > 0 && <div className="mt-1">{impact.denies_kept} explicit deny rule(s) are kept.</div>}
        </>
      )
    }

    if (!isRevoke) {
      return (
        <div>
          {subjects} will hold all <strong>{impact.permissions_total}</strong> permissions —{' '}
          <strong>{impact.to_grant}</strong> new.
        </div>
      )
    }
    return (
      <div>
        <strong>{impact.permissions_to_remove}</strong> permission{impact.permissions_to_remove === 1 ? '' : 's'} will be
        removed from {subjects}. Members keep the role but gain nothing from it.
      </div>
    )
  }

  const shownSubjects = preview?.subjects ?? []
  const skipped = preview?.skipped ?? []

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={`${isRevoke ? 'Revoke' : 'Grant'} All Permissions`}
      onSubmit={handleSubmit}
      submitLabel={isRevoke ? 'Revoke all' : 'Grant all'}
      submitVariant={isRevoke ? 'danger' : 'primary'}
      submitIcon={isRevoke ? 'solar:shield-cross-broken' : 'solar:shield-check-broken'}
      submitting={submitting}
      submitDisabled={submitDisabled}
      size="lg">
      {error && <div className="alert alert-danger fs-13 py-2">{error}</div>}

      {canGrant && canRevoke && (
        <Nav variant="pills" className="mb-3 gap-2">
          <Nav.Item>
            <Nav.Link active={!isRevoke} onClick={() => setMode('grant')} className="fs-13 py-1 px-3">
              Grant all
            </Nav.Link>
          </Nav.Item>
          <Nav.Item>
            <Nav.Link active={isRevoke} onClick={() => setMode('revoke')} className="fs-13 py-1 px-3">
              Revoke all
            </Nav.Link>
          </Nav.Item>
        </Nav>
      )}

      <div className="bg-light-subtle border rounded-3 p-3 mb-3">
        <div className="fw-semibold fs-12 text-uppercase text-muted mb-2">Apply to</div>
        {allowAll && hasSelection ? (
          <div className="d-flex gap-3 mb-2">
            <Form.Check
              type="radio"
              id="bulk-target-selected"
              name="bulk-target"
              label={`Selected ${copy.plural} (${selectedIds.length})`}
              checked={!targetAll}
              onChange={() => setTargetAll(false)}
            />
            <Form.Check
              type="radio"
              id="bulk-target-all"
              name="bulk-target"
              label={copy.all}
              checked={targetAll}
              onChange={() => setTargetAll(true)}
            />
          </div>
        ) : (
          <div className="fs-13 fw-semibold mb-2">
            {targetAll ? copy.all : counted(selectedIds.length, copy.singular, copy.plural)}
          </div>
        )}

        <div className="d-flex flex-wrap gap-1 align-items-center">
          {previewing && <Spinner animation="border" size="sm" className="text-muted me-1" />}
          {(targetAll ? shownSubjects.map((s) => s.name) : selectedNames.length ? selectedNames : shownSubjects.map((s) => s.name))
            .slice(0, 12)
            .map((name, index) => (
              <Badge key={`${name}-${index}`} bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-11">
                {name}
              </Badge>
            ))}
          {subjectCount > 12 && <span className="text-muted fs-11">+{subjectCount - 12} more</span>}
        </div>
      </div>

      <div className="mb-3">
        <div className="fw-semibold fs-12 text-uppercase text-muted mb-2">Options</div>
        {isUser && !isRevoke && (
          <Form.Check
            type="switch"
            id="bulk-lift-denies"
            label="Also lift explicit deny rules"
            checked={liftDenies}
            onChange={(e) => setLiftDenies(e.target.checked)}
          />
        )}
        {isUser && isRevoke && (
          <>
            <Form.Check
              type="switch"
              id="bulk-include-roles"
              label="Also remove role assignments"
              checked={includeRoles}
              onChange={(e) => setIncludeRoles(e.target.checked)}
            />
            <Form.Check
              type="switch"
              id="bulk-include-defaults"
              label="Also remove default permissions (workspace, leave, loans, payslips)"
              checked={includeRoles && includeDefaults}
              disabled={!includeRoles}
              onChange={(e) => setIncludeDefaults(e.target.checked)}
            />
            <div className="text-muted fs-12 mt-1">Explicit deny rules are always kept.</div>
          </>
        )}
        {!isUser && (
          <Form.Check
            type="switch"
            id="bulk-include-system-roles"
            label="Include system roles (such as the default employee role)"
            checked={includeSystemRoles}
            onChange={(e) => setIncludeSystemRoles(e.target.checked)}
          />
        )}
      </div>

      <Form.Group className="mb-3">
        <Form.Label className="fw-semibold fs-12">
          Reason {isRevoke ? <span className="text-danger">*</span> : <span className="text-muted">(optional)</span>}
        </Form.Label>
        <Form.Control
          size="sm"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={isRevoke ? 'e.g. Employee offboarding' : 'e.g. Temporary system administrator'}
        />
      </Form.Group>

      {impact && (
        <div className={`alert fs-13 py-2 ${isRevoke ? 'alert-danger' : 'alert-success'}`}>
          <div className="fw-semibold mb-1 d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:danger-circle-broken" className="fs-16" />
            Impact
          </div>
          {renderImpact()}
        </div>
      )}

      {skipped.length > 0 && (
        <div className="alert alert-warning fs-12 py-2">
          <div className="fw-semibold mb-1">
            {preview.skipped_count} skipped
          </div>
          <ul className="mb-0 ps-3">
            {skipped.slice(0, 8).map((item) => (
              <li key={`${item.id}-${item.reason}`}>
                {item.name || item.id} — {item.reason}
              </li>
            ))}
            {preview.skipped_count > 8 && <li>…and {preview.skipped_count - 8} more</li>}
          </ul>
        </div>
      )}

      {phrase && (
        <Form.Group className="mb-2">
          <Form.Label className="fw-semibold fs-12">
            This affects {targetAll ? copy.all.toLowerCase() : copy.plural}. Type <code>{phrase}</code> to confirm.
          </Form.Label>
          <Form.Control
            size="sm"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder={phrase}
            autoComplete="off"
            isValid={confirmText.trim() === phrase}
          />
        </Form.Group>
      )}

      <div className="text-muted fs-12 d-flex align-items-center gap-1">
        <IconifyIcon icon="solar:history-broken" className="fs-14" />
        A restore point is saved first — you can undo this from the operations log.
      </div>
    </AppModal>
  )
}

export default BulkAccessModal
