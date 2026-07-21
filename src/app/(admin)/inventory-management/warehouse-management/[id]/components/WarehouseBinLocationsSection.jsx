'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import SmartTableSection from '@/components/table/SmartTableSection'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import useFetchList from '@/hooks/useFetchList'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { binLocationApi } from '../../../bin-location/utils/binLocationApi'
import { useBinLocationTableConfig } from '../../../bin-location/hooks/useBinLocationTableConfig'

const STATUS_OPTIONS = [
  {
    value: 'true',
    label: 'Active',
  },
  {
    value: 'false',
    label: 'Inactive',
  },
]

const WarehouseBinLocationsSection = ({ warehouseId, companyId }) => {
  const router = useRouter()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [searchText, setSearchText] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [status, setStatus] = useState('')
  const [selectedBin, setSelectedBin] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const deleteConfirmModal = useModal()
  const recordHistoryModal = useModal()

  const { loading: permissionsLoading, can } = useModulePermissions('bin-location', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  const {
    dataList: binLocations,
    pagination,
    loading: tableLoading,
    fetchList: fetchBinLocations,
  } = useFetchList(binLocationApi.list, {
    errorMessage: 'Failed to fetch bin locations.',
  })

  const filters = useMemo(() => ({
    warehouse_id: warehouseId,
    ...(status ? { is_active: status } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  }), [warehouseId, status, debouncedSearch])

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchText.trim()), 400)
    return () => clearTimeout(timer)
  }, [searchText])

  useEffect(() => {
    if (!permissionsLoading && can.view && companyId && warehouseId) {
      fetchBinLocations(companyId, page, pageSize, filters)
    }
  }, [permissionsLoading, can.view, companyId, warehouseId, page, pageSize, filters, fetchBinLocations])

  const handleDeleteBin = async () => {
    if (!selectedBin?.id) return
    setSubmitting(true)
    try {
      await binLocationApi.delete(selectedBin.id)
      showToast('Bin Location deleted successfully.', 'success')
      deleteConfirmModal.hide()
      setSelectedBin(null)
      fetchBinLocations(companyId, page, pageSize, filters)
    } catch (err) {
      showToast(err.message || 'Failed to delete bin location.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const openBinLocation = (row) => {
    router.push(`/inventory-management/bin-location/${row.id}?company=${companyId}`)
  }

  const { columns, actions, searchPlaceholder } = useBinLocationTableConfig({
    onView: openBinLocation,
    onHistory: (row) => {
      setSelectedBin(row)
      recordHistoryModal.show()
    },
    onDelete: (row) => {
      setSelectedBin(row)
      deleteConfirmModal.show()
    },
  })

  if (permissionsLoading || !can.view) return null

  return (
    <>
      <SmartTableSection
        title="Bin Locations List"
        data={binLocations}
        columns={columns}
        actions={actions}
        can={can}
        searchPlaceholder={searchPlaceholder}
        pagination={pagination}
        tableLoading={tableLoading}
        searchText={searchText}
        onSearchChange={(value) => {
          setSearchText(value)
          setPage(1)
        }}
        pageSize={pageSize}
        onPageSizeChange={(size) => {
          setPageSize(Number(size))
          setPage(1)
        }}
        onPageChange={setPage}
        company={companyId}
        onRowClick={openBinLocation}
        emptyText="No Bin Locations Found."
        selectCompanyText="No Company Selected."
        searchActions={(
          <div style={{ width: 150 }}>
            <UniversalSearchableDropdown
              options={STATUS_OPTIONS}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value)
                setPage(1)
              }}
              placeholder="All Statuses"
              showIcon={false}
              size="md"
              searchable={false}
            />
          </div>
        )}
      />

      <ActionConfirmModal
        show={deleteConfirmModal.open}
        onHide={() => {
          deleteConfirmModal.hide()
          setSelectedBin(null)
        }}
        onConfirm={handleDeleteBin}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="Are you sure you want to delete this bin location?"
        itemName={selectedBin?.name}
        submitting={submitting}
      />

      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={() => {
          recordHistoryModal.hide()
          setSelectedBin(null)
        }}
        fetchData={() => binLocationApi.getHistory(selectedBin?.id)}
        modelName={`Bin Location: ${selectedBin?.name}`}
      />
    </>
  )
}

export default WarehouseBinLocationsSection
