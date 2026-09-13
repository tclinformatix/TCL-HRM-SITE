import { useState, useEffect, useCallback } from 'react'
import { Row, Col } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import useUrlFilter from '@/hooks/useUrlFilter'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SmartTableSection from '@/components/table/SmartTableSection'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import AppButton from '@/components/ui/AppButton'
import { usePrintTemplateTableConfig } from '../hooks/usePrintTemplateTableConfig'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import ChequeTemplateModal from '../modals/ChequeTemplateModal'
import { chequePrintApi, openPdfBlob } from '../utils/chequePrintApi'
import { toArray, parsePagination, EMPTY_PAGINATION } from '../utils/helper'

/** Manage per-bank cheque print templates (positions + calibration). */
const PrintTemplatesTab = ({
  companyId,
  companyOptions,
  onCompany,
  uiPermissions,
  showAlert,
}) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const page = Number(searchParams.get('page') || '1')
  const pageSize = Number(searchParams.get('page_size') || '20')
  const searchParam = searchParams.get('search') || ''

  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [searchText, setSearchText] = useState(searchParam)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  const fetchData = useCallback(async () => {
    if (!companyId || companyId === 'undefined' || companyId === 'null') return
    try {
      setLoading(true)
      const res = await chequePrintApi.templates.fetch({
        company: companyId,
        page,
        page_size: pageSize,
        search: searchParam || undefined,
      })
      setItems(toArray(res?.data ?? res?.results ?? res))
      setPagination(parsePagination(res))
    } catch (e) {
      showAlert(`Failed to load templates: ${e.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, page, pageSize, searchParam]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (uiPermissions.canView) fetchData()
  }, [fetchData, uiPermissions.canView])

  const filtered = items

  const setDefault = async (t) => {
    try {
      setBusy(true)
      await chequePrintApi.templates.setDefault(t.id, companyId)
      showAlert('Default set', 'success')
      await fetchData()
    } catch (e) {
      showAlert(e.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const testPrint = async (t) => {
    try {
      const blob = await chequePrintApi.templates.testPrint(t.id, companyId)
      openPdfBlob(blob)
    } catch (e) {
      showAlert(e.message, 'danger')
    }
  }

  const confirmDelete = async () => {
    try {
      setBusy(true)
      setDeleteError('')
      await chequePrintApi.templates.delete(toDelete.id, companyId)
      showAlert('Template deleted', 'success')
      setToDelete(null)
      await fetchData()
    } catch (e) {
      setDeleteError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const { columns, actions } = usePrintTemplateTableConfig({
    canUpdate: uiPermissions.canUpdate,
    canExport: uiPermissions.canExport,
    canDelete: uiPermissions.canDelete,
    busy,
    testPrint,
    setEditing,
    setShowModal,
    setDefault,
    setToDelete,
    setDeleteError,
  })

  const tablePermissions = {
    view: uiPermissions.canView,
    update: uiPermissions.canUpdate,
    delete: uiPermissions.canDelete,
    auditView: uiPermissions.canAuditView,
    auditViewModel: uiPermissions.canAuditViewModel,
  }

  return (
    <>
      <div className="px-3 pt-2">
        <FilterContainer sticky={false} activeFilterCount={0}>
          <Row className="g-2 align-items-end">
            <Col md={4}>
              <CompanyFilter
                options={companyOptions}
                value={companyId}
                onChange={(e) => onCompany?.(e.target.value)}
                placeholder="Select company..."
              />
            </Col>
          </Row>
          <Row className="mt-2" data-filter-actions="true">
            <Col xs={12} className="d-flex justify-content-end align-items-center gap-2 pb-1">
              <FilterActionButtons
                showCreate={uiPermissions.canCreate}
                onCreate={() => {
                  setEditing(null)
                  setShowModal(true)
                }}
                createLabel="New Template"
                createIcon="solar:plus-broken"
              />
            </Col>
          </Row>
        </FilterContainer>
      </div>

      <div className="px-3 pb-3">
        <SmartTableSection
          title="Print Templates"
          titleIcon="solar:printer-2-broken"
          company={companyId}
          data={filtered}
          columns={columns}
          actions={actions}
          can={tablePermissions}
          pagination={pagination}
          tableLoading={loading}
          searchText={searchText}
          onSearchChange={setSearchText}
          searchPlaceholder="Search Templates…"
          pageSize={pageSize}
          onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
          onPageChange={(p) => patchUrl({ page: String(p) })}
          onRowClick={(r) => {
            if (uiPermissions.canUpdate) {
              setEditing(r)
              setShowModal(true)
            }
          }}
          rowClassName={uiPermissions.canUpdate ? 'cursor-pointer' : ''}
          emptyText="No print templates found."
        />
      </div>

      <ChequeTemplateModal
        show={showModal}
        template={editing}
        companyId={companyId}
        onHide={() => setShowModal(false)}
        onSaved={() => {
          setShowModal(false)
          fetchData()
        }}
        showAlert={showAlert}
      />

      <DeleteConfirmModal
        show={!!toDelete}
        onHide={() => {
          setToDelete(null)
          setDeleteError('')
        }}
        onConfirm={confirmDelete}
        title="Delete Print Template"
        message="Delete this cheque print template? Printed cheques keep their audit log."
        itemName={toDelete?.name || ''}
        submitting={busy}
        error={deleteError}
      />
    </>
  )
}

export default PrintTemplatesTab
