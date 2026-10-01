'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Col, Form, Row } from 'react-bootstrap'

import AppModal from '@/components/ui/AppModal'
import InfoAlert from '@/components/ui/InfoAlert'
import KpiTile from '@/components/ui/KpiTile'
import SmoothCollapse from '@/components/ui/SmoothCollapse'
import TableSearch from '@/components/table/TableSearch'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'

import { roleApi } from '../../utils/permissionApi'

const plural = (count, singular, many = `${singular}s`) => `${count ?? 0} ${count === 1 ? singular : many}`

/**
 * Delete a role, after showing what the delete costs.
 *
 * The preview is read from the server before anything can be confirmed: who
 * holds the role, and which permissions each of them ends up without — a
 * permission another role or a direct grant still provides is not a loss, so it
 * is not listed. When someone does lose access, the role's name has to be typed.
 *
 * @param {Object} role - the row being deleted ({ id, name })
 * @param {Function} onDeleted - called with the server's summary after a delete
 */
const RoleDeleteModal = ({ show, onHide, role, onDeleted }) => {
  const [impact, setImpact] = useState(null)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [memberSearch, setMemberSearch] = useState('')
  const [openMember, setOpenMember] = useState(null)

  const roleId = role?.id

  const loadImpact = useCallback(async () => {
    if (!roleId) return
    setLoading(true)
    setLoadError('')
    try {
      setImpact(await roleApi.getDeleteImpact(roleId))
    } catch (err) {
      setImpact(null)
      setLoadError(err.message || 'Could not work out what deleting this role would change.')
    } finally {
      setLoading(false)
    }
  }, [roleId])

  useEffect(() => {
    if (!show) return
    setImpact(null)
    setError('')
    setConfirmText('')
    setMemberSearch('')
    setOpenMember(null)
    loadImpact()
  }, [show, loadImpact])

  const members = impact?.members ?? []
  const affected = impact?.affected_count ?? 0
  const needsTypedName = affected > 0
  const roleName = impact?.role?.name ?? role?.name ?? ''

  const visibleMembers = useMemo(() => {
    const term = memberSearch.trim().toLowerCase()
    if (!term) return members
    return members.filter(
      (member) =>
        member.name?.toLowerCase().includes(term) || String(member.employee_id ?? '').toLowerCase().includes(term),
    )
  }, [members, memberSearch])

  const submitDisabled =
    submitting || !impact || !impact.can_delete || (needsTypedName && confirmText.trim() !== roleName)

  const handleSubmit = async (event) => {
    event?.preventDefault?.()
    if (submitDisabled) return
    setSubmitting(true)
    setError('')
    try {
      const result = await roleApi.delete(roleId)
      const summary = result?.data
      const unassigned = summary?.members_unassigned ?? 0
      showToast(
        unassigned > 0
          ? `Role "${roleName}" deleted. ${plural(unassigned, 'member')} unassigned.`
          : `Role "${roleName}" deleted.`,
        'success',
      )
      onDeleted?.(summary)
      onHide()
    } catch (err) {
      if (err.status === 404) {
        // Someone else got there first. The outcome the user wanted has
        // happened, so close and refresh rather than leave a dead row on screen.
        showToast(`Role "${roleName}" was already deleted.`, 'info')
        onDeleted?.(null)
        onHide()
      } else {
        setError(err.message || 'Failed to delete role.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const renderMember = (member) => {
    const isOpen = openMember === member.id
    const losesNothing = member.lost_count === 0
    return (
      <div key={member.id} className="border rounded-3 mb-2 overflow-hidden">
        <button
          type="button"
          className="btn w-100 text-start d-flex align-items-center gap-2 px-3 py-2 border-0 rounded-0"
          disabled={losesNothing}
          aria-expanded={isOpen}
          onClick={() => setOpenMember(isOpen ? null : member.id)}>
          <div className="flex-grow-1 min-w-0">
            <div className="fw-semibold fs-13 text-dark text-truncate">{member.name}</div>
            <div className="text-muted fs-11 text-truncate">{member.employee_id}</div>
          </div>
          {losesNothing ? (
            <Badge bg="success" className="bg-opacity-10 text-success fw-normal fs-11 flex-shrink-0">
              {member.is_superuser ? 'Superuser — keeps everything' : 'Keeps everything'}
            </Badge>
          ) : (
            <>
              {member.kept_count > 0 && (
                <span className="text-muted fs-11 flex-shrink-0 d-none d-sm-inline">keeps {member.kept_count}</span>
              )}
              <Badge bg="danger" className="bg-opacity-10 text-danger fw-normal fs-11 flex-shrink-0">
                loses {member.lost_count}
              </Badge>
              <IconifyIcon
                icon={isOpen ? 'solar:alt-arrow-up-linear' : 'solar:alt-arrow-down-linear'}
                className="fs-16 text-muted flex-shrink-0"
              />
            </>
          )}
        </button>

        <SmoothCollapse in={isOpen}>
          <div className="px-3 pb-3 pt-1 border-top bg-light-subtle">
            {(member.lost ?? []).map((group) => (
              <div key={group.feature} className="d-flex flex-wrap align-items-center gap-1 mt-2">
                <span className="fs-12 fw-medium text-dark me-1 text-break">{group.label}</span>
                {group.actions.map((action) => (
                  <Badge key={action} bg="danger" className="bg-opacity-10 text-danger fw-normal fs-11">
                    {action}
                  </Badge>
                ))}
              </div>
            ))}
          </div>
        </SmoothCollapse>
      </div>
    )
  }

  const renderBody = () => {
    if (loadError) {
      return (
        <InfoAlert variant="danger" icon="solar:danger-triangle-broken" className="mb-0" alignStart>
          <div className="fw-semibold">Could not load the impact of this delete</div>
          <div className="fs-13">{loadError}</div>
          <div className="fs-12 mt-1">Nothing has been deleted. Use the refresh button above to try again.</div>
        </InfoAlert>
      )
    }
    if (!impact) return null

    if (!impact.can_delete) {
      return (
        <InfoAlert variant="warning" icon="solar:lock-keyhole-broken" className="mb-0">
          <span className="fw-semibold">{roleName}</span> cannot be deleted. {impact.blocked_reason}.
        </InfoAlert>
      )
    }

    return (
      <>
        {error && (
          <InfoAlert variant="danger" icon="solar:danger-triangle-broken">
            {error}
          </InfoAlert>
        )}

        <p className="fs-13 mb-3">
          You are about to permanently delete <strong className="text-break">{roleName}</strong>.
        </p>

        <Row className="g-2 mb-3">
          <Col xs={12} sm={4}>
            <KpiTile
              label="Lose access"
              value={String(affected)}
              sub={`of ${plural(impact.members_count, 'member')}`}
              icon="solar:user-cross-broken"
              variant={affected > 0 ? 'danger' : 'success'}
            />
          </Col>
          <Col xs={6} sm={4}>
            <KpiTile
              label="Permissions lost"
              value={String(impact.permissions_lost_total)}
              sub="across those members"
              icon="solar:shield-cross-broken"
              variant={affected > 0 ? 'danger' : 'success'}
            />
          </Col>
          <Col xs={6} sm={4}>
            <KpiTile
              label="Role grants"
              value={String(impact.permissions_count)}
              sub={plural(impact.permissions_count, 'permission')}
              icon="solar:shield-check-broken"
              variant="primary"
            />
          </Col>
        </Row>

        {affected === 0 ? (
          <InfoAlert variant="success" icon="solar:check-circle-broken">
            {impact.members_count === 0
              ? 'Nobody holds this role, so nobody loses access.'
              : !impact.role.is_active
                ? 'This role is inactive and grants nothing today, so nobody loses access.'
                : 'Every member keeps these permissions through another role or a direct grant.'}
          </InfoAlert>
        ) : (
          <InfoAlert variant="danger" icon="solar:danger-triangle-broken" alignStart>
            <strong>{plural(affected, 'member')}</strong> will lose permissions that nothing else gives them.
            {impact.unaffected_count > 0 &&
              ` ${plural(impact.unaffected_count, 'member')} keep${impact.unaffected_count === 1 ? 's' : ''} everything through other roles or direct grants.`}
          </InfoAlert>
        )}

        {members.length > 0 && (
          <>
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
              <span className="fw-semibold fs-12 text-uppercase text-muted">Members of this role</span>
              {members.length > 6 && (
                <TableSearch
                  value={memberSearch}
                  onChange={setMemberSearch}
                  placeholder="Find a member…"
                  width={220}
                />
              )}
            </div>
            <div style={{ maxHeight: 320, overflowY: 'auto' }} className="pe-1">
              {visibleMembers.map(renderMember)}
              {visibleMembers.length === 0 && (
                <div className="text-muted fs-13 text-center py-3">No member matches “{memberSearch}”.</div>
              )}
            </div>
          </>
        )}

        {(impact.members_truncated || impact.hidden_members_count > 0 || impact.dormant_members_count > 0) && (
          <ul className="text-muted fs-12 ps-3 mt-2 mb-0">
            {impact.members_truncated && (
              <li>
                Showing the {members.length} most affected members. The totals above count everyone.
              </li>
            )}
            {impact.hidden_members_count > 0 && (
              <li>
                {plural(impact.hidden_members_count, 'member')} outside the companies and locations you can see{' '}
                {impact.hidden_members_count === 1 ? 'is' : 'are'} counted but not named.
              </li>
            )}
            {impact.dormant_members_count > 0 && (
              <li>
                {plural(impact.dormant_members_count, 'inactive or expired assignment')} will also be removed. They
                grant no access today.
              </li>
            )}
          </ul>
        )}

        {needsTypedName && (
          <Form.Group className="mt-3">
            <Form.Label className="fw-semibold fs-12">
              Type <code className="text-break">{roleName}</code> to confirm.
            </Form.Label>
            <Form.Control
              size="sm"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={roleName}
              autoComplete="off"
              isValid={confirmText.trim() === roleName}
            />
          </Form.Group>
        )}

        <div className="text-muted fs-12 mt-3">This action cannot be undone.</div>
      </>
    )
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Delete Role"
      size="lg"
      loading={loading}
      loadingMessage="Checking who this affects…"
      onRefresh={loadImpact}
      refreshing={loading}
      onSubmit={handleSubmit}
      submitLabel="Delete role"
      submitVariant="danger"
      submitIcon="solar:trash-bin-trash-broken"
      submitting={submitting}
      submitDisabled={submitDisabled}
      showSubmit={Boolean(impact?.can_delete)}>
      {renderBody()}
    </AppModal>
  )
}

export default RoleDeleteModal
