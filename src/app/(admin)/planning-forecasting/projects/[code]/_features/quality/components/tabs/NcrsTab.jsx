import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import {
  ActionConfirmModal,
  AppButton,
  HistoryViewModal,
  ModelHistoryButton,
  RecordHistoryModal,
  SmartTableSection,
  showToast,
  useModal,
  useWorkspaceList,
} from '@/core'
import { ncrApi } from '../../qualityApi'
import NcrModal from '../modals/NcrModal'
import DispositionModal from '../modals/DispositionModal'
import useNcrTableConfig from '../../hooks/useNcrTableConfig'

const NcrsTab = ({ projectCode, can }) => {
  const router = useRouter()
  const [selected, setSelected] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [closing, setClosing] = useState(false)

  const createModal = useModal()
  const dispoModal = useModal()
  const historyModal = useModal()
  const modelHistoryModal = useModal()
  const deleteModal = useModal()
  const closeConfirmModal = useModal()

  const {
    rows,
    pagination,
    loading,
    reload: load,
    pageSize,
    patchUrl,
  } = useWorkspaceList({
    queryKey: ['pf-quality-ncrs', projectCode],
    queryFn: ({ page, pageSize: size, filters }) =>
      ncrApi.list(projectCode, {
        page,
        page_size: size,
        ...filters,
      }),
    enabled: Boolean(projectCode),
    defaultPageSize: 20,
    errorMessage: 'Failed to load NCRs.',
  })

  const { data: utilsData = null, isFetching: utilsLoading, error: utilsError } = useQuery({
    queryKey: ['pf-quality-ncr-utils', projectCode],
    queryFn: () => ncrApi.utils(projectCode),
    enabled: Boolean(projectCode),
    staleTime: 5 * 60 * 1000,
    retry: false,
  })

  useEffect(() => {
    if (utilsError) {
      showToast(utilsError.message || 'Failed to load NCR options.', 'danger')
    }
  }, [utilsError])

  const fetchActiveHistory = useCallback(() => {
    if (!selected?.id) return Promise.resolve([])
    return ncrApi.history(selected.id)
  }, [selected])

  const fetchModelHistory = useCallback(() => {
    return ncrApi.modelHistory(projectCode)
  }, [projectCode])

  const remove = (ncr) => {
    setSelected(ncr)
    deleteModal.show()
  }

  const handleConfirmDelete = async () => {
    if (!selected) return
    setDeleting(true)
    try {
      await ncrApi.remove(selected.id)
      showToast('NCR deleted.', 'success')
      deleteModal.hide()
      setSelected(null)
      load()
    } catch (err) {
      showToast(err.message || 'Failed to delete NCR.', 'danger')
    } finally {
      setDeleting(false)
    }
  }

  const promptClose = (ncr) => {
    setSelected(ncr)
    closeConfirmModal.show()
  }

  const handleConfirmClose = async () => {
    if (!selected) return
    setClosing(true)
    try {
      await ncrApi.close(selected.id)
      showToast('NCR closed.', 'success')
      closeConfirmModal.hide()
      setSelected(null)
      load()
    } catch (err) {
      showToast(err.message || 'Failed to close NCR.', 'danger')
    } finally {
      setClosing(false)
    }
  }

  const handleView = useCallback(
    (row) => {
      router.push(`/planning-forecasting/projects/${projectCode}/ncrs/${row.id}`)
    },
    [router, projectCode]
  )

  const { columns, actions } = useNcrTableConfig({
    can,
    utilsData,
    onView: handleView,
    onHistory: (n) => {
      setSelected(n)
      historyModal.show()
    },
    onDisposition: (n) => {
      setSelected(n)
      dispoModal.show()
    },
    onClose: (n) => promptClose(n),
    onDelete: (n) => remove(n),
  })

  const headerActions = useMemo(() => (
    <div className="d-flex align-items-center gap-2">
      {can.create && (
        <AppButton
          variant="primary"
          size="sm"
          icon="solar:add-circle-broken"
          onClick={createModal.show}
        >
          New NCR
        </AppButton>
      )}
      {can.auditViewModel && (
        <ModelHistoryButton
          onClick={modelHistoryModal.show}
          title="View NCR Model Audit History"
        />
      )}
    </div>
  ), [can.create, can.auditViewModel, createModal.show, modelHistoryModal.show])

  return (
    <>
      <SmartTableSection
        title="NCR / CAPA List"
        headerActions={headerActions}
        hideSubHeader={true}
        data={rows}
        columns={columns}
        actions={actions}
        can={can}
        pagination={pagination}
        tableLoading={loading || utilsLoading}
        pageSize={pageSize}
        onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        onRowClick={handleView}
        company={projectCode}
        emptyText="No non-conformance reports found."
      />

      <NcrModal
        show={createModal.open}
        onHide={createModal.hide}
        projectCode={projectCode}
        utilsData={utilsData}
        utilsLoading={utilsLoading}
        onSuccess={(newNcr) => {
          createModal.hide()
          if (newNcr?.id) {
            router.push(`/planning-forecasting/projects/${projectCode}/ncrs/${newNcr.id}`)
          } else {
            load()
          }
        }}
      />
      <DispositionModal
        show={dispoModal.open}
        onHide={dispoModal.hide}
        ncr={selected}
        projectCode={projectCode}
        utilsData={utilsData}
        utilsLoading={utilsLoading}
        onSuccess={load}
      />
      <RecordHistoryModal
        show={historyModal.open}
        onHide={() => {
          historyModal.hide()
          setSelected(null)
        }}
        fetchData={fetchActiveHistory}
        modelName={`NCR: ${selected?.ncr_ref || ''}`}
      />
      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={fetchModelHistory}
      />
      <ActionConfirmModal
        show={deleteModal.open}
        onHide={() => {
          deleteModal.hide()
          setSelected(null)
        }}
        onConfirm={handleConfirmDelete}
        actionName="Delete"
        actionTimeName="Deleting..."
        variant="danger"
        icon="solar:trash-bin-minimalistic-broken"
        title="Delete NCR"
        message="Are you sure you want to delete this non-conformance report?"
        itemName={selected?.ncr_ref}
        submitting={deleting}
      />
      <ActionConfirmModal
        show={closeConfirmModal.open}
        onHide={() => {
          closeConfirmModal.hide()
          setSelected(null)
        }}
        onConfirm={handleConfirmClose}
        actionName="Close"
        variant="danger"
        icon="solar:close-circle-broken"
        message="Are you sure you want to close this non-conformance report? This action cannot be undone."
        submitting={closing}
      />
    </>
  )
}

export default NcrsTab

