'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { showToast } from '@/utils/toast'
import StatusBadge from '@/components/planning/StatusBadge'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { recommendationApi } from '../utils/resourceApi'

/** Optimiser — resource recommendations (generate / accept / dismiss). */
const OptimiserTab = ({ companyId, can }) => {
  const { can: moduleCan } = useModulePermissions('resource-optimiser')
  const activeCan = useMemo(() => ({ ...moduleCan, ...can }), [moduleCan, can])

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [generating, setGenerating] = useState(false)

  const load = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try { const data = await recommendationApi.list({ company_id: companyId }); setRows(data?.results || data || []) }
    catch (err) { showToast(err.message || 'Failed to load recommendations.', 'danger') } finally { setLoading(false) }
  }, [companyId])
  useEffect(() => { load() }, [load])

  const generate = async () => {
    setGenerating(true)
    try { await recommendationApi.generate({ company_id: companyId }); showToast('Recommendations generated.', 'success'); load() }
    catch (err) { showToast(err.message || 'Failed to generate.', 'danger') } finally { setGenerating(false) }
  }
  const accept = async (r) => { try { await recommendationApi.accept(r.id); showToast('Accepted.', 'success'); load() } catch (err) { showToast(err.message, 'danger') } }
  const dismiss = async (r) => { try { await recommendationApi.dismiss(r.id); showToast('Dismissed.', 'success'); load() } catch (err) { showToast(err.message, 'danger') } }

  if (!activeCan.view) return <AccessDeniedView />
  if (!companyId) return <InfoAlert variant="info">Select a company to view the optimiser.</InfoAlert>

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-2">
        <span className="text-muted small d-flex align-items-center gap-1"><IconifyIcon icon="solar:magic-stick-3-broken" className="text-primary" />Resource recommendations by skill/fit score</span>
        {activeCan.create && <AppButton variant="primary" size="sm" icon="solar:refresh-broken" loading={generating} onClick={generate}>Generate</AppButton>}
      </div>
      {loading ? (
        <div className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />Loading…</div>
      ) : rows.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">No recommendations yet. Click Generate to produce skill-matched suggestions.</InfoAlert>
      ) : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Task</th><th>Required Skill</th><th>Recommended</th><th>Score</th><th>Status</th><th className="text-end">Actions</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.task_name || '—'}</td>
                <td>{r.skill_name || '—'}</td>
                <td><span className="fw-medium">{r.recommended_resource_name || '—'}</span>{r.resource_type && <Badge bg="light" className="text-dark border ms-2 text-capitalize">{r.resource_type}</Badge>}</td>
                <td><Badge bg="info">{r.score ?? '—'}</Badge></td>
                <td><StatusBadge value={r.status} /></td>
                <td className="text-end text-nowrap">
                  {activeCan.update && r.status !== 'accepted' && <AppButton variant="soft-success" size="sm" icon="solar:check-circle-broken" title="Accept" onClick={() => accept(r)} />}
                  {activeCan.update && r.status !== 'dismissed' && <AppButton variant="soft-danger" size="sm" icon="solar:close-circle-broken" title="Dismiss" className="ms-1" onClick={() => dismiss(r)} />}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  )
}

export default OptimiserTab
