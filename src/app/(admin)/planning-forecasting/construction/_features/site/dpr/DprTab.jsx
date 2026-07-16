'use client'

import { useCallback, useEffect, useState } from 'react'
import { Spinner, Table, Col, Row, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import StatusBadge from '@/components/planning/StatusBadge'
import EntityLink from '@/components/planning/EntityLink'
import useModulePermissions from '@/hooks/useModulePermissions'
import { planningCommonApi } from '../../../../_shared/planningApi'
import { dprApi } from '../utils/siteApi'
import CreateDprModal from './modals/CreateDprModal'

const DprTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('construction-site')
  const [projectOptions, setProjectOptions] = useState([])
  const [project, setProject] = useState('')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [acting, setActing] = useState(false)
  const createModal = useModal()

  useEffect(() => {
    if (!companyId) return
    planningCommonApi.getUtils(companyId)
      .then((data) => {
        const projects = data?.projects || []
        setProjectOptions(
          projects.map((p) => ({
            value: p.project_code,
            label: `${p.project_name} (${p.project_code})`
          }))
        )
      })
      .catch(() => setProjectOptions([]))
  }, [companyId])

  const load = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try {
      const d = await dprApi.list({ company_id: companyId, project_code: project })
      setRows(d?.results || [])
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, project])

  useEffect(() => {
    load()
  }, [load])

  const act = async (fn, msg) => {
    setActing(true)
    try {
      await fn()
      showToast(msg, 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setActing(false)
    }
  }

  if (permissionsLoading) {
    return (
      <div className="text-center py-4 text-muted">
        <Spinner animation="border" size="sm" />
      </div>
    )
  }

  if (!can.view) {
    return <AccessDeniedView tabName="Daily Progress Reports" />
  }

  return (
    <>
      <Row className="g-2 align-items-end mb-3">
        <Col xs={12} sm={6} md={4}>
          <Form.Label className="mb-1 small">Project filter</Form.Label>
          <UniversalSearchableDropdown
            options={[{ value: '', label: 'All projects' }, ...projectOptions]}
            value={project}
            onChange={(e) => setProject(e.target.value)}
            placeholder="All projects"
            showIcon={false}
          />
        </Col>
      </Row>

      <div className="d-flex align-items-center justify-content-between mb-2">
        <h6 className="mb-0 fw-semibold">Daily Progress Reports</h6>
        {can.create && (
          <AppButton
            variant="primary"
            size="sm"
            icon="solar:add-circle-broken"
            onClick={createModal.show}
          >
            New DPR
          </AppButton>
        )}
      </div>
      {loading ? (
        <div className="text-center py-4 text-muted">
          <Spinner animation="border" size="sm" />
        </div>
      ) : rows.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">
          No DPRs yet.
        </InfoAlert>
      ) : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.76rem' }}>
              <th>Date</th>
              <th>Project</th>
              <th>Weather</th>
              <th>Lost Hrs</th>
              <th>Delay Event</th>
              <th>Status</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="small">{r.report_date ? formatDate(r.report_date) : '—'}</td>
                <td className="small">{r.project_code}</td>
                <td className="text-capitalize small">
                  {r.weather_display || r.weather || '—'}
                </td>
                <td>{r.weather_lost_hours ?? 0}</td>
                <td>
                  {r.delay_event_ref ? (
                    <EntityLink
                      type="delay_event"
                      id={r.delay_event_ref}
                      projectCode={r.project_code}
                      label="delay"
                    />
                  ) : (
                    '—'
                  )}
                </td>
                <td>
                  <StatusBadge value={r.status} status_display={r.status_display} />
                </td>
                <td className="text-end">
                  <div className="d-flex gap-1 justify-content-end">
                    {r.status === 'draft' && can.update && (
                      <AppButton
                        variant="soft-warning"
                        size="sm"
                        icon="solar:plain-broken"
                        loading={acting}
                        onClick={() =>
                          act(
                            () => dprApi.submit(r.id),
                            'DPR submitted (weather delay auto-created if any).'
                          )
                        }
                        title="Submit"
                      />
                    )}
                    {r.status === 'submitted' && can.update && (
                      <AppButton
                        variant="soft-success"
                        size="sm"
                        icon="solar:check-circle-broken"
                        loading={acting}
                        onClick={() => act(() => dprApi.approve(r.id), 'DPR approved.')}
                        title="Approve"
                      />
                    )}
                    {r.status === 'draft' && can.delete && (
                      <AppButton
                        variant="soft-danger"
                        size="sm"
                        icon="solar:trash-bin-trash-broken"
                        loading={acting}
                        onClick={() => act(() => dprApi.remove(r.id), 'DPR deleted.')}
                        title="Delete"
                      />
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <CreateDprModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        projectOptions={projectOptions}
        onSaved={load}
      />
    </>
  )
}

export default DprTab
