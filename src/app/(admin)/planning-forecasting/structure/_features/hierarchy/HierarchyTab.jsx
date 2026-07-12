'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import useModuleFilters from '@/hooks/useModuleFilters'

import { portfolioApi, programApi } from '../../utils/structureApi'
import StructureModal from './components/StructureModal'
import AttachProjectModal from './components/AttachProjectModal'
import DetachConfirmModal from './components/DetachConfirmModal'
import PortfolioHealthModal from './components/PortfolioHealthModal'
import PortfolioDetailModal from './components/PortfolioDetailModal'
import PortfoliosList from './components/PortfoliosList'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import HistoryViewModal from '@/components/modals/HistoryViewModal'

const HierarchyTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('portfolio-hierarchy')
  const [portfolios, setPortfolios] = useState([])
  const [loading, setLoading] = useState(false)
  const [portfolioPrograms, setPortfolioPrograms] = useState({}) // portfolioId -> { loading, programs: [], currentPage: 1, totalPages: 1, hasMore: false }

  const {
    pageNo: page,
    pageSize,
    patchUrl,
  } = useModuleFilters({
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    defaultPageSize: 20,
  })

  const [portfolioPagination, setPortfolioPagination] = useState({
    currentPage: 1,
    totalPage: 1,
    previousPage: null,
    nextPage: null,
    totalRecords: 0,
  })

  const [expandedPortfolios, setExpandedPortfolios] = useState({})
  const [expandedPrograms, setExpandedPrograms] = useState({})
  const [programDetails, setProgramDetails] = useState({}) // id → { loading, projects }

  // modal state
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
  const [deleteTarget, setDeleteTarget] = useState(null) // { kind, record }
  const [deleting, setDeleting] = useState(false)
  const [detachTarget, setDetachTarget] = useState(null) // { program, project }
  const [detaching, setDetaching] = useState(false)
  const [healthData, setHealthData] = useState(null)
  const [selectedPortfolioId, setSelectedPortfolioId] = useState(null)

  const loadPortfolioPrograms = useCallback(async (portfolioId, pageNum = 1) => {
    setPortfolioPrograms((s) => ({
      ...s,
      [portfolioId]: {
        loading: true,
        programs: pageNum === 1 ? [] : (s[portfolioId]?.programs || []),
        currentPage: pageNum,
        totalPages: s[portfolioId]?.totalPages ?? 1,
        hasMore: s[portfolioId]?.hasMore ?? false,
      }
    }))
    try {
      const queryParams = {
        page_size: 5,
        page: pageNum,
      }
      if (portfolioId === '__none__') {
        queryParams.portfolio_isnull = 'true'
      } else {
        queryParams.portfolio = portfolioId
        queryParams.portfolio_id = portfolioId
      }
      const res = await programApi.list(companyId, queryParams)
      const results = res?.results || []
      const totalPages = res?.total_pages ?? 1
      const hasMore = pageNum < totalPages

      setPortfolioPrograms((s) => ({
        ...s,
        [portfolioId]: {
          loading: false,
          programs: pageNum === 1 ? results : [...(s[portfolioId]?.programs || []), ...results],
          currentPage: pageNum,
          totalPages,
          hasMore,
        }
      }))
    } catch (err) {
      showToast(err.message || 'Failed to load programs.', 'danger')
      setPortfolioPrograms((s) => ({
        ...s,
        [portfolioId]: {
          ...(s[portfolioId] || {}),
          loading: false,
        }
      }))
    }
  }, [companyId])

  const loadMorePrograms = useCallback((portfolioId) => {
    const data = portfolioPrograms[portfolioId]
    if (data && !data.loading && data.hasMore) {
      loadPortfolioPrograms(portfolioId, data.currentPage + 1)
    }
  }, [portfolioPrograms, loadPortfolioPrograms])

  const load = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try {
      const pf = await portfolioApi.list(companyId, {
 page,
page_size: pageSize 
})
      setPortfolios(pf?.results || [])
      setPortfolioPagination({
        currentPage: pf?.current_page ?? 1,
        totalPage: pf?.total_pages ?? 1,
        previousPage: pf?.previous,
        nextPage: pf?.next,
        totalRecords: pf?.count ?? 0,
      })
      setPortfolioPrograms({})
    } catch (err) {
      showToast(err.message || 'Failed to load hierarchy.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, page, pageSize, loadPortfolioPrograms])

  useEffect(() => { load() }, [load])

  const portfolioOptions = useMemo(() => portfolios.map((p) => ({
 value: String(p.id),
label: p.name 
})), [portfolios])

  const loadProgramProjects = useCallback(async (programId) => {
    setProgramDetails((d) => ({
 ...d,
[programId]: {
 loading: true,
projects: d[programId]?.projects || [] 
} 
}))
    try {
      const detail = await programApi.get(programId)
      const data = detail?.data || detail
      const projects = data.projects || data.program_projects || data.attached_projects || []
      setProgramDetails((d) => ({
 ...d,
[programId]: {
 loading: false,
projects 
} 
}))
    } catch (err) {
      showToast(err.message || 'Failed to load projects.', 'danger')
      setProgramDetails((d) => ({
 ...d,
[programId]: {
 loading: false,
projects: [] 
} 
}))
    }
  }, [])

  const togglePortfolio = (id) => {
    setExpandedPortfolios((s) => {
      const next = {
 ...s,
[id]: !s[id] 
}
      if (next[id] && !portfolioPrograms[id]) {
        loadPortfolioPrograms(id, 1)
      }
      return next
    })
  }

  const toggleProgram = (id) => {
    setExpandedPrograms((s) => {
      const next = {
 ...s,
[id]: !s[id] 
}
      if (next[id] && !programDetails[id]) loadProgramProjects(id)
      return next
    })
  }

  // actions
  const viewPortfolio = (pf) => {
    setSelectedPortfolioId(pf.id)
    detailModal.show()
  }
  const addPortfolio = () => { setEditingPortfolio(null); portfolioModal.show() }
  const editPortfolio = (pf) => { setEditingPortfolio(pf); portfolioModal.show() }
  const addProgram = (portfolioId = '') => { setEditingProgram(null); setProgramDefaultPortfolio(portfolioId); programModal.show() }
  const editProgram = (pg) => { setEditingProgram(pg); setProgramDefaultPortfolio(''); programModal.show() }
  const attachProject = (pg) => { setAttachTarget(pg); attachModal.show() }

  const viewHealth = async (pf) => {
    setHealthData({
 loading: true,
portfolio: pf 
})
    healthModal.show()
    try {
      const h = await portfolioApi.health(pf.id)
      setHealthData({
 loading: false,
portfolio: pf,
data: h 
})
    } catch (err) {
      setHealthData({
 loading: false,
portfolio: pf,
error: err.message 
})
    }
  }

  const askDelete = (kind, record) => { setDeleteTarget({
 kind,
record 
}); deleteModal.show() }
  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      if (deleteTarget.kind === 'portfolio') {
        await portfolioApi.remove(deleteTarget.record.id)
        showToast('Deleted.', 'success')
        load()
      } else {
        await programApi.remove(deleteTarget.record.id)
        showToast('Deleted.', 'success')
        if (deleteTarget.record.portfolio) {
          loadPortfolioPrograms(String(deleteTarget.record.portfolio), 1)
        }
      }
      deleteModal.hide()
      setDeleteTarget(null)
    } catch (err) {
      showToast(err.message || 'Failed to delete.', 'danger')
    } finally {
      setDeleting(false)
    }
  }

  const askDetach = (program, project) => {
    setDetachTarget({
 program,
project 
})
    detachConfirmModal.show()
  }

  const confirmDetach = async () => {
    if (!detachTarget) return
    setDetaching(true)
    try {
      await programApi.detachProject(detachTarget.program.id, detachTarget.project.project_code)
      showToast('Project detached.', 'success')
      loadProgramProjects(detachTarget.program.id)
      detachConfirmModal.hide()
      setDetachTarget(null)
    } catch (err) {
      showToast(err.message || 'Failed to detach project.', 'danger')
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

  if (!companyId) return <InfoAlert variant="info">Select a company to view the portfolio hierarchy.</InfoAlert>

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="text-muted small">Portfolio → Program → Project hierarchy</span>
        <div className="d-flex gap-2">
          {can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={addPortfolio}>New Portfolio</AppButton>}
          <ModelHistoryButton
            show={can.view}
            onClick={portfolioHistoryModal.show}
          >
            Portfolio History
          </ModelHistoryButton>
          <ModelHistoryButton
            show={can.view}
            onClick={programHistoryModal.show}
          >
            Program History
          </ModelHistoryButton>
        </div>
      </div>

      {loading ? (
        <Card className="border"><CardBody className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />Loading…</CardBody></Card>
      ) : (
        <>
          {portfolios.length === 0 ? (
            <Card className="border">
              <CardBody className="text-center py-5">
                <IconifyIcon icon="solar:folder-open-broken" className="text-muted mb-2" style={{ fontSize: 40 }} />
                <p className="text-muted mb-3">No portfolios yet. Create the first portfolio to start building the hierarchy.</p>
                {can.create && <AppButton variant="primary" icon="solar:add-circle-broken" onClick={addPortfolio}>New Portfolio</AppButton>}
              </CardBody>
            </Card>
          ) : (
            <>
              <PortfoliosList
                portfolios={portfolios}
                portfolioPagination={portfolioPagination}
                pageSize={pageSize}
                patchUrl={patchUrl}
                expandedPortfolios={expandedPortfolios}
                onTogglePortfolio={togglePortfolio}
                portfolioPrograms={portfolioPrograms}
                onLoadMorePrograms={loadMorePrograms}
                expandedPrograms={expandedPrograms}
                onToggleProgram={toggleProgram}
                programDetails={programDetails}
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

              {null}
            </>
          )}
        </>
      )}

      {/* Modals */}
      <StructureModal
        show={portfolioModal.open}
        onHide={portfolioModal.hide}
        companyId={companyId}
        type="portfolio"
        record={editingPortfolio}
        onSuccess={load}
      />
      <StructureModal
        show={programModal.open}
        onHide={programModal.hide}
        companyId={companyId}
        type="program"
        record={editingProgram}
        portfolioOptions={portfolioOptions}
        defaultPortfolio={programDefaultPortfolio}
        onSuccess={(saved) => {
          const oldPid = editingProgram?.portfolio ? String(editingProgram.portfolio) : ''
          const newPid = saved?.portfolio ? String(saved.portfolio) : ''
          if (newPid) {
            loadPortfolioPrograms(newPid, 1)
          }
          if (oldPid && oldPid !== newPid) {
            loadPortfolioPrograms(oldPid, 1)
          }
        }}
      />
      <AttachProjectModal show={attachModal.open} onHide={attachModal.hide} program={attachTarget} companyId={companyId} onSuccess={() => attachTarget && loadProgramProjects(attachTarget.id)} />

      <DeleteConfirmModal
        show={deleteModal.open}
        onHide={deleteModal.hide}
        onConfirm={confirmDelete}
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
