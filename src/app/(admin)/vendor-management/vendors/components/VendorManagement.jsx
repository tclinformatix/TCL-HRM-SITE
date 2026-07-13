'use client'

import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Row, Col } from 'react-bootstrap'
import LoadingComponent from '@/components/ui/LoadingComponent'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import VendorModal from '../modals/VendorModal'
import { useVendorTableConfig } from '../hooks/useVendorTableConfig'
import { vendorApi } from '../utils/vendorApi'
import { toArray } from '../utils/helper'

const PAGE_SIZE = 20

const VendorManagement = ({ uiPermissions }) => {
  const searchParams = useSearchParams()
  const router = useRouter()
  const patchUrl = useUrlFilter()

  const [companies, setCompanies] = useState([])
  const [initLoading, setInitLoading] = useState(true)

  const [vendors, setVendors] = useState([])
  const [pagination, setPagination] = useState({ currentPage: 1, totalPage: 1, totalRecords: 0 })
  const [loading, setLoading] = useState(false)

  const [searchText, setSearchText] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(PAGE_SIZE)

  const [editing, setEditing] = useState(null)
  const [selected, setSelected] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const vendorModal = useModal()
  const deleteConfirm = useModal()
  const debounceRef = useRef(null)

  const companyId = searchParams.get('company') || ''

  useEffect(() => {
    ;(async () => {
      try {
        const data = await vendorApi.lookups.companies()
        const list = toArray(data?.companies ?? data)
        setCompanies(list)
        const current = searchParams.get('company')
        if (!current || !list.some((c) => String(c.id) === String(current))) {
          if (list[0]?.id) patchUrl({ company: String(list[0].id) })
        }
      } catch (err) {
        showToast(err.message || 'Failed to load companies', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const loadVendors = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try {
      const res = await vendorApi.vendors.fetch({
        company: companyId, search: searchText, page, pageSize,
      })
      setVendors(toArray(res?.results ?? res))
      setPagination({
        currentPage: res?.current_page ?? 1,
        totalPage: res?.total_pages ?? 1,
        totalRecords: res?.count ?? 0,
      })
    } catch (err) {
      showToast(err.message || 'Failed to load vendors', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, searchText, page, pageSize])

  useEffect(() => { loadVendors() }, [loadVendors])

  // debounce search (450ms, matching ItemSuppliersTab)
  const onSearchChange = useCallback((value) => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      setPage(1)
      setSearchText(value)
    }, 450)
  }, [])

  const companyOptions = useOpt(companies, 'id', 'company_name')

  const onView = useCallback(
    (record) => router.push(`/vendor-management/vendors/${record.id}?company=${companyId}`),
    [router, companyId],
  )

  const onEdit = useCallback((record) => {
    setEditing(record)
    vendorModal.show()
  }, [vendorModal])

  const onDeleteRequest = useCallback((record) => {
    setSelected(record)
    deleteConfirm.show()
  }, [deleteConfirm])

  const onDeleteConfirm = async () => {
    setSubmitting(true)
    try {
      await vendorApi.vendors.remove(selected.id, companyId)
      showToast('Vendor deleted', 'success')
      deleteConfirm.hide()
      loadVendors()
    } catch (err) {
      showToast(err.message || 'Delete failed — the vendor may be in use. Deactivate it instead.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const { columns, actions } = useVendorTableConfig({
    can: uiPermissions, onView, onEdit, onDelete: onDeleteRequest,
  })

  const headerActions = useMemo(
    () => (
      <AppButton
        variant="primary"
        icon="solar:add-circle-broken"
        disabled={!companyId || !uiPermissions.canCreate}
        onClick={() => { setEditing(null); vendorModal.show() }}
      >
        New Vendor
      </AppButton>
    ),
    [companyId, uiPermissions.canCreate, vendorModal],
  )

  if (initLoading) {
    return <LoadingComponent subName="Vendor Management" title="Vendors" message="Loading companies…" />
  }

  return (
    <div>
      <div className="p-3 border-bottom bg-light-subtle">
        <Row className="g-2">
          <Col md={4}>
            <UniversalSearchableDropdown
              label="Company"
              options={companyOptions}
              value={companyId}
              onChange={(e) => { setPage(1); patchUrl({ company: e.target.value }) }}
              placeholder="Select company..."
              showIcon={false}
              isClearable={false}
            />
          </Col>
        </Row>
      </div>

      <SmartTableSection
        label="Vendors"
        data={vendors}
        columns={columns}
        actions={actions}
        tableLoading={loading}
        company={companyId}
        pagination={pagination}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
        onSearchChange={onSearchChange}
        searchPlaceholder="Search name, code, contact, email…"
        onRowClick={onView}
        emptyText="No vendors found."
        selectCompanyText="Select a company to load vendors."
        headerActions={headerActions}
      />

      <VendorModal
        show={vendorModal.open}
        onHide={vendorModal.hide}
        companyId={companyId}
        vendor={editing}
        onSaved={() => { vendorModal.hide(); loadVendors() }}
      />

      <ActionConfirmModal
        show={deleteConfirm.open}
        onHide={deleteConfirm.hide}
        onConfirm={onDeleteConfirm}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="Are you sure you want to delete this vendor?"
        itemName={selected?.vendor_name}
        submitting={submitting}
      />
    </div>
  )
}

export default VendorManagement
