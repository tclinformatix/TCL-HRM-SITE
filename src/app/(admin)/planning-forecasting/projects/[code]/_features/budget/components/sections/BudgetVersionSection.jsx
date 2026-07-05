'use client'

import { useMemo } from 'react'
import { Badge, Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import StatusBadge from '@/components/planning/StatusBadge'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { formatAmount } from '@/utils/numberFormatter'
import { versionApi } from '../../utils/budgetApi'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import SubmitButton from '@/components/ui/SubmitButton'


export default function BudgetVersionSection({
  versions = [],
  versionId,
  setVersionId,
  version,
  can,
  acting,
  act,
  taskStatus,
  onNewVersionClick,
  projectCode,
  companyId,
  openHistory,
}) {
  const isDraft = version?.status === 'draft'

  const versionOptions = useMemo(() => {
    return versions.map((v) => ({
      value: v.id,
      label: `v${v.version_no}${v.is_current ? ' (Current)' : ''}${v.status ? ` — ${v.status.toUpperCase()}` : ''}`,
    }))
  }, [versions])

  return (
    <>
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <span className="text-muted small me-1">Versions:</span>
        <div style={{ width: '220px' }}>
          <UniversalSearchableDropdown
            options={versionOptions}
            value={versionId || ''}
            onChange={(e) => setVersionId(e.target.value)}
            placeholder="Select version"
            showIcon={false}
            compact={true}
            hidePlaceholderOption
          />
        </div>
        {can.create && (
          <AppButton
            variant="soft-primary"
            size="sm"
            icon="solar:add-circle-broken"
            className="ms-auto"
            onClick={onNewVersionClick}
          >
            New Version
          </AppButton>
        )}
        <ModelHistoryButton
          show={can.auditViewModel}
          className={can.create ? 'ms-1' : 'ms-auto'}
          onClick={() => openHistory(() => versionApi.modelHistory(), 'Budget Version Model History')}
        />
      </div>

      {version && (
        <Card className="border mb-3 bg-light-subtle">
          <CardBody className="py-2">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <h6 className="mb-0 fw-semibold">Version v{version.version_no}</h6>
                {can.auditView && (
                  <AppButton
                    variant="link"
                    size="sm"
                    className="p-0 text-muted d-inline-flex align-items-center"
                    title="View Version History"
                    onClick={() => openHistory(() => versionApi.history(version.id), `Budget Version: v${version.version_no}`)}
                  >
                    <IconifyIcon icon="solar:history-broken" style={{ fontSize: '1.1rem' }} />
                  </AppButton>
                )}
                <StatusBadge value={version.status} />
                {version.is_current && <Badge bg="warning">Current</Badge>}
                <span className="text-muted small">Planned: <strong>{formatAmount(version.total_planned_cost || 0)}</strong></span>
              </div>
              <div className="d-flex gap-1 flex-wrap">
                <AppButton
                  as="a"
                  href={`/planning-forecasting/projects/${projectCode}/budget-versions/${version.id}?company_id=${companyId}`}
                  variant="soft-secondary"
                  size="sm"
                  icon="solar:eye-broken"
                >
                  View
                </AppButton>
                {isDraft && can.update && (
                  <AppButton
                    variant="soft-info"
                    size="sm"
                    icon="solar:import-broken"
                    loading={acting}
                    onClick={() => act(() => versionApi.loadFromBoq(versionId), 'Loaded from BOQ.')}
                  >
                    Load BOQ
                  </AppButton>
                )}
                {isDraft && can.update && (
                  <AppButton
                    variant="soft-info"
                    size="sm"
                    icon="solar:users-group-rounded-broken"
                    loading={acting}
                    onClick={() => act(() => versionApi.loadResourceCosts(versionId), 'Loaded resource costs.')}
                  >
                    Resource Costs
                  </AppButton>
                )}
                 {version.can_submit && can.submit && (
                  <SubmitButton
                    loading={acting}
                    onClick={() => act(() => versionApi.submit(versionId), 'Submitted for approval.')}
                  />
                )}

                {version.can_freeze && can.freeze && (
                  <AppButton
                    variant="soft-success"
                    size="sm"
                    icon="solar:lock-broken"
                    loading={acting}
                    onClick={() => act(() => versionApi.freeze(versionId), 'Version frozen.')}
                  >
                    Freeze
                  </AppButton>
                )}
                 {['frozen', 'approved'].includes(version.status) && can.syncActuals && (
                  <AppButton
                    variant="soft-secondary"
                    size="sm"
                    icon="solar:refresh-broken"
                    loading={acting}
                    onClick={() => act(() => versionApi.syncActuals(versionId), 'Actuals synced.')}
                  >
                    Sync Actuals
                  </AppButton>
                )}
                {version.is_baseline && can.revise && (
                  <AppButton
                    variant="soft-warning"
                    size="sm"
                    icon="solar:copy-broken"
                    loading={acting}
                    onClick={() =>
                      act(async () => {
                        const r = await versionApi.createRevision(versionId)
                        const nid = (r?.data || r)?.id
                        if (nid) setVersionId(nid)
                      }, 'Revision created.')
                    }
                  >
                    Revise
                  </AppButton>
                )}
              </div>
            </div>
            {taskStatus && (
              <div className="mt-2 d-flex flex-wrap align-items-center gap-2">
                <span className="text-muted small">Approval:</span>
                <Badge bg="light" className="text-dark border">{taskStatus.status || '—'}</Badge>
                <span className="text-muted small">{taskStatus.approved_count ?? 0}/{taskStatus.total_layers ?? 0} layers</span>
                {taskStatus.pending_count ? <Badge bg="warning">{taskStatus.pending_count} pending</Badge> : null}
              </div>
            )}
          </CardBody>
        </Card>
      )}
    </>
  )
}
