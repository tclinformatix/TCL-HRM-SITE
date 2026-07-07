'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import SmartTableSection from '@/components/table/SmartTableSection'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { showToast } from '@/utils/toast'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import useActionConfirm from '@/hooks/useActionConfirm'
import { useModal } from '@/hooks/useModalView'
import { lessonApi } from '../../utils/riskApi'
import LessonModal from '../modals/LessonModal'
import useLessonTableConfig from '../../hooks/useLessonTableConfig'

export default function LessonsTab({ projectCode, can }) {
  const router = useRouter()
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [utilsData, setUtilsData] = useState(null)
  
  const lessonModal = useModal()
  const { triggerConfirm, confirmModalProps } = useActionConfirm()

  // History Modals State
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()
  const [historyFetchData, setHistoryFetchData] = useState(null)
  const [historyModelName, setHistoryModelName] = useState('')

  const openHistory = useCallback((fetchData, modelName, isModel = false) => {
    setHistoryFetchData(() => fetchData)
    setHistoryModelName(modelName)
    if (isModel) {
      modelHistoryModal.show()
    } else {
      recordHistoryModal.show()
    }
  }, [modelHistoryModal, recordHistoryModal])

  const {
    pageNo: page,
    pageSize,
    patchUrl,
  } = useModuleFilters({
    filterKeys: [],
    defaultPageSize: 20,
  })

  const fetchLessons = useCallback(
    (cId, size, pageNum) => {
      return lessonApi.list(projectCode, {
        page: pageNum,
        page_size: size,
      })
    },
    [projectCode]
  )

  const {
    dataList: rows,
    pagination,
    loading,
    fetchList,
  } = useFetchList(fetchLessons)

  const loadLessons = useCallback(() => {
    if (projectCode) {
      fetchList(projectCode, page, pageSize)
    }
  }, [fetchList, projectCode, page, pageSize])

  useEffect(() => {
    loadLessons()
  }, [loadLessons])

  // Load dropdown/utils metadata once
  useEffect(() => {
    if (projectCode) {
      lessonApi
        .utils(projectCode)
        .then((res) => {
          setUtilsData(res)
        })
        .catch(() => {
          /* Fallback */
        })
    }
  }, [projectCode])

  const handleView = useCallback((r) => {
    router.push(`/planning-forecasting/projects/${projectCode}/lessons/${r.id}`)
  }, [router, projectCode])

  const { columns, actions } = useLessonTableConfig({
    can,
    onView: handleView,
    onEdit: (r) => {
      setSelectedRecord(r)
      lessonModal.show()
    },
    onDelete: (r) => {
      triggerConfirm({
        actionName: 'Delete',
        message: `Are you sure you want to permanently delete this lesson?`,
        variant: 'danger',
        onConfirm: async () => {
          try {
            await lessonApi.remove(r.id)
            showToast('Lesson deleted.', 'success')
            loadLessons()
          } catch (err) {
            showToast(err.message || 'Failed to delete lesson.', 'danger')
          }
        },
      })
    },
    onHistory: (r) => openHistory(() => lessonApi.getHistory(r.id), `Lesson: ${r.title}`, false),
    sourceTypeMap: utilsData?.source_type || {},
    visibilityMap: utilsData?.visibility || {},
    categories: utilsData?.risk_categories || [],
  })

  const headerActions = useMemo(() => (
    <div className="d-flex align-items-center gap-2">
      {can.create && (
        <AppButton
          variant="primary"
          size="sm"
          icon="solar:add-circle-broken"
          onClick={() => {
            setSelectedRecord(null)
            lessonModal.show()
          }}
        >
          Capture Lesson
        </AppButton>
      )}
      <ModelHistoryButton
        show={can.auditViewModel}
        onClick={() => openHistory(() => lessonApi.getModelHistory(), 'Lesson Model History', true)}
      />
    </div>
  ), [can.create, can.auditViewModel, lessonModal, openHistory])

  return (
    <>
      <SmartTableSection
        title="Lessons Learned"
        titleBadge={pagination.totalRecords || 0}
        headerActions={headerActions}
        hideSubHeader={true}
        data={rows}
        columns={columns}
        actions={actions}
        pagination={pagination}
        tableLoading={loading}
        pageSize={pageSize}
        onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        onRowClick={handleView}
        company={projectCode}
        emptyText="No lessons learned logged."
      />

      <LessonModal
        show={lessonModal.open}
        onHide={lessonModal.hide}
        projectCode={projectCode}
        record={selectedRecord}
        onSuccess={loadLessons}
        utilsData={utilsData}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={historyFetchData}
        modelName={historyModelName}
      />
      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={recordHistoryModal.hide}
        fetchData={historyFetchData}
        modelName={historyModelName}
      />
      <ActionConfirmModal {...confirmModalProps} />
    </>
  )
}
