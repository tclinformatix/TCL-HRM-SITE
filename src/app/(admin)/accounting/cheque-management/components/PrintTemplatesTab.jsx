import { useState, useEffect, useCallback, useMemo } from 'react'
import { Badge, Button, Card, CardHeader, CardBody, Form, InputGroup, Row, Col } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import useUrlFilter from '@/hooks/useUrlFilter'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'
import TableSearch from '@/components/TableSearch'
import { usePrintTemplateTableConfig } from '../hooks/usePrintTemplateTableConfig'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import ChequeTemplateModal from '../modals/ChequeTemplateModal'
import { chequeApi } from '../utils/chequeApi'
import { chequePrintApi, openPdfBlob } from '../utils/chequePrintApi'
import { toArray, parsePagination, EMPTY_PAGINATION } from '../utils/helper'

/** Manage per-bank cheque print templates (positions + calibration). */
const PrintTemplatesTab = ({ companyId, uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const page = Number(searchParams.get('page') || '1')
  const pageSize = Number(searchParams.get('page_size') || '20')
  const searchParam = searchParams.get('search') || ''

  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [banks, setBanks] = useState([])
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
      const [res, bankRes] = await Promise.all([
        chequePrintApi.templates.fetch({
          company: companyId,
          page,
          page_size: pageSize,
          search: searchParam || undefined,
        }),
        chequeApi.lookups.banks(companyId).catch(() => ({ results: [] })),
      ])
      setItems(toArray(res?.data ?? res?.results ?? res))
      setPagination(parsePagination(res))
      setBanks(toArray(bankRes?.results ?? bankRes?.data ?? bankRes))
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
    uiPermissions,
    busy,
    testPrint,
    setEditing,
    setShowModal,
    setDefault,
    setToDelete,
    setDeleteError,
  })

  return (
    <>
      <div className="p-3">
        {uiPermissions.canCreate && (
          <Row className="mb-2">
            <Col className="d-flex justify-content-end">
              <Button
                variant="primary"
                size="sm"
                style={{ height: 32 }}
                className="d-inline-flex align-items-center justify-content-center"
                onClick={() => {
                  setEditing(null)
                  setShowModal(true)
                }}>
                <IconifyIcon icon="solar:plus-broken" className="me-1" /> New Template
              </Button>
            </Col>
          </Row>
        )}
        <Card className="border mb-2">
          <CardHeader className="py-2 border-bottom">
            <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
              <small className="text-muted">
                {companyId && !loading && (
                  <>
                    Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                    <span className="fw-semibold text-dark">{pagination.totalPage}</span>
                    {pagination.totalRecords > 0 && (
                      <>
                        {' '}
                        - <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record
                        {pagination.totalRecords !== 1 ? 's' : ''}
                      </>
                    )}
                  </>
                )}
              </small>

              <div className="d-flex gap-2 align-items-center">
                <TableSearch value={searchText} onChange={setSearchText} placeholder="Search Templates…" />
              </div>
            </div>
          </CardHeader>

          <CardBody className="p-0">
            <TableView
              data={filtered}
              columns={columns}
              actions={actions}
              loading={loading}
              emptyText="No print templates found."
              onRowClick={(r) => {
                if (uiPermissions.canUpdate) {
                  setEditing(r)
                  setShowModal(true)
                }
              }}
              rowClassName={() => (uiPermissions.canUpdate ? 'cursor-pointer' : '')}
              srStartsFrom={Number((pagination.currentPage - 1) * pageSize)}
            />

            {!loading && pagination.totalPage > 0 && (
              <div className="p-3 border-top">
                <PaginationBar
                  info={pagination}
                  onPage={(p) => patchUrl({ page: String(p) })}
                  pageSize={pageSize}
                  onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
                  disabled={loading}
                />
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      <ChequeTemplateModal
        show={showModal}
        template={editing}
        companyId={companyId}
        banks={banks}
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
