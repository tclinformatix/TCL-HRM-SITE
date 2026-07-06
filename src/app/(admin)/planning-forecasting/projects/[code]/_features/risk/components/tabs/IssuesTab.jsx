'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import StatusBadge from '@/components/planning/StatusBadge'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { issueApi } from '../../utils/riskApi'
import IssueModal from '../modals/IssueModal'

export default function IssuesTab({ projectCode, companyId, can }) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const modal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await issueApi.list(companyId, projectCode)
      setRows(d?.results || [])
    } catch (err) {
      showToast(err.message || 'Failed to load issues.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, projectCode])

  useEffect(() => {
    load()
  }, [load])

  const remove = async (r) => {
    try {
      await issueApi.remove(r.id)
      showToast('Issue deleted.', 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Failed to delete issue.', 'danger')
    }
  }

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
        {can.create && (
          <AppButton
            variant="primary"
            size="sm"
            icon="solar:add-circle-broken"
            onClick={() => {
              setSelected(null)
              modal.show()
            }}
          >
            New Issue
          </AppButton>
        )}
      </div>
      {loading ? (
        <div className="text-center py-4 text-muted">
          <Spinner animation="border" size="sm" />
        </div>
      ) : rows.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">No issues.</InfoAlert>
      ) : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
              <th>Ref</th>
              <th>Title</th>
              <th>Severity</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Due</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="font-monospace small">{r.issue_ref}</td>
                <td className="fw-medium">{r.title}</td>
                <td>
                  <Badge
                    bg={
                      r.severity === 'critical' || r.severity === 'high'
                        ? 'danger'
                        : r.severity === 'medium'
                        ? 'warning'
                        : 'secondary'
                    }
                    className="text-capitalize"
                  >
                    {r.severity}
                  </Badge>
                </td>
                <td className="text-capitalize">{r.priority || '—'}</td>
                <td><StatusBadge value={r.status} /></td>
                <td className="small">{r.due_date || '—'}</td>
                <td className="text-end text-nowrap">
                  {can.update && (
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      icon="solar:pen-2-broken"
                      onClick={() => {
                        setSelected(r)
                        modal.show()
                      }}
                    />
                  )}
                  {can.delete && (
                    <AppButton
                      variant="soft-danger"
                      size="sm"
                      icon="solar:trash-bin-trash-broken"
                      className="ms-1"
                      onClick={() => remove(r)}
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <IssueModal
        show={modal.open}
        onHide={modal.hide}
        projectCode={projectCode}
        companyId={companyId}
        record={selected}
        onSuccess={load}
      />
    </>
  )
}
