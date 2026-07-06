'use client'

import { useCallback, useEffect, useState } from 'react'
import { Card, CardBody, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { lessonApi } from '../../utils/riskApi'
import LessonModal from '../modals/LessonModal'

export default function LessonsTab({ projectCode, companyId, can }) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const modal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await lessonApi.list(companyId, projectCode)
      setRows(d?.results || d || [])
    } catch (err) {
      showToast(err.message || 'Failed to load lessons.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, projectCode])

  useEffect(() => {
    load()
  }, [load])

  const remove = async (r) => {
    try {
      await lessonApi.remove(r.id)
      showToast('Lesson removed.', 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Failed to delete lesson.', 'danger')
    }
  }

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
        {can.create && (
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={modal.show}>
            New Lesson
          </AppButton>
        )}
      </div>
      {loading ? (
        <div className="text-center py-4 text-muted">
          <Spinner animation="border" size="sm" />
        </div>
      ) : rows.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">No lessons captured.</InfoAlert>
      ) : (
        <div className="d-flex flex-column gap-2">
          {rows.map((l) => (
            <Card key={l.id} className="border">
              <CardBody className="py-2">
                <div className="d-flex justify-content-between">
                  <span className="fw-semibold">{l.title}</span>
                  {can.delete && (
                    <AppButton
                      variant="soft-danger"
                      size="sm"
                      icon="solar:trash-bin-trash-broken"
                      onClick={() => remove(l)}
                    />
                  )}
                </div>
                {l.what_happened && (
                  <div className="text-muted small mt-1">
                    <strong>What happened:</strong> {l.what_happened}
                  </div>
                )}
                {l.recommendation && (
                  <div className="text-muted small">
                    <strong>Recommendation:</strong> {l.recommendation}
                  </div>
                )}
              </CardBody>
            </Card>
          ))}
        </div>
      )}
      <LessonModal
        show={modal.open}
        onHide={modal.hide}
        projectCode={projectCode}
        companyId={companyId}
        onSuccess={load}
      />
    </>
  )
}
