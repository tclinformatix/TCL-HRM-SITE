'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Badge, Col, Row, Spinner } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import { lessonApi } from '../../_features/risk/utils/riskApi'
import LessonModal from '../../_features/risk/components/modals/LessonModal'

export default function LessonDetailPage() {
  const params = useParams()
  const router = useRouter()

  const projectCode = decodeURIComponent(params.code)
  const id = params.id

  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(true)
  const [utilsData, setUtilsData] = useState(null)
  const [utilsLoading, setUtilsLoading] = useState(true)

  const editModal = useModal()

  const { loading: permissionsLoading, can } = useModulePermissions('risk-management', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const loadDetail = useCallback(async () => {
    if (!id) return
    setDetailLoading(true)
    try {
      const data = await lessonApi.get(id)
      setDetail(data?.data || data)
    } catch (err) {
      showToast(err.message || 'Failed to load lesson details.', 'danger')
    } finally {
      setDetailLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  useEffect(() => {
    if (projectCode) {
      setUtilsLoading(true)
      lessonApi
        .utils(projectCode)
        .then((res) => {
          setUtilsData(res)
        })
        .catch(() => {})
        .finally(() => {
          setUtilsLoading(false)
        })
    }
  }, [projectCode])

  const handleBack = () => {
    router.push(`/planning-forecasting/projects/${projectCode}?tab=risk&sub_tab=lessons`)
  }

  // Lookup human-readable values
  const categoryLabel = useMemo(() => {
    if (!detail?.category || !utilsData?.risk_categories) return '—'
    const cat = utilsData.risk_categories.find((c) => String(c.id) === String(detail.category))
    return cat ? `${cat.name} (${cat.code})` : detail.category
  }, [detail?.category, utilsData])

  const sourceTypeLabel = useMemo(() => {
    if (!detail?.source_type || !utilsData?.source_type) return '—'
    return utilsData.source_type[detail.source_type] || detail.source_type
  }, [detail?.source_type, utilsData])

  const visibilityLabel = useMemo(() => {
    if (!detail?.visibility || !utilsData?.visibility) return '—'
    return utilsData.visibility[detail.visibility] || detail.visibility
  }, [detail?.visibility, utilsData])

  const tagsRender = useMemo(() => {
    if (!detail?.tags || detail.tags.length === 0) return '—'
    return (
      <div className="d-flex flex-wrap gap-1">
        {detail.tags.map((tag, idx) => (
          <Badge key={idx} bg="light" className="text-secondary border text-dark fs-12 px-2 py-1">
            {tag}
          </Badge>
        ))}
      </div>
    )
  }, [detail?.tags])

  if (permissionsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Checking permissions…
      </div>
    )
  }

  return (
    <PageAccessGuard featureName='risk-management' requiredAction="view">
      <ModuleStateGuard
        initLoading={permissionsLoading || detailLoading || utilsLoading}
        subName="Planning & Forecasting"
        title="Lesson Details"
        message="Loading details..."
      >
        <DetailsPageHeader
          record={detail}
          title={detail ? `Lesson · ${detail.title}` : 'Lesson Details'}
          subTitle={
            detail && (
              <div className="d-flex align-items-center gap-2 mt-0.5">
                <Badge bg="light" className="text-capitalize border text-dark fs-12 px-2 py-1">
                  {visibilityLabel} Visibility
                </Badge>
                {sourceTypeLabel !== '—' && (
                  <Badge bg="light" className="text-capitalize border text-dark fs-12 px-2 py-1">
                    Source: {sourceTypeLabel}
                  </Badge>
                )}
              </div>
            )
          }
          onBack={handleBack}
          api={lessonApi}
          can={can}
          actions={['edit', 'delete', 'history']}
          canUpdate={can.update}
          setIsEditing={() => {
            editModal.show()
          }}
          canDelete={can.delete}
          onDelete={() => lessonApi.remove(detail.id)}
          onDeleteSuccess={handleBack}
          showHistory={true}
          canHistory={can.auditView}
          historyFetchData={() => lessonApi.getHistory(detail?.id)}
          historyModelName={`Lesson: ${detail?.title || projectCode}`}
        />

        {detail && (
          <Row className="g-3">
            <Col xs={12}>
              <div className="d-flex flex-column gap-3">
                {/* General Information Card */}
                <DetailsCard title="Metadata" className="border shadow-sm">
                  <DetailsField label="Title" value={detail.title} xl={3} lg={3} md={6} sm={12} />
                  <DetailsField label="Source Type" value={sourceTypeLabel} className="text-capitalize" xl={3} lg={3} md={6} sm={12} />
                  <DetailsField label="Source Ref" value={detail.source_ref} fontMonospace xl={3} lg={3} md={6} sm={12} />
                  <DetailsField label="Category" value={categoryLabel} xl={3} lg={3} md={6} sm={12} />

                  <DetailsField label="Visibility" value={visibilityLabel} className="text-capitalize" xl={3} lg={3} md={6} sm={12} />
                  <DetailsField label="Tags" xl={3} lg={3} md={6} sm={12}>
                    {tagsRender}
                  </DetailsField>
                </DetailsCard>

                {/* Analysis Details Card */}
                <DetailsCard title="Analysis & Experience" className="border shadow-sm">
                  <DetailsField label="What happened" value={detail.what_happened} xl={12} lg={12} md={12} />
                  <DetailsField label="What went well" value={detail.what_went_well} xl={12} lg={12} md={12} />
                  <DetailsField label="What to improve" value={detail.what_to_improve} xl={12} lg={12} md={12} />
                </DetailsCard>

                {/* Recommendations Card */}
                <DetailsCard title="Actionable Recommendation" className="border shadow-sm">
                  <DetailsField label="Recommendation" value={detail.recommendation} xl={12} lg={12} md={12} />
                </DetailsCard>
              </div>
            </Col>
          </Row>
        )}

        <LessonModal
          show={editModal.open}
          onHide={editModal.hide}
          projectCode={projectCode}
          record={detail}
          onSuccess={loadDetail}
          utilsData={utilsData}
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
