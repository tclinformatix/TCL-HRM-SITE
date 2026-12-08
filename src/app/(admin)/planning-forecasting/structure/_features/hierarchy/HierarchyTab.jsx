'use client'

import { useMemo, useState } from 'react'
import { Card, CardBody, Spinner } from 'react-bootstrap'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ActionConfirmModal,
  AppButton,
  HistoryViewModal,
  IconifyIcon,
  ModelHistoryButton,
  showToast,
  useFeaturePermissions,
  useLazyTree,
  useModal,
} from '@/core'
import InfoAlert from '@/components/ui/InfoAlert'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import useModuleFilters from '@/hooks/useModuleFilters'

import { portfolioApi, programApi } from '../../utils/structureApi'
import StructureModal from './components/StructureModal'
import AttachProjectModal from './components/AttachProjectModal'
import DetachConfirmModal from './components/DetachConfirmModal'
import PortfolioHealthModal from './components/PortfolioHealthModal'
import PortfolioDetailModal from './components/PortfolioDetailModal'
import PortfoliosList from './components/PortfoliosList'

export const portfolioNodeKey = (id) => `pf:${id}`
export const programNodeKey = (id) => `pg:${id}`
export const projectNodeKey = (programId, code) => `prj:${programId}:${code}`

const HierarchyTab = ({ companyId }) => {
  const queryClient = useQueryClient()
  const { loading: permissionsLoading, can } = useFeaturePermissions('planning-portfolio')

  const {
    pageNo: page,
    pageSize,
    patchUrl,
  } = useModuleFilters({
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    defaultPageSize: 20,
  })

  // Paginated root portfolios via TanStack Query
  const {
    data: portfolioResponse,
    isLoading: loading,
    refetch: refetchPortfolios,
  } = useQuery({
    queryKey: ['planning-structure-portfolios', companyId, page, pageSize],
    enabled: Boolean(companyId && can.view),
    queryFn: () => portfolioApi.list(companyId, { page, page_size: pageSize }),
  })

  const portfolios = useMemo(
    () => (Array.isArray(portfolioResponse?.results) ? portfolioResponse.results : []),
    [portfolioResponse]
  )

  const portfolioPagination = useMemo(
    () => ({
      currentPage: portfolioResponse?.current_page ?? 1,
      totalPage: portfolioResponse?.total_pages ?? 1,
      previousPage: portfolioResponse?.previous ?? null,
      nextPage: portfolioResponse?.next ?? null,
      totalRecords: portfolioResponse?.count ?? 0,
    }),
    [portfolioResponse]
  )

  const rootNodes = useMemo(
    () =>
      portfolios.map((pf) => ({
        ...pf,
        _kind: 'portfolio',
        _nodeId: portfolioNodeKey(pf.id),
        has_children: true,
      })),
    [portfolios]
  )

  // Unified @/core lazy tree engine driving Portfolio -> Paginated Programs -> Projects
  const tree = useLazyTree({
    roots: rootNodes,
    getId: (node) => node?._nodeId ?? node?.id,
    childPageSize: 5,
    fetchChildren: async (node, { page: childPage = 1 }) => {
      if (node?._kind === 'portfolio') {
        const queryParams = {
          page_size: 5,
          page: childPage,
        }
        if (node.id === '__none__') {
          queryParams.portfolio_isnull = 'true'
        } else {
          queryParams.portfolio = node.id
          queryParams.portfolio_id = node.id
        }
        const res = await programApi.list(companyId, queryParams)
        const results = (res?.results || []).map((pg) => ({
          ...pg,
          _kind: 'program',
          _nodeId: programNodeKey(pg.id),
          has_children: true,
        }))
        const totalPages = res?.total_pages ?? 1
        return {
          results,
          current_page: childPage,
          total_pages: totalPages,
          has_more: childPage < totalPages,
          count: res?.count ?? results.length,
        }
      }

      if (node?._kind === 'program') {
        const detail = await programApi.get(node.id)
        const data = detail?.data || detail
        const projects = data?.projects || data?.program_projects || data?.attached_projects || []
        return projects.map((proj) => ({
          ...proj,
          _kind: 'project',
          _nodeId: projectNodeKey(node.id, proj.project_code),
          has_children: false,
        }))
      }

      return []
    },
    onError: (err) => {
      showToast(err?.message || 'Failed to load hierarchy items.', 'danger')
    },
  })

  // Modals
  const portfolioModal = useModal()
  const programModal = useModal()
  const attachModal = useModal()
  const deleteModal = useModal()
  const healthModal = useModal()
  const detachConfirmModal = useModal()
  const detailModal = useModal()
  const portfolioHistoryModal = useModal()
  const programHistoryModal = useModal()

  const [editingPortfolio, setEditingPortfolio] = useState(null)
  const [editingProgram, setEditingProgram] = useState(null)
  const [programDefaultPortfolio, setProgramDefaultPortfolio] = useState('')
  const [attachTarget, setAttachTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [detachTarget, setDetachTarget] = useState(null)
  const [detaching, setDetaching] = useState(false)
  const [healthData, setHealthData] = useState(null)
  const [selectedPortfolioId, setSelectedPortfolioId] = useState(null)

  const portfolioOptions = useMemo(
    () => portfolios.map((p) => ({ value: String(p.id), label: p.name })),
    [portfolios]
  )

  const reloadPortfolios = () => {
    queryClient.invalidateQueries({ queryKey: ['planning-structure-portfolios', companyId] })
    refetchPortfolios()
  }

  // Actions
  const viewPortfolio = (pf) => {
    setSelectedPortfolioId(pf.id)
    detailModal.show()
  }
  const addPortfolio = () => {
    setEditingPortfolio(null)
    portfolioModal.show()
  }
  const editPortfolio = (pf) => {
    setEditingPortfolio(pf)
    portfolioModal.show()
  }
  const addProgram = (portfolioId = '') => {
    setEditingProgram(null)
    setProgramDefaultPortfolio(portfolioId)
    programModal.show()
  }
  const editProgram = (pg) => {
    setEditingProgram(pg)
    setProgramDefaultPortfolio('')
    programModal.show()
  }
  const attachProject = (pg) => {
    setAttachTarget(pg)
    attachModal.show()
  }

  const viewHealth = async (pf) => {
    setHealthData({ loading: true, portfolio: pf })
    healthModal.show()
    try {
      const h = await portfolioApi.health(pf.id)
      setHealthData({ loading: false, portfolio: pf, data: h })
    } catch (err) {
      setHealthData({ loading: false, portfolio: pf, error: err?.message })
    }
  }

  const askDelete = (kind, record) => {
    setDeleteTarget({ kind, record })
    deleteModal.show()
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      if (deleteTarget.kind === 'portfolio') {
        await portfolioApi.remove(deleteTarget.record.id)
        showToast('Deleted.', 'success')
        reloadPortfolios()
      } else {
        await programApi.remove(deleteTarget.record.id)
        showToast('Deleted.', 'success')
        if (deleteTarget.record.portfolio) {
          await tree.reloadParent(portfolioNodeKey(deleteTarget.record.portfolio))
        }
      }
      deleteModal.hide()
      setDeleteTarget(null)
    } catch (err) {
      showToast(err?.message || 'Failed to delete.', 'danger')
    } finally {
      setDeleting(false)
    }
  }

  const askDetach = (program, project) => {
    setDetachTarget({ program, project })
    detachConfirmModal.show()
  }

  const confirmDetach = async () => {
    if (!detachTarget) return
    setDetaching(true)
    try {
      await programApi.detachProject(detachTarget.program.id, detachTarget.project.project_code)
      showToast('Project detached.', 'success')
      await tree.reloadParent(programNodeKey(detachTarget.program.id))
      detachConfirmModal.hide()
      setDetachTarget(null)
    } catch (err) {
      showToast(err?.message || 'Failed to detach project.', 'danger')
    } finally {
      setDetaching(false)
    }
  }

  if (permissionsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Checking permissions…
      </div>
    )
  }

  if (!can.view) {
    return <AccessDeniedView tabName="Hierarchy" />
  }

  if (!companyId) {
    return <InfoAlert variant="info">Select a company to view the portfolio hierarchy.</InfoAlert>
  }

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <span className="text-muted small">Portfolio → Program → Project hierarchy</span>
        <div className="d-flex gap-2 flex-wrap">
          {portfolios.length > 0 && tree.expandedIds.size > 0 && (
            <AppButton
              variant="soft-secondary"
              size="sm"
              icon="solar:double-alt-arrow-up-linear"
              onClick={tree.collapseAll}
            >
              Collapse All
            </AppButton>
          )}
          {can.create && (
            <AppButton
              variant="primary"
              size="sm"
              icon="solar:add-circle-broken"
              onClick={addPortfolio}
            >
              New Portfolio
            </AppButton>
          )}
          <ModelHistoryButton show={can.view} onClick={portfolioHistoryModal.show}>
            Portfolio History
          </ModelHistoryButton>
          <ModelHistoryButton show={can.view} onClick={programHistoryModal.show}>
            Program History
          </ModelHistoryButton>
        </div>
      </div>

      {loading ? (
        <Card className="border">
          <CardBody className="text-center py-5 text-muted">
            <Spinner animation="border" size="sm" className="me-2" />
            Loading…
          </CardBody>
        </Card>
      ) : portfolios.length === 0 ? (
        <Card className="border">
          <CardBody className="text-center py-5">
            <IconifyIcon
              icon="solar:folder-open-broken"
              className="text-muted mb-2"
              style={{ fontSize: 40 }}
            />
            <p className="text-muted mb-3">
              No portfolios yet. Create the first portfolio to start building the hierarchy.
            </p>
            {can.create && (
              <AppButton variant="primary" icon="solar:add-circle-broken" onClick={addPortfolio}>
                New Portfolio
              </AppButton>
            )}
          </CardBody>
        </Card>
      ) : (
        <PortfoliosList
          portfolios={rootNodes}
          portfolioPagination={portfolioPagination}
          pageSize={pageSize}
          patchUrl={patchUrl}
          tree={tree}
          can={can}
          onViewPortfolio={viewPortfolio}
          onViewHealth={viewHealth}
          onAddProgram={addProgram}
          onEditPortfolio={editPortfolio}
          onDeletePortfolio={(record) => askDelete('portfolio', record)}
          onAttachProject={attachProject}
          onEditProgram={editProgram}
          onDeleteProgram={(record) => askDelete('program', record)}
          onDetachProject={askDetach}
        />
      )}

      {/* Modals */}
      <StructureModal
        show={portfolioModal.open}
        onHide={portfolioModal.hide}
        companyId={companyId}
        type="portfolio"
        record={editingPortfolio}
        onSuccess={reloadPortfolios}
      />
      <StructureModal
        show={programModal.open}
        onHide={programModal.hide}
        companyId={companyId}
        type="program"
        record={editingProgram}
        portfolioOptions={portfolioOptions}
        defaultPortfolio={programDefaultPortfolio}
        onSuccess={async (saved) => {
          const oldPid = editingProgram?.portfolio ? String(editingProgram.portfolio) : ''
          const newPid = saved?.portfolio ? String(saved.portfolio) : ''
          if (newPid) {
            await tree.reloadParent(portfolioNodeKey(newPid))
          }
          if (oldPid && oldPid !== newPid) {
            await tree.reloadParent(portfolioNodeKey(oldPid))
          }
        }}
      />
      <AttachProjectModal
        show={attachModal.open}
        onHide={attachModal.hide}
        program={attachTarget}
        companyId={companyId}
        onSuccess={() => {
          if (attachTarget) {
            tree.reloadParent(programNodeKey(attachTarget.id))
          }
        }}
      />

      <ActionConfirmModal
        show={deleteModal.open}
        onHide={deleteModal.hide}
        onConfirm={confirmDelete}
        variant="danger"
        actionName={`Delete ${deleteTarget?.kind === 'portfolio' ? 'Portfolio' : 'Program'}`}
        title={`Delete ${deleteTarget?.kind === 'portfolio' ? 'Portfolio' : 'Program'}`}
        message={`Delete this ${deleteTarget?.kind}? A ${deleteTarget?.kind} with children cannot be deleted.`}
        itemName={deleteTarget?.record?.name}
        submitting={deleting}
      />

      <DetachConfirmModal
        show={detachConfirmModal.open}
        onHide={detachConfirmModal.hide}
        detachTarget={detachTarget}
        onConfirm={confirmDetach}
        submitting={detaching}
      />

      <PortfolioHealthModal
        show={healthModal.open}
        onHide={healthModal.hide}
        healthData={healthData}
      />

      <PortfolioDetailModal
        show={detailModal.open}
        onHide={detailModal.hide}
        portfolioId={selectedPortfolioId}
      />

      <HistoryViewModal
        show={portfolioHistoryModal.open}
        onHide={portfolioHistoryModal.hide}
        fetchData={() => portfolioApi.modelHistory()}
      />

      <HistoryViewModal
        show={programHistoryModal.open}
        onHide={programHistoryModal.hide}
        fetchData={() => programApi.modelHistory()}
      />
    </>
  )
}

export default HierarchyTab
