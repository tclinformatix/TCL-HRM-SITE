'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Spinner, Table, Col, Row, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { formatAmount } from '@/utils/numberFormatter'
import useModulePermissions from '@/hooks/useModulePermissions'
import { planningCommonApi } from '../../../../_shared/planningApi'
import { materialReconciliationApi } from '../utils/siteApi'
import CreateReconciliationModal from './modals/CreateReconciliationModal'

const ReconciliationTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('construction-site')
  const [projectOptions, setProjectOptions] = useState([])
  const [project, setProject] = useState('')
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
      const d = await materialReconciliationApi.list({ company_id: companyId, project_code: project })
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

  const remove = async (r) => {
    try {
      await materialReconciliationApi.remove(r.id)
      showToast('Record deleted.', 'success')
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
    return <AccessDeniedView tabName="Material Reconciliation" />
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
        <h6 className="mb-0 fw-semibold">Material Reconciliation</h6>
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
          No reconciliations yet.
        </InfoAlert>
      ) : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.76rem' }}>
              <th>Item</th>
              <th>Theoretical</th>
              <th>Issued</th>
              <th>Consumed</th>
              <th>Wastage</th>
              <th>Wastage %</th>
              <th>Value</th>
              {can.delete && <th />}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="small">{r.item_ref || r.boq_code || '—'}</td>
                <td>{r.theoretical_qty ?? '—'}</td>
                <td>{r.issued_qty ?? '—'}</td>
                <td>{r.consumed_qty ?? '—'}</td>
                <td>{r.wastage_qty ?? '—'}</td>
                <td>
                  <Badge
                    bg={
                      Number(r.wastage_pct) > 5
                        ? 'danger'
                        : Number(r.wastage_pct) > 2
                          ? 'warning'
                          : 'success'
                    }
                  >
                    {r.wastage_pct ?? '—'}%
                  </Badge>
                </td>
                <td className="small">
                  {r.wastage_value != null ? formatAmount(r.wastage_value) : '—'}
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
      <CreateReconciliationModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        projectOptions={projectOptions}
        onSaved={load}
      />
    </>
  )
}

export default ReconciliationTab
