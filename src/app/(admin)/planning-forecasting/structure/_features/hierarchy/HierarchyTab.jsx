'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, Modal, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'

import RagChip from '@/components/planning/RagChip'
import { portfolioApi, programApi } from '../../utils/structureApi'
import { planningCommonApi } from '../../../_shared/planningApi'
import CreatePortfolioModal from './components/CreatePortfolioModal'
import CreateProgramModal from './components/CreateProgramModal'
import AttachProjectModal from './components/AttachProjectModal'
import PortfolioCard from './components/PortfolioCard'
import ProgramItem from './components/ProgramItem'

const HierarchyTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('portfolio-hierarchy')
  const [portfolios, setPortfolios] = useState([])
  const [programs, setPrograms] = useState([])
  const [projectOptions, setProjectOptions] = useState([])
  const [loading, setLoading] = useState(false)

  const [expandedPortfolios, setExpandedPortfolios] = useState({})
  const [expandedPrograms, setExpandedPrograms] = useState({})
  const [programDetails, setProgramDetails] = useState({}) // id → { loading, projects }

  // modal state
  const portfolioModal = useModal()
  const programModal = useModal()
  const attachModal = useModal()
  const deleteModal = useModal()
  const healthModal = useModal()

  const [editingPortfolio, setEditingPortfolio] = useState(null)
  const [editingProgram, setEditingProgram] = useState(null)
  const [programDefaultPortfolio, setProgramDefaultPortfolio] = useState('')
  const [attachTarget, setAttachTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null) // { kind, record }
  const [deleting, setDeleting] = useState(false)
  const [healthData, setHealthData] = useState(null)

  const load = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try {
      const [pf, pg, utils] = await Promise.all([
        portfolioApi.list(companyId),
        programApi.list(companyId),
        planningCommonApi.getUtils(companyId),
      ])
      setPortfolios(pf?.results || [])
      setPrograms(pg?.results || [])
      setProjectOptions((utils?.projects || []).map((p) => ({ value: p.project_code, label: `${p.project_name} (${p.project_code})` })))
    } catch (err) {
      showToast(err.message || 'Failed to load hierarchy.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId])

  useEffect(() => { load() }, [load])

  const portfolioOptions = useMemo(() => portfolios.map((p) => ({ value: String(p.id), label: p.name })), [portfolios])
  const programsByPortfolio = useMemo(() => {
    const map = {}
    programs.forEach((pg) => {
      const key = pg.portfolio ? String(pg.portfolio) : '__none__'
      ;(map[key] = map[key] || []).push(pg)
    })
    return map
  }, [programs])

  const loadProgramProjects = useCallback(async (programId) => {
    setProgramDetails((d) => ({ ...d, [programId]: { loading: true, projects: d[programId]?.projects || [] } }))
    try {
      const detail = await programApi.get(programId)
      const data = detail?.data || detail
      const projects = data.projects || data.program_projects || data.attached_projects || []
      setProgramDetails((d) => ({ ...d, [programId]: { loading: false, projects } }))
    } catch (err) {
      showToast(err.message || 'Failed to load projects.', 'danger')
      setProgramDetails((d) => ({ ...d, [programId]: { loading: false, projects: [] } }))
    }
  }, [])

  const togglePortfolio = (id) => setExpandedPortfolios((s) => ({ ...s, [id]: !s[id] }))
  const toggleProgram = (id) => {
    setExpandedPrograms((s) => {
      const next = { ...s, [id]: !s[id] }
      if (next[id] && !programDetails[id]) loadProgramProjects(id)
      return next
    })
  }

  // actions
  const addPortfolio = () => { setEditingPortfolio(null); portfolioModal.show() }
  const editPortfolio = (pf) => { setEditingPortfolio(pf); portfolioModal.show() }
  const addProgram = (portfolioId = '') => { setEditingProgram(null); setProgramDefaultPortfolio(portfolioId); programModal.show() }
  const editProgram = (pg) => { setEditingProgram(pg); setProgramDefaultPortfolio(''); programModal.show() }
  const attachProject = (pg) => { setAttachTarget(pg); attachModal.show() }

  const viewHealth = async (pf) => {
    setHealthData({ loading: true, portfolio: pf })
    healthModal.show()
    try {
      const h = await portfolioApi.health(pf.id)
      setHealthData({ loading: false, portfolio: pf, data: h })
    } catch (err) {
      setHealthData({ loading: false, portfolio: pf, error: err.message })
    }
  }

  const askDelete = (kind, record) => { setDeleteTarget({ kind, record }); deleteModal.show() }
  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      if (deleteTarget.kind === 'portfolio') await portfolioApi.remove(deleteTarget.record.id)
      else await programApi.remove(deleteTarget.record.id)
      showToast('Deleted.', 'success')
      deleteModal.hide()
      setDeleteTarget(null)
      load()
    } catch (err) {
      showToast(err.message || 'Failed to delete.', 'danger')
    } finally {
      setDeleting(false)
    }
  }

  const detachProject = async (program, project) => {
    try {
      await programApi.detachProject(program.id, project.project_code)
      showToast('Project detached.', 'success')
      loadProgramProjects(program.id)
    } catch (err) {
      showToast(err.message || 'Failed to detach project.', 'danger')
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
        {can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={addPortfolio}>New Portfolio</AppButton>}
      </div>

      {loading ? (
        <Card className="border"><CardBody className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />Loading…</CardBody></Card>
      ) : (
        <>
          {portfolios.length === 0 && (programsByPortfolio.__none__ || []).length === 0 ? (
            <Card className="border">
              <CardBody className="text-center py-5">
                <IconifyIcon icon="solar:folder-open-broken" className="text-muted mb-2" style={{ fontSize: 40 }} />
                <p className="text-muted mb-3">No portfolios yet. Create the first portfolio to start building the hierarchy.</p>
                {can.create && <AppButton variant="primary" icon="solar:add-circle-broken" onClick={addPortfolio}>New Portfolio</AppButton>}
              </CardBody>
            </Card>
          ) : (
            <>
              {portfolios.map((pf) => (
                <PortfolioCard
                  key={pf.id}
                  portfolio={pf}
                  expanded={expandedPortfolios}
                  onToggle={togglePortfolio}
                  programs={programsByPortfolio[String(pf.id)] || []}
                  expandedPrograms={expandedPrograms}
                  onToggleProgram={toggleProgram}
                  programDetails={programDetails}
                  can={can}
                  onViewHealth={viewHealth}
                  onAddProgram={addProgram}
                  onEditPortfolio={editPortfolio}
                  onDeletePortfolio={(record) => askDelete('portfolio', record)}
                  onAttachProject={attachProject}
                  onEditProgram={editProgram}
                  onDeleteProgram={(record) => askDelete('program', record)}
                  onDetachProject={detachProject}
                />
              ))}

              {(programsByPortfolio.__none__ || []).length > 0 && (
                <Card className="border mb-2">
                  <CardBody>
                    <div className="text-muted small mb-2 fw-semibold text-uppercase">Unassigned Programs</div>
                    {programsByPortfolio.__none__.map((pg) => (
                      <ProgramItem
                        key={pg.id}
                        program={pg}
                        expanded={expandedPrograms}
                        onToggle={toggleProgram}
                        programDetails={programDetails}
                        can={can}
                        onAttach={attachProject}
                        onEdit={editProgram}
                        onDelete={(kind, record) => askDelete(kind, record)}
                        onDetach={detachProject}
                      />
                    ))}
                  </CardBody>
                </Card>
              )}
            </>
          )}
        </>
      )}

      {/* Modals */}
      <CreatePortfolioModal show={portfolioModal.open} onHide={portfolioModal.hide} companyId={companyId} record={editingPortfolio} onSuccess={load} />
      <CreateProgramModal show={programModal.open} onHide={programModal.hide} companyId={companyId} record={editingProgram} portfolioOptions={portfolioOptions} defaultPortfolio={programDefaultPortfolio} onSuccess={load} />
      <AttachProjectModal show={attachModal.open} onHide={attachModal.hide} program={attachTarget} projectOptions={projectOptions} onSuccess={() => attachTarget && loadProgramProjects(attachTarget.id)} />

      <DeleteConfirmModal
        show={deleteModal.open}
        onHide={deleteModal.hide}
        onConfirm={confirmDelete}
        title={`Delete ${deleteTarget?.kind === 'portfolio' ? 'Portfolio' : 'Program'}`}
        message={`Delete this ${deleteTarget?.kind}? A ${deleteTarget?.kind} with children cannot be deleted.`}
        itemName={deleteTarget?.record?.name}
        submitting={deleting}
      />

      <Modal show={healthModal.open} onHide={healthModal.hide} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fs-16 fw-semibold d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:heart-pulse-broken" className="text-info" />
            Portfolio Health — {healthData?.portfolio?.name}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {healthData?.loading ? (
            <div className="text-center py-4"><Spinner animation="border" size="sm" /></div>
          ) : healthData?.error ? (
            <div className="alert alert-danger">{healthData.error}</div>
          ) : (
            <>
              <div className="mb-3 d-flex align-items-center gap-2">
                <span className="text-muted">Composite:</span>
                <RagChip level={healthData?.data?.composite || healthData?.data?.health || 'not_planned'} size="md" />
              </div>
              <div className="d-flex gap-2 flex-wrap">
                {['green', 'amber', 'red', 'unknown'].map((k) => (
                  <span key={k} className="badge bg-light text-dark border">
                    {k}: {healthData?.data?.rag?.[k] ?? 0}
                  </span>
                ))}
              </div>
            </>
          )}
        </Modal.Body>
      </Modal>
    </>
  )
}

export default HierarchyTab
