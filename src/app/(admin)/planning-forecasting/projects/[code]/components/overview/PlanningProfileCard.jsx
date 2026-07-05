'use client'

import { useState } from 'react'
import { Card, CardBody, Table } from 'react-bootstrap'
import RagChip from '@/components/planning/RagChip'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatDate from '@/utils/formatDate'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import EditProfileModal from './EditProfileModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { planningProfileApi } from '../../../utils/planningProfileApi'

export default function PlanningProfileCard({
  projectCode,
  profile,
  noProfile,
  loadProfile,
  priorityOptions,
  healthOptions,
  programOptions,
  categoryOptions,
  businessUnitOptions,
}) {
  const [editOpen, setEditOpen] = useState(false)
  const [planningHistoryOpen, setPlanningHistoryOpen] = useState(false)
  const [planningModelHistoryOpen, setPlanningModelHistoryOpen] = useState(false)

  const { loading: permissionsLoading, can } = useModulePermissions('project-planning-profile')

  if (permissionsLoading) {
    return (
      <Card className="border h-100 mb-0 shadow-sm">
        <CardBody className="p-4 text-center text-muted">
          <span className="spinner-border spinner-border-sm me-2" role="status" />
          Loading permissions…
        </CardBody>
      </Card>
    )
  }

  if (!can.view) {
    return <AccessDeniedView tabName="Planning Profile" />
  }

  const health = profile?.health || 'not_planned'

  return (
    <>
      <Card className="border h-100 mb-0 shadow-sm">
        <Card.Header className="py-2 border-bottom bg-transparent d-flex justify-content-between align-items-center flex-wrap gap-2">
          <span className="fw-semibold fs-13 d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:clipboard-text-broken" className="text-primary" />
            Planning Profile
          </span>
          <div className="d-flex gap-1">
            {noProfile ? (
              <AppButton
                variant="primary"
                size="sm"
                icon="solar:settings-broken"
                disabled={!can.update}
                onClick={() => setEditOpen(true)}
                title="Set Planning Profile"
              >
                Set Planning Profile
              </AppButton>
            ) : (
              <AppButton
                variant="soft-primary"
                size="sm"
                icon="solar:pen-2-broken"
                disabled={!can.update}
                onClick={() => setEditOpen(true)}
                title="Edit Planning Profile"
              >
                Edit
              </AppButton>
            )}
            {can.auditView && (
              <AppButton
                variant="soft-secondary"
                size="sm"
                icon="solar:history-broken"
                disabled={!profile?.id}
                onClick={() => setPlanningHistoryOpen(true)}
                title="View planning profile history"
              >
                History
              </AppButton>
            )}
            {can.auditViewModel && (
              <ModelHistoryButton
                size="sm"
                onClick={() => setPlanningModelHistoryOpen(true)}
                title="View planning profile model history"
              />
            )}
          </div>
        </Card.Header>
        <CardBody className="p-0">
          <Table responsive hover={false} borderless className="align-middle mb-0 text-nowrap table-centered card-table border-0">
            <tbody>
              <tr>
                <td className="fw-semibold text-muted py-2" style={{ width: '35%' }}>Priority</td>
                <td className="text-dark py-2">{profile?.priority_display || profile?.priority || '—'}</td>
              </tr>
              <tr>
                <td className="fw-semibold text-muted py-2">Health</td>
                <td className="py-2"><RagChip level={health} /></td>
              </tr>
              <tr>
                <td className="fw-semibold text-muted py-2">Category</td>
                <td className="text-dark py-2">{profile?.category_name || profile?.category_title || '—'}</td>
              </tr>
              <tr>
                <td className="fw-semibold text-muted py-2">Program</td>
                <td className="text-dark py-2">{profile?.program_name || profile?.program_code || '—'}</td>
              </tr>
              <tr>
                <td className="fw-semibold text-muted py-2">Business Unit</td>
                <td className="text-dark py-2">{profile?.business_unit_name || '—'}</td>
              </tr>
              <tr>
                <td className="fw-semibold text-muted py-2">Planned Start</td>
                <td className="text-dark py-2">{profile?.planned_start ? formatDate(profile.planned_start) : '—'}</td>
              </tr>
              <tr>
                <td className="fw-semibold text-muted py-2">Planned End</td>
                <td className="text-dark py-2">{profile?.planned_end ? formatDate(profile.planned_end) : '—'}</td>
              </tr>
            </tbody>
          </Table>
        </CardBody>
      </Card>

      {/* Edit Profile Modal */}
      <EditProfileModal
        show={editOpen}
        onHide={() => setEditOpen(false)}
        projectCode={projectCode}
        profile={profile}
        programOptions={programOptions}
        categoryOptions={categoryOptions}
        businessUnitOptions={businessUnitOptions}
        priorityOptions={priorityOptions}
        healthOptions={healthOptions}
        onSaved={() => {
          loadProfile(true)
        }}
      />

      {/* Planning Profile Record History Modal */}
      <RecordHistoryModal
        show={planningHistoryOpen}
        onHide={() => setPlanningHistoryOpen(false)}
        fetchData={() => planningProfileApi.getPlanningHistory(profile?.id)}
        modelName={`Planning Profile: ${projectCode}`}
      />

      {/* Planning Profile Model History Modal */}
      <HistoryViewModal
        show={planningModelHistoryOpen}
        onHide={() => setPlanningModelHistoryOpen(false)}
        fetchData={planningProfileApi.getPlanningModelHistory}
      />
    </>
  )
}
