'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Col, Modal, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import { usePagePermissions } from '@/hooks/usePermissions'
import useOpt from '@/hooks/useOpt'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import { assetCategoryApi } from '../asset-category/utils/assetCategoryApi'
import { assetAssignmentApi } from './utils/assetAssignmentApi'
import AssetAssignmentFilters from './components/AssetAssignmentFilters'

const AssetAssignmentPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-assignment', ['view', 'create', 'audit-view-model'])

  const can = useMemo(
    () => ({
      create: hasPermission('create'),
      auditViewModel: hasPermission('audit-view-model'),
    }),
    [hasPermission],
  )

  const [initLoading, setInitLoading] = useState(true)
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [statuses, setStatuses] = useState([])
  const [status, setStatus] = useState(searchParams.get('status') || '')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showHistoryModal, setShowHistoryModal] = useState(false)

  const loadStatusUtils = useCallback(async (companyId) => {
    if (!companyId) {
      setStatuses([])
      return
    }

    try {
      const data = await assetAssignmentApi.getUtils(companyId)
      const statusEntries = Object.entries(data.status || {})
      setStatuses(statusEntries.map(([value, label]) => ({ id: value, name: label })))
    } catch (err) {
      setStatuses([])
      showToast(err.message || 'Failed to load assignment statuses.', 'danger')
    }
  }, [])

  const loadCompanies = useCallback(async () => {
    try {
      const data = await assetCategoryApi.getUtils(null)
      const companyList = data.companies || []
      setCompanies(companyList)

      if (companyList.length > 0) {
        const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
        let targetCompanyId = urlCompanyId

        if (!targetCompanyId || !companyList.some((item) => String(item.id) === String(targetCompanyId))) {
          targetCompanyId = companyList[0].id.toString()
        }

        setCompany(targetCompanyId)

        if (String(urlCompanyId || '') !== String(targetCompanyId || '')) {
          patchUrl('company', targetCompanyId)
        }

        await loadStatusUtils(targetCompanyId)
      }
    } catch (err) {
      setCompanies([])
      setStatuses([])
      showToast(err.message || 'Failed to load asset assignment filters.', 'danger')
    } finally {
      setInitLoading(false)
    }
  }, [loadStatusUtils, patchUrl, searchParams])

  useEffect(() => {
    loadCompanies()
  }, [loadCompanies])

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusOptions = useOpt(statuses, 'id', 'name')

  const canResetFilter = useMemo(() => Boolean(String(status || '').trim()), [status])

  const handleCompanyChange = useCallback(
    async (value) => {
      setCompany(value)
      setStatus('')
      patchUrl({ company: value }, ['status'])
      await loadStatusUtils(value)
    },
    [loadStatusUtils, patchUrl],
  )

  const handleStatusChange = useCallback(
    (value) => {
      setStatus(value)
      patchUrl('status', value)
    },
    [patchUrl],
  )

  const handleResetFilter = useCallback(() => {
    setStatus('')
    patchUrl({}, ['status'])
  }, [patchUrl])

  const handleOpenCreate = useCallback(() => setShowCreateModal(true), [])
  const handleOpenHistory = useCallback(() => setShowHistoryModal(true), [])

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Assignments"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="asset-assignment" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Assignments" />
        <Row>
          <Col xl={12}>
            <AssetAssignmentFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusOptions}
              status={status}
              onStatusChange={handleStatusChange}
              onResetFilter={handleResetFilter}
              canResetFilter={canResetFilter}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateAssignment={handleOpenCreate}
              onOpenHistory={handleOpenHistory}
            />
          </Col>
        </Row>

        <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} centered>
          <Modal.Header closeButton>
            <Modal.Title>Create Assignment</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p className="mb-0">Create assignment modal placeholder. We will wire the form next.</p>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowCreateModal(false)}>
              Close
            </Button>
          </Modal.Footer>
        </Modal>

        <Modal show={showHistoryModal} onHide={() => setShowHistoryModal(false)} centered>
          <Modal.Header closeButton>
            <Modal.Title>Assignment History</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p className="mb-0">Assignment history modal placeholder. We will connect the history data next.</p>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowHistoryModal(false)}>
              Close
            </Button>
          </Modal.Footer>
        </Modal>
      </>
    </PageAccessGuard>
  )
}

export default AssetAssignmentPage
