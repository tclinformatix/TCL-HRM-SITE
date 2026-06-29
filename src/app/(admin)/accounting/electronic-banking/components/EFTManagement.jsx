'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import { EMPTY_PAGINATION, DEFAULT_PAGE_SIZE } from '@/utils/pagination'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import EFTFilterSection from './EFTFilterSection'
import EFTTableSection from './EFTTableSection'
import { useTableConfig } from '../hooks/useTableConfig'
import EFTGenerateModal from '../modals/EFTGenerateModal'
import EFTDetailModal from '../modals/EFTDetailModal'
import EFTActionModal from '../modals/EFTActionModal'
import { eftApi } from '../utils/eftApi'

const EFTManagement = ({ uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const page = Number(searchParams.get('page') || '1')
  const pageSize = Number(searchParams.get('page_size') || String(DEFAULT_PAGE_SIZE))
  const statusFilter = searchParams.get('status') || ''
  const searchParam = searchParams.get('search') || ''
  const companyId = searchParams.get('company_id') || searchParams.get('company') || ''

  const [companies, setCompanies] = useState([])
  const [statuses, setStatuses] = useState({})
  const [channels, setChannels] = useState({})
  const [formats, setFormats] = useState({})
  const [initLoading, setInitLoading] = useState(true)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [searchText, setSearchText] = useState(searchParam)

  const [showGenerate, setShowGenerate] = useState(false)
  const [detailId, setDetailId] = useState(null)
  const [action, setAction] = useState(null)
  const [busy, setBusy] = useState(false)

  // Audit history states
  const [showModelHistory, setShowModelHistory] = useState(false)
  const [showRecordHistory, setShowRecordHistory] = useState(false)
  const [selectedRecordForHistory, setSelectedRecordForHistory] = useState(null)

  const toArray = (v) => (Array.isArray(v) ? v : [])

  const handleShowRecordHistory = useCallback((r) => {
    setSelectedRecordForHistory(r)
    setShowRecordHistory(true)
  }, [])

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  const fetchData = useCallback(async () => {
    if (!companyId) return
    try {
      setLoading(true)
      const res = await eftApi.fetch({
        company_id: companyId,
        status: statusFilter || undefined,
        search: searchParam || undefined,
        page,
        page_size: pageSize,
      })
      setItems(toArray(res.results))
      setPagination({
        currentPage: res.pagination?.current_page || 1,
        totalPage: res.pagination?.total_pages || 1,
        previousPage: res.pagination?.previous_page || null,
        nextPage: res.pagination?.next_page || null,
        totalRecords: res.pagination?.total_count || 0,
      })
    } catch (e) {
      showAlert(`Failed to load EFT instructions: ${e.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, statusFilter, searchParam, page, pageSize, showAlert])

  useEffect(() => {
    if (uiPermissions.canView && companyId) {
      fetchData()
    }
  }, [fetchData, uiPermissions.canView, companyId])

  useEffect(() => {
    ;(async () => {
      try {
        setInitLoading(true)
        const data = await eftApi.utils()
        const list = toArray(data?.companies)
        setCompanies(list)
        setStatuses(data?.eft_status || {})
        setChannels(data?.channels || {})
        setFormats(data?.format || {})
        
        const current = searchParams.get('company_id') || searchParams.get('company')
        if (!current || !list.some((c) => String(c.id) === String(current))) {
          if (list[0]?.id) patchUrl({ company_id: String(list[0].id) })
        }
      } catch (e) {
        showAlert(e.message, 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusOptions = useOpt(statuses)

  const handleCompanyChange = useCallback(
    (id) => {
      patchUrl({ company_id: id, page: '1', status: '', search: '' })
      setSearchText('')
    },
    [patchUrl],
  )

  const handleStatusChange = useCallback(
    (val) => {
      patchUrl({ status: val, page: '1' })
    },
    [patchUrl],
  )

  const handleClearFilters = useCallback(() => {
    patchUrl({ status: '', search: '', page: '1' })
    setSearchText('')
  }, [patchUrl])

  const runAction = async (inst, act) => {
    if (act.needs) {
      setAction({ inst, ...act })
      return
    }
    try {
      setBusy(true)
      await eftApi[act.key](inst.id)
      showAlert('Done', 'success')
      await fetchData()
    } catch (e) {
      showAlert(e.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const { columns, actions } = useTableConfig({
    uiPermissions,
    onView: setDetailId,
    onAction: runAction,
    onHistory: handleShowRecordHistory,
    busy,
  })

  if (initLoading) {
    return <LoadingComponent subName="Accounting" title="Electronic Banking" message="Loading Companies…" />
  }

  return (
    <div>
      <div className="p-3">
        <EFTFilterSection
          companyId={companyId}
          onCompanyChange={handleCompanyChange}
          statusFilter={statusFilter}
          onStatusChange={handleStatusChange}
          companyOptions={companyOptions}
          statusOptions={statusOptions}
          uiPermissions={uiPermissions}
          onGenerateClick={() => setShowGenerate(true)}
          onClearClick={handleClearFilters}
          onHistoryClick={() => setShowModelHistory(true)}
        />

        <EFTTableSection
          data={items}
          columns={columns}
          actions={actions}
          loading={loading}
          pagination={pagination}
          searchText={searchText}
          setSearchText={setSearchText}
          pageSize={pageSize}
          onPageChange={(p) => patchUrl({ page: String(p) })}
          onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
          onView={setDetailId}
          companyId={companyId}
        />
      </div>

      <EFTGenerateModal
        show={showGenerate}
        companyId={companyId}
        onHide={() => setShowGenerate(false)}
        onSaved={() => {
          setShowGenerate(false)
          fetchData()
        }}
        showAlert={showAlert}
        channels={channels}
        formats={formats}
      />
      <EFTDetailModal eftId={detailId} onHide={() => setDetailId(null)} showAlert={showAlert} />
      <EFTActionModal
        action={action}
        onHide={() => setAction(null)}
        onDone={() => {
          setAction(null)
          fetchData()
        }}
        showAlert={showAlert}
      />

      <RecordHistoryModal
        show={showRecordHistory}
        fetchData={() => eftApi.getHistory(selectedRecordForHistory?.id)}
        onHide={() => {
          setShowRecordHistory(false)
          setSelectedRecordForHistory(null)
        }}
        modelName="Electronic Banking"
      />

      <HistoryViewModal
        show={showModelHistory}
        fetchData={() => eftApi.getModelHistory()}
        onHide={() => setShowModelHistory(false)}
        modelName="Electronic Banking"
      />
    </div>
  )
}

export default EFTManagement
