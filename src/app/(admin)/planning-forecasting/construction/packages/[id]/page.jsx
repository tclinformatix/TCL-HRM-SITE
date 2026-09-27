'use client'

import { useCallback, useEffect, useState } from 'react'
import { Row, Col } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import StatusBadge from '@/components/ui/StatusBadge'
import AppButton from '@/components/ui/AppButton'
import SmartTableSection from '@/components/table/SmartTableSection'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { subcontractPackageApi } from '../../_features/subcontracts/utils/subcontractApi'
import PackageLineModal from '../../_features/subcontracts/packages/modals/PackageLineModal'
import EditPackageModal from '../../_features/subcontracts/packages/modals/EditPackageModal'
import usePackageLinesTableConfig from '../../_features/subcontracts/packages/hooks/usePackageLinesTableConfig'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatMoney } from '@/utils/numberFormatter'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'

export default function SubcontractPackageDetailPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const id = params.id

  const { loading: permissionsLoading, can } = useModulePermissions('construction-contract')

  const [detail, setDetail] = useState(null)
  const [lines, setLines] = useState([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [acting, setActing] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  // Line pagination states
  const [linePage, setLinePage] = useState(() => Number(searchParams.get('line_page')) || 1)
  const [linePageSize, setLinePageSize] = useState(() => Number(searchParams.get('line_page_size')) || 20)
  const [linePagination, setLinePagination] = useState({
    currentPage: 1,
    totalPage: 1,
    totalRecords: 0,
  })

  // Sync state to URL search params
  useEffect(() => {
    const paramsObj = new URLSearchParams(window.location.search)
    let changed = false
    if (Number(paramsObj.get('line_page')) !== linePage) {
      paramsObj.set('line_page', String(linePage))
      changed = true
    }
    if (Number(paramsObj.get('line_page_size')) !== linePageSize) {
      paramsObj.set('line_page_size', String(linePageSize))
      changed = true
    }
    if (changed) {
      router.replace(`${window.location.pathname}?${paramsObj.toString()}`, { scroll: false })
    }
  }, [linePage, linePageSize, router])

  // Sync URL search params to state
  useEffect(() => {
    const urlPage = Number(searchParams.get('line_page')) || 1
    const urlSize = Number(searchParams.get('line_page_size')) || 20
    if (urlPage !== linePage) {
      setLinePage(urlPage)
    }
    if (urlSize !== linePageSize) {
      setLinePageSize(urlSize)
    }
  }, [searchParams, linePage, linePageSize])

  // Edit states
  const [editModalOpen, setEditModalOpen] = useState(false)

  // Selected line for editing or history
  const [activeLine, setActiveLine] = useState(null)
  const lineModal = useModal()
  const lineHistoryModal = useModal()
  const lineModelHistoryModal = useModal()
  const awardConfirmModal = useModal()

  const loadLines = useCallback(async (page = linePage, size = linePageSize) => {
    if (!id) return
    try {
      const linesData = await subcontractPackageApi.fetchLines(id, {
        page,
        page_size: size,
      })
      setLines(linesData?.results || linesData || [])
      if (linesData && typeof linesData === 'object' && 'current_page' in linesData) {
        setLinePagination({
          currentPage: linesData.current_page || 1,
          totalPage: linesData.total_pages || 1,
          totalRecords: linesData.count || 0,
        })
      } else {
        const total = Array.isArray(linesData) ? linesData.length : 0
        setLinePagination({
          currentPage: 1,
          totalPage: 1,
          totalRecords: total,
        })
      }
    } catch (err) {
      showToast(err.message || 'Failed to load package BOQ lines.', 'danger')
    }
  }, [id, linePage, linePageSize])

  const loadDetail = useCallback(async (showLoading = true) => {
    if (!id) return
    if (showLoading === true) {
      setLoading(true)
    }
    setApiError(null)
    try {
      const res = await subcontractPackageApi.get(id)
      const data = res?.data || res
      setDetail(data)
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load subcontract package details.', 'danger')
      }
    } finally {
      if (showLoading === true) {
        setLoading(false)
      }
    }
  }, [id])

  useEffect(() => {
    loadDetail()
  }, [loadDetail, refreshKey])

  useEffect(() => {
    loadLines(linePage, linePageSize)
  }, [loadLines, linePage, linePageSize, refreshKey])

  const act = async (fn, msg) => {
    setActing(true)
    try {
      await fn()
      showToast(msg, 'success')
      await loadDetail(false)
      setRefreshKey((k) => k + 1)
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setActing(false)
    }
  }

  const handleAward = () => {
    act(() => subcontractPackageApi.award(id), 'Package awarded — committed cost recorded.')
  }

  const handleAddLine = () => {
    setActiveLine(null)
    lineModal.show()
  }

  const handleEditLine = (line) => {
    setActiveLine(line)
    lineModal.show()
  }

  const handleDeleteLine = (lineId) => {
    act(() => subcontractPackageApi.deleteLine(lineId), 'Line removed.')
  }

  const handleLineHistory = (line) => {
    setActiveLine(line)
    lineHistoryModal.show()
  }

  const canEdit = can.update && !!detail?.can_edit
  const canDelete = can.delete && !!detail?.can_delete
  const canAward = can.update && !!detail?.can_award

  const { columns: lineColumns, actions: lineActions } = usePackageLinesTableConfig({
    onHistory: (line) => handleLineHistory(line),
    onEdit: (line) => handleEditLine(line),
    onDelete: (line) => handleDeleteLine(line.id),
    canEdit,
    can,
  })


  return (
    <PageAccessGuard featureName='construction-contract' requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || loading}
        subName="Planning & Forecasting"
        title="Subcontract Package Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Details...'}
      >
        {detail && (
          <>
            <DetailsPageHeader
              record={detail}
              can={can}
              api={subcontractPackageApi}
              modelName="SubcontractPackage"
              title={detail ? `Package Details — ${detail.package_no}` : 'Subcontract Package Details'}
              subTitle={
                <div className="d-flex align-items-center gap-2 mt-1">
                  <StatusBadge value={detail.status} status_display={detail.status_display} />
                  {detail.project_code && (
                    <span className="text-muted font-monospace">{detail.project_code}</span>
                  )}
                </div>
              }
              fallbackUrl={`/planning-forecasting/construction?tab=subcontracts&sub_tab=packages${detail?.company ? `&company_id=${detail.company}` : ''}`}
              isEditing={false}
              setIsEditing={() => setEditModalOpen(true)}
              onDelete={() => subcontractPackageApi.remove(id)}
              onDeleteSuccess={() => router.push(`/planning-forecasting/construction?tab=subcontracts&sub_tab=packages${detail?.company ? `&company_id=${detail.company}` : ''}`)}
              historyFetchData={() => subcontractPackageApi.getHistory(id)}
              canUpdate={canEdit}
              canDelete={canDelete}
              enableWorkflow={false}
              canSubmit={can.update}
              extraActions={
                canAward && (
                  <AppButton
                    variant="soft-success"
                    size="sm"
                    icon="solar:medal-star-broken"
                    loading={acting}
                    onClick={awardConfirmModal.show}
                  >
                    Award Package
                  </AppButton>
                )
              }
              actions={['edit', 'delete', 'history']}
            />

            <Row className="gy-3 gx-3">
              <Col xs={12}>
                <DetailsCard title="Package Specifications">
                  <DetailsField label="Package Number" value={detail.package_no} fontMonospace />
                  <DetailsField label="Title" value={detail.title} />
                  <DetailsField label="Project Code" value={detail.project_code} fontMonospace />
                  <DetailsField label="Execution Mode" value={detail.execution_mode_display || detail.execution_mode || '—'} />
                  {detail.execution_mode === 'subcontract' && (
                    <DetailsField
                      label="Subcontractor"
                      value={
                        detail.subcontractor?.code
                          ? `${detail.subcontractor.supplier_name} (${detail.subcontractor.code})`
                          : detail.subcontractor?.supplier_name || '—'
                      }
                    />
                  )}
                  <DetailsField
                    label="Value"
                    value={detail.package_value != null ? `${formatMoney(detail.package_value)} ${detail.currency_code || ''}` : '—'}
                    fontMonospace
                    className="fw-semibold text-primary"
                  />
                  <DetailsField label="Retention %" value={detail.retention_pct != null ? `${detail.retention_pct}%` : '—'} />
                  <DetailsField label="Advance %" value={detail.advance_pct != null ? `${detail.advance_pct}%` : '—'} />
                  <DetailsField label="Adv. Recovery %" value={detail.advance_recovery_pct != null ? `${detail.advance_recovery_pct}%` : '—'} />
                  <DetailsField label="Back to Back" value={detail.is_back_to_back ? 'Yes' : 'No'} />
                  <DetailsField label="Awarded At" value={detail.awarded_at ? formatDate(detail.awarded_at) : '—'} />
                </DetailsCard>
              </Col>

              {/* BOQ Lines Section */}
              <Col xs={12}>
                <SmartTableSection
                  label="BOQ Lines"
                  titleIcon="solar:list-broken"
                  data={lines}
                  columns={lineColumns}
                  actions={lineActions}
                  can={can}
                  company={detail?.company}
                  showSerial={true}
                  emptyText="No lines recorded."
                  pagination={linePagination}
                  pageSize={linePageSize}
                  onPageSizeChange={(size) => {
                    setLinePageSize(size)
                    setLinePage(1)
                  }}
                  onPageChange={(page) => {
                    setLinePage(page)
                  }}
                  searchActions={
                    <div className="d-flex align-items-center gap-2">
                      {canEdit && (
                        <AppButton
                          variant="soft-primary"
                          size="sm"
                          icon="solar:add-circle-broken"
                          onClick={handleAddLine}
                        >
                          Add Line
                        </AppButton>
                      )}
                      <ModelHistoryButton
                        show={can.auditViewModel}
                        onClick={lineModelHistoryModal.show}
                      />
                    </div>
                  }
                />
              </Col>
            </Row>

            <EditPackageModal
              show={editModalOpen}
              onHide={() => setEditModalOpen(false)}
              detail={detail}
              onSaved={() => {
                loadDetail(false)
                setRefreshKey((k) => k + 1)
              }}
            />

            <PackageLineModal
              show={lineModal.open}
              onHide={lineModal.hide}
              packageId={id}
              project={detail.project_code}
              companyId={detail.company}
              line={activeLine}
              onSaved={() => {
                loadLines(linePage, linePageSize)
                loadDetail(false)
              }}
            />

            <HistoryViewModal
              show={lineModelHistoryModal.open}
              onHide={lineModelHistoryModal.hide}
              fetchData={() => subcontractPackageApi.getLineModelHistory({ package: id, package_id: id })}
              modelName="Subcontract Package BOQ Lines"
            />

            {activeLine && (
              <RecordHistoryModal
                show={lineHistoryModal.open}
                onHide={lineHistoryModal.hide}
                fetchData={() => subcontractPackageApi.getLineHistory(activeLine.id)}
                title={`Line History — ${activeLine.description}`}
              />
            )}

            <ActionConfirmModal
              show={awardConfirmModal.open}
              onHide={awardConfirmModal.hide}
              onConfirm={() => {
                awardConfirmModal.hide()
                handleAward()
              }}
              title="Award Subcontract Package"
              message="Are you sure you want to award this subcontract package? This records committed costs in the WIP report and cannot be undone."
              actionName="Award Package"
              variant="success"
              icon="solar:medal-star-broken"
            />
          </>
        )}
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
