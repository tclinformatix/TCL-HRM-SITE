'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import useModulePermissions from '@/hooks/useModulePermissions'
import { planningCommonApi } from '../../../../_shared/planningApi'
import { productivityNormApi } from '../utils/siteApi'
import CreateNormModal from './modals/CreateNormModal'

const NormsTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('construction-site')
  const [projectOptions, setProjectOptions] = useState([])
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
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
      const d = await productivityNormApi.list({ company_id: companyId })
      setRows(d?.results || [])
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId])

  useEffect(() => {
    load()
  }, [load])

  const remove = async (r) => {
    try {
      await productivityNormApi.remove(r.id)
      showToast('Norm deleted.', 'success')
      load()
    } catch (err) {
      showToast(err.message, 'danger')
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
    return <AccessDeniedView tabName="Productivity Norms" />
  }

  return (
    <>
      <div className="d-flex align-items-center justify-content-between mb-2">
        <h6 className="mb-0 fw-semibold">Productivity Norms</h6>
        {can.create && (
          <AppButton
            variant="primary"
            size="sm"
            icon="solar:add-circle-broken"
            onClick={createModal.show}
          >
            New
          </AppButton>
        )}
      </div>
      {loading ? (
        <div className="text-center py-4 text-muted">
          <Spinner animation="border" size="sm" />
        </div>
      ) : rows.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">
          No productivity norms yet.
        </InfoAlert>
      ) : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.76rem' }}>
              <th>BOQ</th>
              <th>Crew</th>
              <th>Expected Output/Day</th>
              <th>Unit</th>
              <th>Active</th>
              {can.delete && <th />}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="small">{r.boq_code || r.boq_line || '—'}</td>
                <td className="small">{r.crew_definition || '—'}</td>
                <td>{r.expected_output_per_day ?? '—'}</td>
                <td className="small">{r.unit || '—'}</td>
                <td>
                  {r.is_active ? (
                    <Badge bg="success">Yes</Badge>
                  ) : (
                    <Badge bg="secondary">No</Badge>
                  )}
                </td>
                {can.delete && (
                  <td className="text-end">
                    <AppButton
                      variant="soft-danger"
                      size="sm"
                      icon="solar:trash-bin-trash-broken"
                      onClick={() => remove(r)}
                    />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <CreateNormModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        projectOptions={projectOptions}
        onSaved={load}
      />
    </>
  )
}

export default NormsTab
